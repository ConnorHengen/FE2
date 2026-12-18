import { expand } from './districts.mjs'
import { builder, save } from './base.mjs'
import * as T from 'three'
import fs from 'node:fs'
const levels = []
let L
function start(name, alt, weather = 'Clear', slug = name.replaceAll(' ', '')) {
  L = {
    name,
    alt,
    weather,
    model: 'LVL_' + String(levels.length + 1).padStart(2, '0') + '_' + slug,
    areas: [],
    objects: [],
    events: [],
    goals: [],
    blocks: [],
    lights: [],
    signs: [],
  }
  levels.push(L)
}
function path(type, a, b, w, x = 0, y = 0, end = y) {
  L.areas.push({ type, x, a, b, w, y, end })
}
function obj(id, x, s, kind, name, opts = {}) {
  const a = L.areas.find((a) => Math.abs(x - a.x) <= a.w / 2 && s >= a.a && s <= a.b)
  if (!a) throw Error('No floor for ' + id)
  const y = a.y + ((s - a.a) / (a.b - a.a)) * (a.end - a.y)
  L.objects.push({ id, x, s, y, kind, name, ...opts })
}
function npc(id, x, s, role, name, lines, opts = {}) {
  obj(id, x, s, 'npc', name, { role, lines, ...opts })
}
function loot(id, x, s, loot, name = 'Field case') {
  obj(id, x, s, 'loot', name, { loot })
}
function goal(...args) {
  L.goals.push(args)
}
function event(id, at, ...actions) {
  L.events.push({ id, at, actions })
}
function exit(x, s, hint = 'Follow the yellow flags') {
  obj('exit', x, s, 'exit', 'Continue descent')
  goal('exit', levels.length === 10 ? 'Reach the helipad' : 'Find the descent route', hint)
}
function mall(s) {
  ;[
    ['McAltitude', ['bar', 'water', 'coffee']],
    ['Starbrrrs', ['coffee', 'heat', 'bar']],
    [
      'Mountain Eh?',
      [
        'anorak',
        'parka',
        'haul',
        'mitts',
        'thermal',
        'hikers',
        'fleece',
        'down',
        'shell',
        'boots',
        'spikes',
        'pack',
        'axe',
        'rope',
        'clip',
        'gloves',
        'laser',
      ],
    ],
    [
      'Trader Snows',
      [
        'visor',
        'beanie',
        'scarf',
        'o2',
        'flare',
        'med',
        'goggles',
        'hat',
        'mask',
        'shirt',
        'pants',
        'torch',
        'cell',
        'radio',
      ],
    ],
  ].forEach(([name, stock], i) =>
    obj('shop' + i, i % 2 ? 6 : -6, s + Math.floor(i / 2) * 9, 'shop', name, {
      stock,
      role: 'Employee',
      lines: ['Welcome to ' + name + '. Buying or selling?'],
    }),
  )
}
function climb(id, x, s, top, mode, need = []) {
  obj(id, x, s, 'climb', mode, { to: [x, s + 2, top], need })
  goal(id, mode, 'E to grip  •  W to move')
}
start('Summit Plaza', 8848, 'Clear')
path('lift', -3, 3, 5)
path('mall', 3, 29, 20)
path('snow', 29, 37, 9)
path('cave', 37, 53, 9)
path('cave', 53, 63, 8, 0, 1.45)
path('beam', 63, 70, 1.5, 0, 1.45)
path('cave', 70, 79, 9, 0, 1.45)
path('cave', 79, 93, 10, 0, 5)
obj('lift', 0, 2.9, 'door', 'Summit Express')
event(
  'arrival',
  -3,
  ['say', 'Summit Express   •   Next stop, the roof of the world.'],
  ['wait', 3],
  ['open', 'lift'],
  ['sound', 'bell'],
)
event(
  'failure',
  5,
  ['shake', 1.1],
  ['sound', 'crack'],
  ['close', 'lift'],
  ['say', 'Emergency stop! All lifts offline. Take the north service trail.'],
  ['complete', 'arrival'],
)
mall(10)
npc('visitor', 3, 7, 'Tourist', 'Robin', [
  'I paid extra for the glass floor. Now I can see the cable hanging loose.',
])
npc(
  'hip',
  -3,
  19,
  'Hippie',
  'Sunny',
  [
    'My brother’s stranded near Camp IV. A yellow tent, just off the trail.',
    'Give him this oxygen if you find him. I’ll make it worth your while.',
  ],
  { give: { o2: 1 }, side: 'Find Sunny’s brother at Camp IV' },
)
loot('kit', 2, 27, { axe: 1, rope: 1, clip: 1, flare: 2, bar: 1, cash: 50 }, 'Emergency locker')
npc('teacher', 0, 42, 'Shaman', 'Baba Anand', [
  'The mountain is still here. All that broke is the shortcut.',
  'Follow my feet. Jump over the ice seam, then grip the high ledge.',
])
goal('arrival', 'Ride the Summit Express', 'Walk out when the doors open')
goal('kit', 'Find the equipment locker', 'Collect the emergency kit')
goal('teacher', 'Enter the ice cavern', 'Speak to Baba Anand')
event('jumpLesson', 43, ['say', 'Baba Anand   /   Run toward the low ridge and jump just before it.'])
L.events.at(-1).after = 'teacher'
event('reachLesson', 48, ['say', 'Baba Anand   /   Come close, grip the face, then pull yourself up.'])
L.events.at(-1).after = 'jump'
event('walkLesson', 53, ['say', 'Baba Anand   /   Eyes ahead. Take the beam at a walk.'])
L.events.at(-1).after = 'ledge'
event('iceLesson', 71, ['say', 'Baba Anand   /   Plant your axe. Climb one hand at a time.'])
L.events.at(-1).after = 'cross'
goal('jump', 'Jump the ice seam', 'Move forward + Space')
obj('jump', 0, 48, 'hurdle', 'Jump')
climb('ledge', 0, 52, '1.45' * 1, 'Mantle the shelf')
goal('duck', 'Duck under the ice', 'Hold C and walk forward')
event('under', 60, ['complete', 'duck'])
goal('cross', 'Cross the narrow span', 'Walk slowly and stay centred')
event('otherSide', 71, ['complete', 'cross'])
climb('wall', 0, 78, 5, 'Ice axe climb', ['axe'])
exit(0, 90, 'Follow Baba to the flags')
start('Summit Service Facilities', 8742, 'Clear', 'SummitFacilities')
path('plant', -4, 20, 10)
path('plant', 20, 35, 6, 0, 3)
path('plant', 35, 56, 16, 0, 3)
path('snow', 56, 75, 7, 0, 3, 7)
loot('cab', -3, 6, { laser: 1, med: 1, torch: 1, cell: 2 }, 'Service locker')
goal('cab', 'Raid the service locker', 'Retrieve the melting laser')
npc('engineer', 2, 13, 'Worker', 'Pemba', [
  'Lift brakes are gone. Divert the auxiliary circuit upstairs.',
])
climb('ladder', 0, 19, 3, 'Climb the ladder')
obj('crate', -2, 40, 'crate', 'Move freight crate')
obj('power', -5, 44, 'switch', 'Restore backup power')
obj('plate', -2, 46, 'plate', 'Cargo switch')
goal('plate', 'Weigh down the switch', 'E at the crate • Push north')
goal('power', 'Restart the grid', 'Use the west breaker')
obj('shutter', 0, 54, 'door', 'Service shutter')
event(
  'restore',
  34,
  ['open', 'shutter'],
  ['sound', 'bell'],
  ['say', 'Power restored. North shutter open.'],
)
L.events.at(-1).after = 'power'
loot('spare', 6, 50, { cash: 85, gloves: 1 })
exit(0, 72)
start('South Summit Ridge', 8749, 'Clear')
path('snow', -5, 14, 11)
path('ice', 14, 30, 5, 1, 0, -3)
path('snow', 30, 45, 12, 3, -3)
path('bridge', 45, 61, 1.8, 3, -3)
path('snow', 61, 80, 10, 2, -3, -5)
path('snow', 80, 104, 8, 0, -5)
loot('emergencyLaser', -4, 4, { laser: 1 }, 'Repair kit')
loot('bag', -4, 9, { goggles: 1, heat: 1, water: 1 }, 'Frozen pack')
obj('shelter', 6, 37, 'tent', 'Ridge bivouac')
loot('warm', 6, 38, { coffee: 2 })
event('wind', 18, ['weather', 'Light snow'], ['say', 'Crosswind! Ease off sprint on the ice.'])
obj('fault', 0, 83, 'ice', 'Melt the ice fault', { need: ['laser'] })
goal('fault', 'Clear the south ridge', 'Use the laser at the fault')
exit(0, 101)
start('Death Zone', 8000, 'Light snow')
path('deep', -3, 20, 9)
path('snow', 20, 53, 22)
path('ice', 53, 70, 7, -3, 0, -4)
path('snow', 70, 94, 12, -4, -4)
for (let i of [-1, 1]) obj('camp' + i, i * 7, 31, 'tent', 'Camp IV')
loot('aid', -7, 32, { o2: 3, med: 2, down: 1, cash: 80 }, 'Expedition pack')
npc(
  'brother',
  7,
  32,
  'Injured',
  'Kiran',
  ['My mask is icing up. Do you have oxygen?', 'Thank you. There’s a dry route down to the old hotel.'],
  { need: ['o2'], give: { cash: 90 }, act: 'rescue' },
)
goal('brother', 'Rescue the climber', 'Bring O₂ from the west tent')
event(
  'slide',
  53,
  ['say', 'Avalanche! Run for the lower basin.'],
  ['shake', 2],
  ['sound', 'crack'],
  ['rocks', 5],
)
exit(-4, 91)
start('High Altitude Resort', 7400, 'Night')
path('mall', -4, 32, 20)
path('plant', 32, 49, 8)
path('mall', 49, 72, 16)
mall(8)
npc('concierge', 1, 25, 'Employee', 'Isha', [
  'Someone barricaded the laundry. Get the override key from the guard.',
  'He’ll swing first. Block with the right mouse button and counter.',
])
goal('concierge', 'Speak to reception', 'Find Isha')
obj('guard', 0, 42, 'enemy', 'Raider', { role: 'HostileSurvivor' })
goal('guard', 'Recover the key', 'Strike with click • Hold right to block')
obj('lobby', 0, 48, 'door', 'Locked gate')
event('unlock', 31, ['open', 'lobby'], ['say', 'Security override accepted.'])
L.events.at(-1).after = 'guard'
loot('safe', -6, 60, { cash: 120, spikes: 1 })
exit(0, 69)
start('Western Cwm', 6400, 'Clear')
path('snow', -3, 23, 13)
path('ice', 23, 41, 8, 2, 0, -2)
path('snow', 41, 76, 17, 4, -2)
path('deep', 76, 96, 9, 5, -2)
npc('miner', -3, 11, 'Worker', 'Jules', [
  'The tunnel is buried. Carry a charge over the glacier. Walk, don’t jump.',
])
obj('load', 2, 17, 'cargo', 'Carry nitroglycerin')
goal('load', 'Collect the canister', 'Fragile cargo • Walk carefully')
obj('blast', 5, 67, 'ice', 'Place canister', { need: ['nitro'] })
goal('blast', 'Clear the tunnel', 'Keep the canister intact')
event('boom', 40, ['sound', 'crack'], ['shake', 1], ['rocks', 2])
L.events.at(-1).after = 'blast'
loot('resupply', -2, 48, { rope: 1, clip: 1, spikes: 1, flare: 1 })
exit(5, 93)
start('Khumbu Icefall', 5800, 'Light snow')
path('snow', -4, 19, 11)
path('bridge', 19, 39, 1.65)
path('ice', 39, 57, 11)
path('snow', 57, 78, 8, 0, -6)
path('ice', 78, 96, 10, 0, -2)
event(
  'crack',
  19,
  ['say', 'The ladder is buckling! Cross in eight seconds.'],
  ['sound', 'crack'],
  ['shake', 0.65],
  ['wait', 8],
  ['collapse', 'bridge'],
)
loot('rig', -3, 46, { rope: 1, clip: 1, spikes: 1, axe: 1, bar: 2 })
climb('drop', 0, 56, -6, 'Rappel', ['rope', 'clip'])
climb('steep', 0, 77, -2, 'Steep ice climb', ['spikes', 'axe'])
exit(0, 93)
start('Mountain Caverns', 5364, 'Night')
path('cave', -4, 25, 12)
path('cave', 25, 45, 7, 2, 0, 3)
path('cave', 45, 70, 16, 2, 3)
path('beam', 70, 81, 1.75, 2, 3)
path('cave', 81, 99, 11, 1, 3)
npc(
  'baba',
  0,
  10,
  'Shaman',
  'Baba Anand',
  [
    'Two lamps hold the shrine door. Light the west one before the east.',
    'Leave the rope tied. I’ll follow you.',
  ],
  { act: 'follow' },
)
goal('baba', 'Return to Baba Anand', 'Speak at the shrine')
obj('west', -4, 19, 'switch', 'West lamp')
goal('west', 'Light the west lamp', 'By the shrine entrance')
obj('east', 8, 54, 'switch', 'East lamp')
goal('east', 'Light the east lamp', 'At the high shrine')
obj('gate', 2, 68, 'door', 'Shrine door')
event('light', 45, ['open', 'gate'], ['sound', 'bell'])
L.events.at(-1).after = 'east'
obj('brittle', -4, 57, 'brittle', 'Chip ice with axe')
loot('altar', -4, 60, { mask: 1, bar: 3, coffee: 1 })
exit(1, 95)
start('Lower Mountain Facilities', 4612, 'Blizzard')
path('plant', -4, 17, 12)
path('deep', 17, 39, 8)
path('snow', 39, 56, 14, 2)
path('deep', 56, 78, 7, 3)
path('plant', 78, 101, 13, 3)
loot('relay', -4, 10, { radio: 1, heat: 2, flare: 2, coffee: 2 }, 'Relay locker')
goal('relay', 'Collect a radio', 'Search the relay locker')
obj('hut', 2, 46, 'tent', 'Storm shelter')
obj('signal', 3, 89, 'switch', 'Transmit SOS', { need: ['radio'] })
goal('signal', 'Transmit an SOS', 'Reach the far antenna')
event(
  'contact',
  80,
  ['weather', 'Night'],
  ['say', 'Rescue Six here. We’ll meet you at the village. Bring a flare.'],
)
L.events.at(-1).after = 'signal'
exit(3, 98)
start('Mountain Villages', 3440, 'Night')
path('snow', -4, 22, 9, 0, 0, -4)
path('snow', 22, 60, 22, 0, -4)
path('bridge', 60, 76, 2, 0, -4)
path('snow', 76, 104, 18, 0, -4)
npc(
  'pilot',
  1,
  37,
  'Rescue',
  'Captain Rai',
  [
    'We’ve got a narrow window. Fire a flare across the river.',
    'When the beacon lights up, get to the pad.',
  ],
  { give: { flare: 2 } },
)
goal('pilot', 'Contact the rescue team', 'Meet Captain Rai')
obj('signal', 0, 85, 'switch', 'Fire a rescue flare', { need: ['flare'] })
goal('signal', 'Signal the helicopter', 'Fire a flare at the beacon')
exit(0, 100, 'Board the rescue flight')
let seed = 345
function rnd() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
for (const [index, l] of levels.entries()) {
  const { group, box, add, rod, merge } = builder()
  const ink = 0x2b2b51,
    steel = 0x797fab,
    amber = 0xffaa26,
    warm = 0xffb945,
    cold = 0x91dcff
  const sign = (x, y, s, w, h, text, bg = '#1b2263', rot = 0) =>
    l.signs.push([x, y, s, w, h, text, bg, rot])
  function block(c, x, y, s, w, h, d, m = 'steel') {
    box(c, x, y, -s, w, h, d, m)
    l.blocks.push([x, y, s, w, h, d])
  }
  function rock(x, y, s, w, h, d, m = 'rock', c = 0xbbc2db) {
    const g = new T.DodecahedronGeometry(1, 0)
    const o = add(g, c, x, y, -s, m, rnd() * 0.38, rnd() * 0.5, rnd() * 0.38)
    o.scale.set(w, h, d)
    return o
  }
  function beacon(x, y, s) {
    rod(ink, x, y + 0.72, -s, 0.048, 1.5)
    rod(amber, x, y + 1, -s, 0.052, 0.24)
    box(warm, x, y + 1.55, -s, 0.14, 0.25, 0.14, 'glow')
    l.lights.push([x, y + 1.58, s, warm])
  }
  function tower(x, y, s, r) {
    rod(ink, x, y - 11, -s, r, 30, r, 'steel')
    for (let i = 0; i < 5; i++) {
      let b = y + 3 - i * 2.5
      rod(steel, x, b, -s, r + 0.48, 0.44, r + 0.48, 'steel')
      rod(warm, x, b - 0.91, -s, r + 0.04, 0.96, r + 0.04, 'glow')
      for (let j = 0; j < 26; j++)
        box(
          ink,
          x + Math.sin(j * 0.242) * (r + 0.04),
          b - 0.89,
          -s + Math.cos(j * 0.242) * (r + 0.04),
          0.23,
          1.38,
          0.23,
        )
    }
    rod(steel, x, y + 6, -s, 0.12, 5)
    box(0xff1830, x, y + 8.6, -s, 0.34, 0.35, 0.35, 'glow')
  }
  expand(l, index, { box, rod, block, tower, beacon, sign, rock })
  for (const a of l.areas) {
    if (a.extension) continue
    const { type: t, x, w, y, end } = a,
      len = a.b - a.a,
      s = (a.a + a.b) / 2,
      Y = (y + end) / 2
    const indoor = ['mall', 'plant', 'lift'].includes(t),
      bridge = t === 'bridge' || t === 'beam',
      cave = t === 'cave'
    if (bridge) {
      for (let edge of [a.a, a.b])
        for (let k of [-1, 1]) {
          for (let j = 0; j < 8; j++) {
            const X = x + k * (2.67 + j * 1.24)
            rock(X, y - 5 - rnd() * 2, edge, 1.96, 4.85, 2.6, 'ice', 0x90deff)
            rod(0x92caff, X, y - 2.57, -edge + (edge === a.a ? -1 : 1), 0.23, 3.43, 0.01, 'ice')
          }
          box(ink, x + k * w * 0.63, y + 0.13, -edge, 0.22, 0.36, 0.67, 'steel')
          for (let j = -1; j <= 1; j++)
            rod(amber, x + k * w * 0.62, y + 0.32, -edge + j * 0.21, 0.059, 0.08)
        }

      for (let k of [-1, 1]) {
        box(steel, x + k * w * 0.47, y - 0.05, -s, 0.125, 0.18, len, 'bridge')
        box(amber, x + k * w * 0.5, y + 0.78, -s, 0.026, 0.026, len, 'bridge')
        for (let i of [a.a, a.b]) beacon(x + k * w * 0.54, y, i)
      }
      for (let i = a.a; i < a.b; i += 0.36)
        box(0x9da4c3, x, y - 0.044, -i, w, 0.094, t === 'beam' ? 0.36 : 0.14, 'bridge')
      continue
    }
    const slope = Math.atan2(end - y, len),
      d = Math.hypot(len, end - y)
    const m = indoor ? 'steel' : cave || t === 'ice' ? 'ice' : 'snow'
    const slab = box(
      indoor ? 0x8c93b5 : cave ? 0x7696d1 : 0xf4f6ff,
      x,
      Y - 0.125 / Math.cos(slope),
      -s,
      w,
      0.25,
      d,
      m,
      slope,
    )
    const uv = slab.geometry.attributes.uv
    for (let u = 0; u < uv.count; u++) uv.setXY(u, (uv.getX(u) * w) / 4, (uv.getY(u) * d) / 4)
    if (indoor) {
      const H = t === 'mall' ? 7 : t === 'lift' ? 3.4 : 4.4
      box(ink, x, y + H, -s, w, 0.3, len, 'steel')
      for (let k of [-1, 1]) {
        let X = x + (k * w) / 2
        block(ink, X, y + 0.36, s, 0.28, 0.72, len)
        l.blocks.push([X, y + 2.7, s, 0.2, 5, len])
        if (t !== 'mall') box(steel, X, y + H * 0.5, -s, 0.19, H, len, 'steel')
        else {
          box(steel, X, y + H - 1, -s, 0.27, 2, len, 'steel')
          tower(x + k * 25, y, s + 4, 7)
        }
        for (let j = a.a + 0.2; j < a.b; j += 4) {
          box(ink, X, y + H * 0.5, -j, 0.58, H, 0.48, 'steel')
          box(amber, X - k * 0.31, y + 1, -j, 0.07, 0.28, 0.5)
          box(cold, X - k * 0.32, y + 2.9, -j, 0.09, 2.4, 0.11, 'glow')
          box(steel, x, y + H - 0.25, -j, w, 0.38, 0.32, 'steel')
          box(0xedf7ff, x + k * w * 0.21, y + H - 0.5, -(j + 1.5), 0.36, 0.12, 2.9, 'glow')
        }
        for (let offset of [0.32, 0.36])
          box(
            offset === 0.32 ? cold : amber,
            x + k * w * offset,
            y + 0.012,
            -s,
            0.07,
            0.018,
            len,
            'glow',
          )
        if (t === 'plant')
          for (let i = 0; i < 3; i++)
            rod(
              i === 0 ? 0xc44537 : steel,
              X - k * (0.7 + i * 0.42),
              y + H - 0.57,
              -s,
              0.17,
              len,
              0.17,
              'steel',
              1.57,
            )
      }
      if (t === 'lift' || a.a < 0) block(steel, x, y + 2, a.a, w, 4, 0.3)
      if (t === 'mall') {
        sign(
          x,
          y + 4.7,
          a.a + 4.5,
          Math.min(w * 0.68, 11),
          1.55,
          index === 0 ? 'SUMMIT PLAZA   /   8,848 m' : 'SKYLINE   /   HOTEL',
          '#322580',
        )
        for (let k of [-1, 1]) box(steel, x + k * w * 0.32, y + 5.98, -a.a - 4.5, 0.052, 2.1, 0.052)
      } else
        sign(
          x,
          y + 2.79,
          a.a + 3.5,
          3.2,
          0.56,
          t === 'lift' ? '▲    SUMMIT   /   01' : 'NORTH   •   SERVICE',
          '#20284c',
        )
    } else {
      box(0x92afdc, x, Y - 9.19 / Math.cos(slope), -s, w - 0.01, 18, d, 'ice', slope)
      if (cave) {
        for (let j = a.a + 2; j < a.b; j += 4) {
          rock(x, Y + 7, j, w * 0.66, 1.68, 3.36, 'rock', 0x6788c5)
          for (let k of [-1, 1]) rock(x + k * w * 0.44, Y + 5, j, 2.65, 2.46, 3.27, 'ice', 0x84a1ea)
        }
        box(0x33477b, x, Y + 7, -s, w + 6, 2, len, 'rock')
        for (let k of [-1, 1]) l.blocks.push([x + (w * k) / 2, Y + 3, s, 0.22, 7, len])
      }
      for (let k of [-1, 1])
        for (let j = a.a + 1; j < a.b; j += 2.7) {
          if (
            l.areas.some(
              (e) =>
                e.extension &&
                j > e.a - 2 &&
                j < e.b + 2 &&
                Math.abs(e.x - (x + k * (w / 2 + 1))) < e.w / 2 + 1.2,
            )
          )
            continue
          let b = y + ((end - y) * (j - a.a)) / len,
            X = x + k * (w / 2 + 1.7)
          const big = cave || (k === (index % 2 ? -1 : 1) && t !== 'deep' && w <= 12)
          let h = big ? 4 + rnd() * 4 : rnd() * 1.35
          rock(
            X,
            b - 0.19,
            j,
            2.21,
            h,
            3,
            cave && rnd() > 0.55 ? 'ice' : 'rock',
            cave ? 0x7d8ec6 : 0xd2dbf9,
          )
          rock(X, b + h * 0.7, j, 2.45, h * 0.45, 2.54, cave ? 'ice' : 'snow')
          if (cave)
            for (let z = 0; z < 6; z++)
              rod(
                0x9debff,
                X - k * (1 + rnd() * 3),
                b + 5.68,
                -j - rnd() * 2,
                0.12 + rnd() * 0.31,
                1 + rnd() * 3.5,
                0.012,
                'ice',
              )
          if ((k === 1 && j - a.a < 1.5) || (j - a.a > 4 && (j - a.a) % 10 < 2.7))
            beacon(x + k * (w * 0.5 - 0.62), b, j)
        }
    }
  }
  for (const o of l.objects) {
    const { x, y, s, kind: t } = o
    if (t === 'loot' && o.name === 'Frozen pack') {
      l.objects.push({
        id: 'lost',
        x: x + 0.9,
        y,
        s: s + 1,
        kind: 'fallen',
        role: 'Injured',
        name: 'Frozen climber',
      })
    }
    if (t === 'shop') {
      const k = Math.sign(x),
        bg = ['#c32435', '#00745e', '#194ca5', '#b32b47'][+o.id.at(-1)]
      block(ink, x + k * 1.65, y + 0.5, s, 1.12, 1, 6)
      box(amber, x + k * 1.65, y + 1, -s, 1.31, 0.09, 6.1)
      for (let z of [-1, 1]) box(steel, x + k * 1.65, y + 1.81, -s + 2.94 * z, 0.23, 3.62, 0.22, 'steel')
      box(parseInt(bg.slice(1), 16), x + k * 1.9, y + 3.48, -s, 3, 0.24, 6.3)
      sign(x + k * 0.34, y + 2.92, s, 6, 1.03, o.name, bg, -k * 1.57)
      sign(x + k * 1.9, y + 2.92, s - 3.09, 3.1, 0.99, o.name, bg)
      for (let i = -3; i <= 3; i++)
        rod(i % 2 ? warm : cold, x + k * 1.58, y + 1.21, -s + i * 0.53, 0.107, 0.34, 0.094)
    }
    if (t === 'plate') {
      box(ink, x, y + 0.017, -s, 2.28, 0.031, 2.21, 'steel')
      for (let k of [-1, 1]) {
        box(amber, x + k * 1.08, y + 0.052, -s, 0.105, 0.025, 2.21, 'glow')
        box(amber, x, y + 0.052, -s + k * 1.08, 2.12, 0.025, 0.105, 'glow')
      }
      sign(x, y + 1.61, s + 1.43, 2.2, 0.42, 'CARGO   /   01', '#9b4924')
      for (let j = 0; j < 5; j++) box(amber, x, y + 0.02, -s + 2 + j * 0.91, 0.17, 0.03, 0.52)
    }
    if (t === 'climb') {
      let top = o.to[2],
        h = Math.abs(top - y),
        c = (top + y) / 2
      if (top > y) box(0x89bfea, x, c, -s - 1.05, 7.99, h, 0.18, 'ice')
      for (let k of [-1, 1]) rod(amber, x + k * 0.44, c, -s - 0.72, 0.044, h + 0.65)
      if (o.id === 'ladder')
        for (let i = 0; i < h; i += 0.33) box(steel, x, y + i, -s - 0.71, 0.99, 0.061, 0.08)
      sign(x, y + 0.53, s + 0.6, 1.4, 0.32, o.id === 'drop' ? '▼   ROPE' : '▲   GRIP', '#ad4817')
    }
    if (t === 'tent') {
      for (let k of [-1, 1]) block(0xf08c24, x + k * 2, y + 1, s, 0.13, 2, 5, '')
      for (let k of [-1, 1]) {
        box(0xffb127, x + k * 1.04, y + 2.46, -s, 2.39, 0.16, 5.4, 'steel', 0, 0, -0.44 * k)
        box(ink, x + k * 1.04, y + 2.43, -s + 2.72, 2.37, 0.105, 0.12, '', 0, 0, -0.44 * k)
        box(0xf4a146, x + k * 1.61, y + 1, -s + 2.49, 0.77, 2, 0.061, 'steel')
        box(ink, x + k * 1.21, y + 0.98, -s + 2.54, 0.061, 2, 0.06)
        box(ink, x + k * 2, y + 0.24, -s, 0.19, 0.47, 5.1)
        for (let j = 0; j < 3; j++) box(ink, x + k * 2, y + 1.21, -s + j * 1.5 - 1.5, 0.18, 1.7, 0.055)
      }
      box(ink, x, y + 2.95, -s, 0.095, 0.095, 5.46)
      for (let k of [-1, 1]) box(ink, x + k * 2, y + 1, -s + 2.5, 0.12, 2.25, 0.12)
      box(warm, x, y + 1.95, -s, 2, 0.08, 0.3, 'glow')
      l.lights.push([x, y + 1.7, s, warm])
      sign(x, y + 2.37, s - 2.55, 3, 0.53, '✚   SHELTER', '#bc4416')
    }
    if (t === 'climb' && o.id === 'drop') {
      rod(amber, x, y - 2.7, -s - 1.25, 0.043, 7)
      for (let j = 0; j < 9; j++) rod(ink, x, y - 0.71 * j, -s - 1.25, 0.061, 0.105)
      for (let k of [-1, 1]) box(ink, x + k * 0.5, y + 0.39, -s, 0.1, 0.78, 0.12, 'steel')
    }
    if (t === 'exit') {
      for (let k of [-1, 1]) {
        rod(amber, x + k * 1.4, y + 1.68, -s, 0.052, 3.36)
        box(0xff4c14, x + k * 1.86, y + 2.97, -s, 0.87, 0.73, 0.035)
      }
      sign(x, y + 2.78, s, 2.76, 0.56, index === 9 ? 'RESCUE  06' : '▼   DESCENT', '#17654e')
    }
  }
  if (index === 0) {
    for (let k of [-1, 1]) {
      box(ink, k * 2.45, 3.7, -59, 1.85, 2.2, 0.6, 'rock')
    }
    sign(0, 3.7, 58.9, 2.75, 0.52, '▼   DUCK   /   C', '#813320')
    block(0x70bae8, 0, 4.25, 59, 8, 3.08, 0.62, 'ice')
  }
  for (let o of l.objects.filter((o) => o.kind === 'door')) {
    let a = l.areas.find((a) => a.a <= o.s && o.s <= a.b)
    for (let k of [-1, 1])
      block(ink, o.x + (k * (a.w + 2.8)) / 4, o.y + 2, o.s, (a.w - 2.8) / 2, 4, 0.33)
  }
  await save(l.model, merge())
}
fs.writeFileSync('public/data/levels.json', JSON.stringify(levels, null, 2))
