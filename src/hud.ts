import { Game, clamp } from './sim'
import { items } from './content'
export const el = (s: string) => document.getElementById(s)!
export const icon = (id: string) => '<img src="./icons/' + id + '.png" alt="' + items[id][0] + '">'
export function radar(g: Game, full = false) {
  const c = el(full ? 'fullmap' : 'radar') as HTMLCanvasElement
  const a = c.getContext('2d')!,
    p = g.p,
    l = g.l
  c.width = full ? 740 : 220
  c.height = full ? 680 : 220
  const end = Math.max(...l.areas.map((f) => f.b))
  const scale = full ? 600 / end : 6
  a.fillStyle = '#0e0b3ae8'
  a.fillRect(0, 0, c.width, c.height)
  a.translate(c.width / 2, full ? 638 : 110)
  a.scale(scale, scale)
  if (!full) {
    a.rotate(-p.yaw)
    a.translate(-p.x, p.s)
  }
  a.lineWidth = 0.22
  a.strokeStyle = '#bdc8ff'
  for (const f of l.areas) {
    a.fillStyle = ['mall', 'plant', 'cave', 'lift'].includes(f.type) ? '#625e97' : '#596dae'
    a.fillRect(f.x - f.w / 2, -f.b, f.w, f.b - f.a)
    a.strokeRect(f.x - f.w / 2, -f.b, f.w, f.b - f.a)
  }
  for (const [x, , s, w, , d] of l.blocks) {
    a.fillStyle = '#171844'
    a.fillRect(x - w / 2, -s - d / 2, w, d)
  }
  for (const o of g.objects)
    if (
      (!p.clear[o.id] || (o.role && o.kind !== 'enemy')) &&
      ['shop', 'tent', 'roof', 'enemy', 'loot', 'npc'].includes(o.kind)
    ) {
      const loc = p.actors[o.id] || o
      a.fillStyle =
        o.kind === 'enemy'
          ? 'red'
          : ['tent', 'roof'].includes(o.kind)
            ? '#55ff9a'
            : o.kind === 'loot'
              ? '#fcac69'
              : '#9afaff'
      a.fillRect(loc.x - 0.55, -loc.s - 0.55, 1.1, 1.1)
    }
  if (g.job) {
    const dx = g.job.obj.x - p.x,
      ds = g.job.obj.s - p.s,
      k = full ? 1 : Math.max(1, Math.hypot(dx, ds) / 16)
    a.fillStyle = 'gold'
    a.fillRect(p.x + dx / k - 1, -p.s - ds / k - 1, 2, 2)
  }
  let x = g.target.x - p.x,
    s = g.target.s - p.s,
    r = full ? 1 : Math.max(1, Math.hypot(x, s) / 16)
  a.beginPath()
  a.arc(p.x + x / r, -p.s - s / r, 1.12, 0, Math.PI * 2)
  a.fillStyle = '#ff2730'
  a.fill()
  a.stroke()
  a.translate(p.x, -p.s)
  a.rotate(p.yaw)
  a.beginPath()
  a.moveTo(0, -2.41)
  a.lineTo(1.96, 1.99)
  a.lineTo(0, 1.34)
  a.lineTo(-1.96, 1.99)
  a.closePath()
  a.fillStyle = 'gold'
  a.strokeStyle = 'black'
  a.fill()
  a.stroke()
}
let lastIce = -1
function freeze(heat: number) {
  const c = el('ice') as HTMLCanvasElement,
    stage = Math.ceil((100 - heat) / 4)
  if (stage === lastIce && heat > 0) return
  lastIce = stage
  c.width = 960
  c.height = 540
  if (stage === 0) return
  const a = c.getContext('2d')!,
    ratio = stage / 25
  const gr = a.createRadialGradient(0, 0, 0, 0, 0, 1)
  gr.addColorStop(0, 'rgba(213,243,255,' + Math.max(0, (ratio - 0.85) * 3.6) + ')')
  gr.addColorStop(Math.max(0.01, 1 - ratio), 'rgba(130,193,252,' + ratio * 0.15 + ')')
  gr.addColorStop(1, 'rgba(182,230,255,' + Math.min(1, ratio * 1.7) + ')')
  a.save()
  a.translate(480, 270)
  a.scale(560, 310)
  a.fillStyle = gr
  a.fillRect(-1, -1, 2, 2)
  a.restore()
  let seed = 287
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function branch(x: number, y: number, angle: number, n: number, depth: number) {
    const X = x + Math.cos(angle) * n,
      Y = y + Math.sin(angle) * n
    a.beginPath()
    a.moveTo(x, y)
    a.lineTo(X, Y)
    a.strokeStyle = 'rgba(235,251,255,' + (0.14 + ratio * 0.47) + ')'
    a.lineWidth = depth * 0.66
    a.stroke()
    if (depth > 1) for (let k of [-1, 0, 1]) branch(X, Y, angle + k * 0.92, n * 0.62, depth - 1)
  }
  for (let i = 0; i < 450; i++) {
    const dir = i % 4
    branch(
      dir % 2 ? rand() * 960 : dir ? 960 : 0,
      dir % 2 ? (dir === 1 ? 0 : 540) : rand() * 540,
      dir * 1.571 + rand() - 0.5,
      ratio * (8 + rand() * 112),
      3,
    )
  }
  if (!heat) {
    a.fillStyle = '#badaffec'
    a.fillRect(0, 0, 960, 540)
  }
}
export function clearHUD() {
  el('hud').innerHTML = ''
  freeze(100)
}
export function hud(g: Game) {
  const p = g.p
  if (!el('face'))
    el('hud').innerHTML =
      '<div id="face" class="portrait ' +
      p.hero +
      '"></div><div id="vitals"><section class="glass"><div id="heat"></div></section><section class="glass"><i id="sta" class="fill"></i></section><section class="glass"><i id="hp" class="fill"></i></section><section id="alt" class="glass"></section></div><div id="heading" class="glass"></div><div id="mission" class="glass"></div><div id="info"></div><canvas id="radar"></canvas><div id="quick"></div><div id="prompt" class="glass"></div><div id="sub" class="glass"></div><div id="ret">＋</div>'
  function set(id: string, str: string) {
    const n = el(id)
    if (n.dataset.last !== str) {
      n.innerHTML = str
      n.dataset.last = str
      n.hidden = !str
    }
  }
  set(
    'heat',
    Array.from({ length: 8 }, (_, i) => '<i class="' + (p.heat > i * 12.5 ? 'on' : '') + '"></i>').join(
      '',
    ),
  )
  el('sta').style.width = p.stamina + '%'
  el('hp').style.width = p.hp + '%'
  set('alt', '▲ ' + g.altitude.toLocaleString('en-US') + ' m')
  set(
    'heading',
    [-2, -1, 0, 1, 2]
      .map((i) => {
        const d = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][
          (((Math.round((p.yaw * 4) / Math.PI) + i) % 8) + 8) % 8
        ]
        return i ? d : '<b>⌄ ' + d + ' ⌄</b>'
      })
      .join(' <small> / </small> '),
  )
  set(
    'mission',
    '<em>▶︎</em> ' +
      g.objective[1] +
      '<aside>□　' +
      g.objective[2] +
      '</aside>' +
      (g.job ? '<aside class="yellow">◆ ' + g.job.summary + '</aside>' : ''),
  )
  set(
    'quick',
    '<small class="glass">L1</small>' +
      p.quick
        .map(
          (id, i) =>
            '<section class="glass ' +
            (p.slot === i ? 'hot' : '') +
            '">' +
            icon(id) +
            '<b>' +
            (p.bag[id] || 0) +
            '</b></section>',
        )
        .join('') +
      '<small class="glass">R1</small>',
  )
  let o = g.nearby
  set(
    'prompt',
    g.dialog
      ? ''
      : p.grip
        ? 'W / S　Move freight　•　E  Release'
        : p.ride
          ? 'W  •  Climb    /    S  •  Back'
          : o
            ? '<strong>E</strong>　' + (o.role ? 'Talk to ' : '') + o.name
            : '',
  )
  set(
    'sub',
    g.dialog
      ? ''
      : g.ttl > 0
        ? g.notice
        : p.time < 9 && p.chapter === 0
          ? 'WASD  Move　•　E  Interact　•　I  Pack　•　P  Pause'
          : '',
  )
  set(
    'info',
    [
      g.shelter ? (p.heat < 99 ? '✚ Warming' : '') : p.weather + '  •  ' + Math.ceil(p.heat) + '% heat',
      p.tank ? 'O₂ ' + Math.ceil(p.tank) + 's' : p.oxygen < 50 ? 'O₂ ' + Math.round(p.oxygen) + '%' : '',
      p.injured ? 'Injured' : '',
      p.events.crack && !p.events.crack.done ? 'Ladder  ' + Math.ceil(p.events.crack.delay) + 's' : '',
      p.warmer ? 'Warmers ' + Math.ceil(p.warmer) + 's' : '',
      p.light ? 'Battery ' + Math.ceil(p.battery) + '%' : '',
      g.space < 0 ? 'Overloaded' : '',
      p.water < 20 ? 'Thirsty' : '',
      p.food < 20 ? 'Hungry' : '',
      p.stamina < 10 ? 'Exhausted' : '',
      p.flare ? 'Flare ' + Math.ceil(p.flare) + 's' : '',
    ]
      .filter(Boolean)
      .join('　'),
  )
  radar(g)
  freeze(p.heat)
  el('game').style.filter =
    'brightness(' + (1 + clamp(p.glare - 35) * 0.008) + ') saturate(' + (p.hp < 30 ? 0.5 : 1) + ')'
}
