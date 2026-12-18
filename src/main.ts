import { content, levels, items } from './content'
import { Game, State, fresh, clamp } from './sim'
import { initPhysics } from './physics'
import { settings, slot } from './storage'
import { View } from './view'
import { play, wake } from './audio'
import { el, clearHUD, hud, radar, icon } from './hud'
import { listen } from './input'
let game: Game,
  view: View,
  screen = 'title',
  selected = 0,
  actions: (() => void)[] = [],
  timer = 0,
  last = 0,
  acc = 0,
  stepTime = 0,
  paused = true,
  previous = 'title'
const menu = el('menu'),
  pad = (n: number) => String(n).padStart(2, '0')
const ready = Promise.all([content(), initPhysics()])
const help = `<p>W A S D　Move　 /　 Mouse or arrows　Look　 /　 V　Camera</p>
<p>Shift　Sprint　 /　 Space　Jump　 /　 C　Crouch or slide</p>
<p>E　Talk, collect, trade or grip　 /　 W · S　Traverse while gripping</p>
<p>Click　Strike　 /　 Right mouse　Block　 /　 F　Use item</p>
<p>Q · R　Cycle items　 /　 I　Inventory　 /　 M　Map　 /　 G　Gear</p>
<p>P · Esc　Pause　 /　 Click the game to capture your mouse</p>
<hr><p>Controller　Sticks move and look. A jumps or confirms, B crouches or goes back. X interacts, Y uses, bumpers cycle, triggers block and strike. L3 runs, R3 switches view. Start pauses, Select opens inventory.</p>
<hr>Segmented cyan shows heat. Solid blue shows stamina. Red shows health. Follow the red dot on your map. Seek shelter before your visor freezes.`
function toast(text: string) {
  el('message').innerHTML = '<div class="toast glass">' + text + '</div>'
  clearTimeout(timer)
  timer = window.setTimeout(() => (el('message').innerHTML = ''), 2300)
}
function btn(label: string, cb: () => void, cls = '') {
  const i = actions.push(cb) - 1
  return '<button data-i="' + i + '" class="' + cls + '"><span>' + label + '</span></button>'
}
function show(name: string, html: string, i = 0) {
  screen = name
  paused = true
  if (document.pointerLockElement) document.exitPointerLock()
  menu.className = name
  menu.innerHTML = html
  focus(i, false)
}
function focus(n: number, scroll = true) {
  const nodes = menu.querySelectorAll('button')
  if (!nodes.length) return
  selected = (n + nodes.length) % nodes.length
  nodes.forEach((b, i) => b.classList.toggle('active', selected === i))
  if (scroll) nodes[selected]?.scrollIntoView({ block: 'nearest' })
}
menu.onpointerover = (e) => {
  const b = (e.target as Element).closest('button')
  if (b && +b.dataset.i! !== selected) {
    focus(+b.dataset.i!, false)
    play('move', 0.36)
  }
}
function activate(i: number) {
  wake()
  play('move')
  actions[i]?.()
}
menu.onclick = (e) => {
  const b = (e.target as Element).closest('button')
  if (b) activate(+b.dataset.i!)
}
function stack(name: string, title: string, list: [string, () => void][], i = 0) {
  actions = []
  show(
    name,
    (title ? '<h1>' + title + '</h1>' : '') +
      '<div class="stack">' +
      list.map(([label, cb]) => btn(label, cb)).join('') +
      '</div>',
    i,
  )
}
function home() {
  clearHUD()
  previous = 'title'
  stack('title', '', [
    ['New Game', choose],
    ['Continue', () => saves(false)],
    ['Options', options],
    ['Extras', extras],
    [
      'Credits',
      () =>
        panel(
          'Credits',
          'FUTURE EVEREST　 /　 An alpine adventure<br>Game concept and art direction　•　Connor Hengen<br>Built with Three.js, Rapier and TypeScript<br>Character and mountain artwork　•　AI-assisted<br>Type　•　Racing Sans One & Exo 2',
          home,
        ),
    ],
  ])
}
function choose() {
  actions = []
  show(
    'choose',
    '<h1>Choose your climber</h1><div class="row">' +
      ['Female', 'Male']
        .map((n) =>
          btn('<div class="portrait ' + n + '"></div>' + n, () => start(fresh(n), true), 'select'),
        )
        .join('') +
      '</div>' +
      btn('Back', home),
  )
}
function panel(title: string, html: string, back: () => void) {
  actions = []
  show('panelView', '<h1>' + title + '</h1><div class="panel">' + html + '</div>' + btn('Back', back))
}
function extras() {
  panel('Field Guide', help, home)
}
function options() {
  const back = previous === 'title' ? home : pause
  const change = (id: 'sound' | 'sensitivity' | 'resolution', min: number, max: number) => {
    settings[id] = settings[id] >= max ? min : Math.min(max, settings[id] + (id === 'sound' ? 10 : 25))
    refresh()
  }
  const refresh = () => {
    localStorage.setItem('everestOptions', JSON.stringify(settings))
    build(selected)
  }
  const build = (i: number) =>
    stack(
      'options',
      'Options',
      [
        ['Sound　' + settings.sound + '%', () => change('sound', 0, 100)],
        ['Look　' + settings.sensitivity + '%', () => change('sensitivity', 25, 200)],
        ['Resolution　' + settings.resolution + '%', () => change('resolution', 50, 125)],
        [
          'Invert Y　' + (settings.invert ? 'On' : 'Off'),
          () => {
            settings.invert = !settings.invert
            refresh()
          },
        ],
        [
          'Gamepad　' + (settings.gamepad ? 'On' : 'Off'),
          () => {
            settings.gamepad = !settings.gamepad
            refresh()
          },
        ],
        ['Controls', () => panel('Controls', help, options)],
        ['Back', back],
      ],
      i,
    )
  build(0)
}
async function saves(save: boolean) {
  const list: [string, () => void][] = []
  const back = previous === 'title' ? home : pause
  for (let n = save ? 1 : 0; n <= 3; n++) {
    const record = await slot(n),
      p = record?.state
    list.push([
      (n ? 'Slot ' + n : 'Auto') + '　' + (p ? 'CH ' + pad(p.chapter + 1) + '　' + p.hero : 'Empty'),
      async () => {
        if (save) {
          await slot(n, game.p)
          toast('Game saved')
          pause()
        } else if (p && p.version === 2) {
          Object.assign(settings, record!.settings)
          await slot(0, p)
          start(p)
        } else toast('Empty slot')
      },
    ])
  }
  stack('saves', save ? 'Save Game' : 'Load Game', [...list, ['Back', back]])
}
async function start(p: State, save = false) {
  actions = []
  show('load', '<h1>Future Everest</h1><p>Loading the mountain…</p>')
  clearHUD()
  try {
    await ready
    if (game) game.physics.dispose()
    acc = 0
    view ??= new View()
    game = new Game(p)
    game.sound = play
    game.checkpoint = () => {
      slot(0, game.p)
    }
    await view.build(game)
    if (save) {
      await slot(0, p)
      await slot(4, p)
    }
    previous = 'pause'
    game.say('CH ' + pad(p.chapter + 1) + '　 /　 ' + game.l.name, 3)
    resume()
  } catch (err) {
    console.error(err)
    panel('Load error', String(err), home)
  }
}
function lock() {
  try {
    el('game')
      .requestPointerLock?.()
      ?.catch(() => {})
  } catch {}
}
function resume() {
  menu.className = ''
  menu.innerHTML = ''
  screen = 'play'
  paused = false
  actions = []
  game.shop = undefined
  if (navigator.userActivation.isActive) lock()
}
function pause() {
  previous = 'pause'
  stack('pause', 'Paused', [
    ['Resume', resume],
    ['Inventory', () => pack(0)],
    ['Save Game', () => saves(true)],
    ['Load Game', () => saves(false)],
    ['Options', options],
    ['Field Guide', () => panel('Field Guide', help, pause)],
    [
      'Restart chapter',
      async () => {
        const r = await slot(4)
        if (r && r.state.chapter === game.p.chapter) start(r.state, true)
        else toast('Load a manual save for this chapter')
      },
    ],
    ['Title Screen', home],
  ])
}
function pack(tab: number, id = '', idx = tab) {
  const g = game,
    p = g.p
  actions = []
  const tabs =
    '<div class="row tabs">' +
    ['Inventory', 'Map', 'Gear']
      .map((n, i) => btn(n, () => pack(i, '', i), i === tab ? 'chosen' : ''))
      .join('') +
    '</div>'
  let html = ''
  if (tab === 1) {
    html =
      '<canvas id="fullmap"></canvas><article><h2>' +
      g.l.name +
      '</h2><p>' +
      g.altitude.toLocaleString() +
      ' m　 /　 ' +
      p.weather +
      '</p><hr><strong>' +
      g.objective[1] +
      '</strong><p>' +
      g.objective[2] +
      '</p><p>' +
      p.side +
      (g.job ? '<br><strong>◆ ' + g.job.summary + '</strong>' : '') +
      '<br>Rare caches ' +
      p.discovered.length +
      '　Errands ' +
      p.deliveries +
      '</p><hr>Red • Objective or threat<br>Cyan • People and shops<br>Orange • Supplies<br>Green • Shelter</article>'
  } else {
    const owned = Object.keys(p.bag).filter(
      (k) => p.bag[k] > 0 && k !== 'cash' && !!items[k][4] === !!tab,
    )
    if (!owned.includes(id)) id = owned[0]
    const item = items[id],
      equipped = Object.values(p.gear).includes(id)
    html =
      (tab ? '<div class="preview"></div>' : '<div class="portrait ' + p.hero + '"></div>') +
      '<article><div class="grid">' +
      owned
        .map((k, i) =>
          btn(
            icon(k) +
              items[k][0] +
              '<small>' +
              (Object.values(p.gear).includes(k) ? '✓' : '×' + p.bag[k]) +
              '</small>',
            () => pack(tab, k, i + 3),
            k === id ? 'chosen' : '',
          ),
        )
        .join('') +
      '</div><div id="detail">' +
      (item
        ? '<h2>' +
          item[0] +
          '</h2>' +
          (item[4] ? '<strong>' + item[4] + (equipped ? '　•　Equipped' : '') + '　</strong>' : '') +
          item[2] +
          '</div><div class="row">' +
          btn(tab ? (equipped ? 'Unequip' : 'Equip') : 'Use', () => {
            g.use(id)
            if (tab) pack(tab, id, idx)
            else resume()
          }) +
          (!tab
            ? btn('Slot ' + (p.slot + 1), () => {
                p.quick[p.slot] = id
                toast('Assigned to slot ' + (p.slot + 1))
                pack(tab, id, idx)
              })
            : '') +
          btn('Drop', () => {
            g.drop(id)
            pack(tab, id, idx)
          })
        : 'No items') +
      '</div></article>'
  }
  const stats =
    tab === 2
      ? [
          'Heat loss −' + Math.round(Math.min(0.86, g.mod('heat')) * 100) + '%',
          'Wind −' + Math.round(Math.min(1, g.mod('wind')) * 100) + '%',
          'Glare −' + Math.round(g.mod('glare') * 100) + '%',
          'Grip ' + Math.min(100, Math.round(g.mod('grip') * 100)) + '%',
        ].join('　 ')
      : [
          'Heat ' + Math.ceil(p.heat),
          'O₂ ' + Math.ceil(p.oxygen),
          'Water ' + Math.ceil(p.water),
          'Food ' + Math.ceil(p.food),
          'FM ' + p.bag.cash,
          'Space ' + g.space,
        ].join('　 ')
  show(
    ['inventory', 'map', 'gear'][tab],
    tabs +
      '<div class="panel pack">' +
      html +
      '</div><div class="row"><div>' +
      stats +
      '</div>' +
      btn('Back', resume) +
      '</div>',
    idx,
  )
  if (tab === 1) radar(g, true)
  if (idx > 2) focus(idx)
}
function store(sell = false, idx = 0) {
  const g = game,
    p = g.p,
    o = g.shop!
  actions = []
  const ids = sell
    ? Object.keys(p.bag).filter((id) => p.bag[id] && id !== 'cash' && id !== 'nitro')
    : o.stock!
  const tabs =
    '<div class="row">' +
    btn('Buy', () => store(false), sell ? '' : 'chosen') +
    btn('Sell', () => store(true), sell ? 'chosen' : '') +
    '</div>'
  const rows = ids.map((id, i) =>
    btn(
      icon(id) +
        items[id][0] +
        ' ×' +
        (p.bag[id] || 0) +
        '<span>' +
        Math.floor(items[id][1] * (sell ? 0.6 : 1)) +
        ' FM</span><small>' +
        items[id][2] +
        '</small>',
      () => {
        g.trade(id, sell)
        toast(g.notice)
        store(sell, i + 2)
      },
    ),
  )
  show(
    'shop',
    '<h1>' +
      o.name +
      '　 /　 ' +
      p.bag.cash +
      ' FM</h1>' +
      tabs +
      '<div class="panel list">' +
      (rows.join('') || 'Nothing to sell') +
      '</div>' +
      btn('Leave', resume),
    idx,
  )
  focus(idx)
}
function talk() {
  const d = game.dialog!
  actions = []
  show(
    'dialog',
    '<div class="panel"><b class="glass">' +
      d.o.name +
      '</b>' +
      d.lines[d.index] +
      '<br>' +
      ((d.o.job || d.o.side) && d.index === d.lines.length - 1 && !game.p.clear[d.o.id]
        ? btn('I’ll help　E', () => {
            game.interact()
            resume()
          }) +
          btn('Maybe later', () => {
            game.dialog = undefined
            resume()
          })
        : btn(
            d.index < d.lines.length - 1 ? '▶︎ Next　E' : d.o.stock ? 'Trade　E' : 'Continue　E',
            () => {
              game.interact()
              if (game.dialog) talk()
              else if (game.shop) store()
              else resume()
            },
          )) +
      '</div>',
  )
}
function next() {
  const p = game.p
  if (p.chapter === 9) {
    panel(
      'Evacuated',
      'You reached the valley. The last helicopter clears the ridge as Summit Plaza goes dark.<br><br>10 chapters　 •　 ' +
        Math.ceil(p.elapsed / 60) +
        ' minutes　 •　 ' +
        p.bag.cash +
        ' Future Money<br>' +
        p.discovered.length +
        ' rare caches　 •　 ' +
        p.deliveries +
        ' local errands　 •　 ' +
        (p.sideDone ? 'Sunny reunited with Kiran' : 'Climber rescued'),
      home,
    )
    previous = 'title'
    return
  }
  stack('pause', 'Chapter ' + pad(p.chapter + 1) + ' complete', [
    [
      levels[p.chapter + 1].name,
      () => {
        const n = fresh(p.hero)
        Object.assign(n, {
          chapter: p.chapter + 1,
          third: p.third,
          elapsed: p.elapsed,
          bag: p.bag,
          gear: p.gear,
          quick: p.quick,
          slot: p.slot,
          hp: Math.max(60, p.hp),
          heat: Math.max(76, p.heat),
          food: Math.max(36, p.food),
          water: Math.max(36, p.water),
          side: p.side,
          sideDone: p.sideDone,
          deliveries: p.deliveries,
          discovered: p.discovered,
          tank: p.tank,
          warmer: p.warmer,
          flare: p.flare,
          light: p.light,
          oxygen: Math.max(68, p.oxygen),
          battery: p.battery,
        })
        start(n, true)
      },
    ],
    ['Title screen', home],
  ])
}
function press(key: string) {
  if (screen === 'load' || !key) return
  if (key === 'PadBack') {
    if (!paused) return
    key = 'Escape'
  }
  if (paused) {
    if (key === 'Blur') return
    if (['gear', 'inventory', 'map'].includes(screen) && (key === 'KeyQ' || key === 'KeyR'))
      return pack((['inventory', 'map', 'gear'].indexOf(screen) + (key === 'KeyR' ? 1 : 2)) % 3)
    if (key === 'Escape' || key === 'KeyP') {
      if (['dialog', 'dead'].includes(screen)) return
      if (['gear', 'inventory', 'map', 'shop', 'pause'].includes(screen)) return resume()
      return previous === 'title' ? home() : pause()
    }
    if (key === 'Enter' || key === 'Space' || key === 'KeyE') activate(selected)
    else if (
      ['KeyI', 'KeyG', 'KeyM', 'Tab'].includes(key) &&
      ['inventory', 'gear', 'map'].includes(screen)
    )
      resume()
    else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA', 'KeyQ'].includes(key)) {
      focus(selected - 1)
      play('move')
    } else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD', 'KeyR'].includes(key)) {
      focus(selected + 1)
      play('move')
    }
    return
  }
  const g = game,
    p = g.p
  switch (key) {
    case 'Escape':
    case 'Blur':
    case 'KeyP':
      pause()
      break
    case 'KeyV':
      p.third = !p.third
      break
    case 'KeyI':
    case 'Tab':
      pack(0)
      break
    case 'KeyM':
      pack(1)
      break
    case 'KeyG':
      pack(2)
      break
    case 'KeyE':
      g.interact()
      if (g.dialog) talk()
      else if (g.end) next()
      break
    case 'Click':
      if (!document.pointerLockElement) {
        lock()
        break
      }
      g.attack()
      break
    case 'Attack':
    case 'KeyX':
      g.attack()
      break
    case 'KeyF':
      g.use(p.quick[p.slot])
      break
    case 'Digit1':
    case 'Digit2':
    case 'Digit3':
      p.slot = Number(key.at(-1)) - 1
      break
    case 'KeyQ':
    case 'KeyR':
      p.slot = (p.slot + (key === 'KeyQ' ? 2 : 1)) % 3
      break
  }
}
const poll = listen(press, (x, y) => {
  if (paused) return
  const p = game.p
  p.yaw += x * 0.000021 * settings.sensitivity
  p.pitch = clamp(
    p.pitch - y * 0.000021 * settings.sensitivity * (settings.invert ? -1 : 1),
    -1.25,
    1.28,
  )
})

function frame(ms: number) {
  const dt = Math.min(0.1, (ms - last) / 1000)
  last = ms
  const k = poll(dt)
  if (game && (!paused || screen === 'gear' || screen === 'dialog')) {
    if (!paused) {
      acc += dt
      while (acc >= 1 / 60) {
        game.step(k, 1 / 60)
        acc -= 1 / 60
      }
      stepTime -= dt
      if (stepTime <= 0 && ['Sprint', 'Walk', 'Climb'].includes(game.pose)) {
        play('step', 0.43)
        stepTime = game.pose === 'Sprint' ? 0.27 : 0.42
      }
      if (!game.shelter && Math.floor(game.p.time / 3) > Math.floor((game.p.time - dt) / 3))
        play('wind', 0.65)
      hud(game)
      if (game.p.death)
        stack('dead', game.p.death, [
          [
            'Retry',
            async () => {
              const save = await slot(0)
              if (save) start(save.state)
            },
          ],
          ['Title screen', home],
        ])
    }
    view.render(game, ms / 1000, dt, screen === 'gear')
  }
  requestAnimationFrame(frame)
}
home()
requestAnimationFrame(frame)
