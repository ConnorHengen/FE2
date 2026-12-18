// The optional districts hook into the same world coordinates as the through route.
// Each branch has a physical return connection. No invisible teleporters.
export function expand(l, i, tools) {
  const { box, rod, block, tower, beacon, sign, rock } = tools
  const yellow = 0xffbc3a,
    navy = 0x212343,
    metal = 0x777ea4,
    white = 0xe5ebff,
    cyan = 0x86ddff
  const extra = (id, x, s, y, kind, name, data = {}) =>
    l.objects.push({ id, x, s, y, kind, name, ...data })
  const caseAt = (id, x, s, y, name, loot) => extra(id, x, s, y, 'loot', name, { loot })
  const resident = (id, x, s, y, role, name, line, route, more = {}) =>
    extra(id, x, s, y, 'npc', name, { role, lines: [line], route, ...more })
  function patch(x, a, b, w, y, end = y, type = 'snow') {
    l.areas.push({ type, x, a, b, w, y, end, extension: true })
    const angle = Math.atan2(end - y, b - a),
      len = Math.hypot(b - a, end - y)
    const slab = box(
      type === 'ice' ? 0x94cdff : white,
      x,
      (y + end) / 2 - 0.14 / Math.cos(angle),
      -(a + b) / 2,
      w,
      0.28,
      len,
      type === 'hut' ? 'steel' : type,
      angle,
    )
    const uv = slab.geometry.attributes.uv
    for (let u = 0; u < uv.count; u++) uv.setXY(u, (uv.getX(u) * w) / 4, (uv.getY(u) * len) / 4)
    box(
      0x91a8cc,
      x,
      (y + end) / 2 - 6.25 / Math.cos(angle),
      -(a + b) / 2,
      w - 0.1,
      12,
      len - 0.04,
      'rock',
      angle,
    )
  }
  function flags(x, y, s, w) {
    for (let k of [-1, 1]) rod(metal, x + (k * w) / 2, y + 1.8, -s, 0.05, 3.6)
    for (let j = 0; j < 16; j++) {
      let f = (j + 0.5) / 16,
        h = y + 3.44 - 0.6 * Math.sin(f * Math.PI)
      box(
        [0x2365e5, 0xf6efcc, 0xd33034, 0x40ae85, 0xffb613][j % 5],
        x + (f - 0.5) * w,
        h,
        -s,
        w * 0.058,
        0.42,
        0.027,
        '',
        0.2 * Math.sin(j),
        0,
        0.22 * Math.cos(Math.PI * f),
      )
    }
  }
  function lodge(x, y, s, name) {
    const x0 = x,
      roof = i === 9 ? 0xb43b36 : navy
    for (const k of [-1, 1]) {
      block(metal, x + k * 3.45, y + 1.58, s, 0.2, 3.16, 8)
      block(navy, x + k * 2.26, y + 1.58, s - 4, 2.46, 3.16, 0.2)
      box(yellow, x + k * 2.22, y + 1.66, -s + 4.12, 1.66, 1.09, 0.08, 'glow')
      for (let z = 0; z < 3; z++)
        box(navy, x + k * 2.22 + (z - 1) * 0.48, y + 1.66, -s + 4.19, 0.065, 1.24, 0.066)
      box(roof, x + k * 1.91, y + 3.62, -s, 4.19, 0.32, 8.8, 'steel', 0, 0, -k * 0.29)
      box(white, x + k * 1.91, y + 3.86, -s, 4.2, 0.19, 8.7, 'snow', 0, 0, -k * 0.29)
      for (let q = 0; q < 2; q++)
        box(metal, x + k * 2.84, y + 0.53 + q * 0.88, -s, 0.95, 0.12, 4, 'steel')
    }
    block(metal, x0, y + 1.6, s + 4, 7, 3.2, 0.26)
    box(roof, x, y + 3.3, -s, 6.86, 0.35, 8)
    box(yellow, x, y + 3.1, -s, 1.7, 0.1, 0.33, 'glow')
    box(white, x, y + 3.32, -s + 4.46, 4.4, 0.73, 0.12)
    sign(x, y + 3.32, s - 4.55, 4.4, 0.72, name, '#862e38')
    l.lights.push([x, y + 2.6, s, yellow])
    extra('roof' + x + '_' + s, x, s, y, 'roof', name)
  }
  function camp(x, y, s, tag) {
    flags(x, y, s - 5, 13)
    for (let k of [-1, 1]) {
      extra(tag + 'tent' + k, x + k * 4.75, s, y, 'tent', 'Bivouac')
      for (let j = 0; j < 3; j++)
        box(j % 2 ? metal : yellow, x + k * 5 + j * 0.54, y + 0.32, -s - 3.52, 0.47, 0.61, 0.52, 'steel')
    }
    beacon(x - 1.7, y, s)
    beacon(x + 1.7, y, s)
    rod(navy, x, y + 0.18, -s, 0.6, 0.36, 0.61, 'steel')
    rod(0xff7335, x, y + 0.4, -s, 0.43, 0.15, 0.46, 'glow')
    l.lights.push([x, y + 0.96, s, 0xff8330])
  }
  function refuge(id, x, s, y, name, loot) {
    lodge(x, y, s, name)
    caseAt(id, x + 1.9, s + 2, y, 'Station locker', loot)
  }
  function contract(id, x, s, y, name, role, title, lines, find, reward) {
    resident(id, x, s, y, role, name, lines[0], null, { lines, job: { title, find, reward } })
  }
  function platform(x, y, s, len) {
    for (let k of [-1, 1]) {
      box(navy, x + k * 1.34, y - 0.16, -s, 0.15, 0.38, len, 'steel')
      box(yellow, x + k * 1.34, y + 0.78, -s, 0.05, 0.07, len)
      for (let j = 0; j < len; j += 3)
        box(navy, x + k * 1.34, y + 0.42, -s + len / 2 - j, 0.092, 0.96, 0.1)
    }
  }
  function skyline(x, y, s) {
    tower(x, y, s, 7)
    tower(x + 12, y - 5, s + 9, 5)
    box(navy, x, y - 1, -s - 5, 28, 1.23, 3, 'steel')
    for (let k = 0; k < 3; k++) box(yellow, x, y + 0.16 + k * 0.28, -s - 4, 26, 0.074, 0.075, 'glow')
    rod(metal, x, y + 7, -s, 0.17, 9)
    rod(white, x, y + 10, -s, 2.45, 1.25, 0.22, 'steel', 0.67, 0.2, 0.8)
  }
  if (i === 0 || i === 4) {
    const a = i === 0 ? 29 : 49,
      base = i === 0 ? 4.5 : 8
    // observation walk and shopping rotunda
    patch(-base - 5, a, a + 7, 10, 0, 0, 'steel')
    patch(-base - 17, a - 8, a + 16, 14, 0, 0, 'hut')
    platform(-base - 15, 0, a + 4, 19)
    let x = -base - 17
    for (let k of [-1, 1]) {
      if (k === -1) block(navy, x + k * 6.96, 1.1, a + 4, 0.21, 2.2, 24)
      for (let j = a - 8; j < a + 16; j += 4) {
        box(metal, x + k * 6.96, 3.16, -j, 0.29, 6.32, 0.26, 'steel')
        box(cyan, x + k * 6.88, 3.48, -j, 0.14, 3.2, 0.29, 'glow')
      }
    }
    box(metal, x, 6.28, -a - 4, 14, 0.32, 24, 'steel')
    for (let j = 0; j < 4; j++) {
      box(cyan, x, 6.09, -a + 5 - j * 6, 9, 0.07, 0.22, 'glow')
    }
    sign(x, 3.45, a + 9, 10, 1.27, 'ORBIT   /   OBSERVATION', '#22236d')
    // Leave a walkable gap at the lateral entry.
    l.blocks = l.blocks.filter((b) => !(Math.abs(b[0] - (x + 6.96)) < 0.01 && b[5] === 24))
    for (let j of [-1, 1]) block(navy, x, 1, a + 4 + j * 12, 14, 2, 0.21)
    sign(-base - 1.8, 2.61, a + 2.3, 4, 0.74, '◀   ORBIT DECK', '#35378e')
    resident(
      'archivist',
      x - 3,
      a + 7,
      0,
      'Guide',
      'Nima',
      'On clear days you can see the shadow of Everest stretch all the way to the horizon.',
      [
        [x - 3, a + 8],
        [x - 3, a - 3],
      ],
    )
    caseAt('orbit', x + 3, a + 12, 0, 'Lost property', { anorak: 1, cash: 40, coffee: 2 })
    skyline(x - 24, -1, a + 13)
  }
  if (i === 0 || i === 4) {
    const a = i === 0 ? 3 : -4
    for (let k of [-1, 1]) {
      for (let j of [a + 2.45, a + 12, a + 21.4]) {
        block(navy, k * 4.72, 0.27, j, 0.72, 0.54, 1.78)
        box(0xaa5f39, k * 4.72, 0.57, -j, 0.82, 0.12, 1.92, 'steel')
        box(0xf0b348, k * 5.02, 0.91, -j, 0.15, 0.76, 1.81)
      }
      for (let j = 0; j < 7; j++) {
        box(0x31316a, k * 5.6, 5.5, -a - 2 - 3.4 * j, 4.7, 0.26, 3.38, 'steel')
        box(0xffab5b, k * 3.22, 5.56, -a - 2 - 3.4 * j, 0.08, 0.095, 3.38, 'glow')
        box(metal, k * 3.22, 6.23, -a - 2 - 3.4 * j, 0.09, 1.3, 0.12)
      }
      for (let j = 0; j < 6; j++) {
        const x = k * (2.36 + j * 0.26)
        box(0xffd878, x, 0.016, -a - 4 - j * 0.25, 0.22, 0.02, 0.22, 'glow')
      }
    }
    for (let j = 0; j < 4; j++) {
      const k = j % 2 ? 1 : -1,
        z = (i === 0 ? 10 : 8) + Math.floor(j / 2) * 9
      for (let m = 0; m < 3; m++) {
        box(navy, k * 9.36, 0.8 + m * 0.76, -z, 0.72, 0.097, 5.8)
        for (let t = 0; t < 11; t++) {
          const color = [0xd94444, 0x558ccc, 0x328f79, yellow, white][(j + m + t) % 5]
          box(color, k * 9.32, 1.09 + m * 0.76, -z + (t - 5) * 0.48, 0.36, 0.45, 0.36)
        }
      }
      sign(
        k * 6.03,
        4.25,
        z + 2.5,
        3.3,
        0.62,
        ['BURGER  •  12', 'HOT JAVA  •  9', 'ICE TOOLS', 'TRAIL FOOD'][j],
        '#72245e',
      )
    }
    resident(
      'clerk',
      -2.9,
      9,
      0,
      'Worker',
      'Pasang',
      'Service staff are checking the north exit. Keep the centre aisle clear.',
      [
        [-2.9, 7],
        [-2.9, 15],
      ],
      { panic: i === 0 ? 5 : 38 },
    )
  }
  if (i === 1) {
    patch(9.5, 59, 67, 12, 3.63, 5.32)
    patch(20, 59, 67, 9, 3.63, 5.32)
    patch(20, 67, 80, 9, 5.32)
    refuge('meter', 20, 73, 5.32, 'PUMP   02', { mitts: 1, heat: 2 })

    skyline(38, 2, 84)
  }
  if (i === 2) {
    // Hidden alternative to the exposed summit ladder, through a small sheltered tunnel.
    patch(-8, 33, 41, 10, -3)
    patch(-15, 33, 41, 4, -3)
    patch(-14, 41, 48, 6, -3, 1)
    patch(-14, 48, 57, 6, 1, 1, 'cave')
    patch(-14, 57, 66, 6, 1, -3.6)
    patch(-14, 66, 71, 6, -3.6)
    patch(-7, 66, 71, 8, -3.6, -4.05)
    for (let j = 47; j <= 58; j += 2) {
      for (let k of [-1, 1]) rock(-14 + k * 4, 1, j, 1.8, 5, 2.1, 'ice')
      rock(-14, 6.6, j, 5, 2, 2.6, 'rock')
    }
    beacon(-15, 1, 49)
    caseAt('pass', -14, 52, 1, 'Survey pack', { parka: 1, water: 1, cash: 65 })
    contract(
      'surveyor',
      -0.7,
      35,
      -3,
      'Mira',
      'Guide',
      'Trace the west tunnel',
      [
        'I dropped my survey notes on a high shelf west of here.',
        'Find my pack inside the tunnel and bring the notes back.',
      ],
      'pass',
      { visor: 1, cash: 110 },
    )
    skyline(36, -12, 78)
  }
  if (i === 3) {
    for (let k of [-1, 1]) {
      patch(k * 21, 22, 52, 20, 0)
      camp(k * 20, 0, 32, 'camp' + k)
      refuge(
        'hut' + k,
        k * 21,
        45,
        0,
        k === 1 ? 'INFIRMARY' : 'RADIO   04',
        k === 1 ? { med: 3, water: 2 } : { radio: 1, heat: 2, parka: 1 },
      )
    }
    contract(
      'nurse',
      16,
      41,
      0,
      'Dr. Sen',
      'Rescue',
      'Recover the radio log',
      [
        'Our expedition log is in the west radio hut.',
        'Bring it to the infirmary. I need a count of everyone still up here.',
      ],
      'hut-1',
      { haul: 1, cash: 100 },
    )
    resident(
      'cook',
      -18,
      27,
      0,
      'Worker',
      'Lhakpa',
      'The red lamps are heaters. The orange tents are where you can rest.',
      [
        [-18, 26],
        [-12, 26],
      ],
    )
    flags(0, 0, 24, 15)
    skyline(-46, -12, 53)
  }
  if (i === 4) {
    resident(
      'guest',
      3,
      54,
      0,
      'Tourist',
      'Rio',
      'I spent three nights sleeping in a hot tub with no water.',
      [
        [3, 54],
        [3, 65],
      ],
    )
    contract(
      'porter',
      -4,
      8,
      0,
      'Mai',
      'Worker',
      'Find the luggage key',
      [
        'There’s a key in lost property on the observation deck past laundry.',
        'Bring it back and I’ll fit you for a new climbing vest.',
      ],
      'orbit',
      { fleece: 1, cash: 75 },
    )
  }
  if (i === 5) {
    patch(22, 42, 74, 19, -2)
    camp(22, -2, 55, 'research')
    refuge('research', 22, 68, -2, 'ICE LAB', { visor: 1, gloves: 1, water: 2 })
    resident(
      'observer',
      20,
      49,
      -2,
      'Guide',
      'Arjun',
      'The crack runs under the entire valley. I’ve been listening to it for weeks.',
      [
        [18, 48],
        [26, 48],
      ],
    )
    skyline(-28, -6, 66)
  }
  if (i === 6) {
    patch(12, 42, 55, 13, 0)
    refuge('rescuehut', 13, 50, 0, 'ROPE DEPOT', { shell: 1, rope: 1, clip: 1, bar: 2 })
    flags(0, 0, 14, 8)
  }
  if (i === 7) {
    for (let [x, y, s] of [
      [-4, 0, 20],
      [8, 3, 55],
    ]) {
      for (let j = 0; j < 5; j++)
        rod(j % 2 ? yellow : navy, x, y + 0.13 + j * 0.26, -s, 1.44 - j * 0.19, 0.23, 1.45 - j * 0.19)
      rod(yellow, x, y + 2.03, -s, 0.035, 1.63, 0.56)
      beacon(x - 1.51, y, s)
      beacon(x + 1.51, y, s)
    }
    flags(2, 3, 62, 11)
  }
  if (i === 8) {
    patch(-18, 39, 55, 26, 0)
    refuge('outpost', -24, 48, 0, 'WEATHER   09', { parka: 1, coffee: 3, heat: 1, flare: 1 })
    resident(
      'weatherman',
      -25,
      48,
      0,
      'Worker',
      'Sol',
      'Use the hand warmers before the next squall. It gets worse past the antenna.',
      null,
      { give: { heat: 1 } },
    )
    for (let j = 0; j < 3; j++) {
      rod(metal, -12 - j * 3, 6, -52, 0.077, 12)
      box(0xff3344, -12 - j * 3, 12, -52, 0.15, 0.22, 0.15, 'glow')
    }
    skyline(23, 3, 99)
  }
  if (i === 9) {
    for (let k of [-1, 1]) {
      patch(k * 22, 22, 60, 22, -4)
      for (let j = 0; j < 3; j++)
        lodge(k * (j === 1 ? 25 : 17), -4, 30 + j * 12, ['TEA HOUSE', 'POST OFFICE', 'LODGE'][j])
      resident(
        'local' + k,
        k * 9,
        36,
        -4,
        k === 1 ? 'Guide' : 'Employee',
        k === 1 ? 'Dawa' : 'Tara',
        'We saw the lights go out up there. Come in and warm up.',
        [
          [k * 9, 32],
          [k * 9, 53],
        ],
      )
    }
    flags(0, -4, 25, 15)
    flags(0, -4, 55, 15)
    for (let k of [-1, 1]) box(yellow, k * 2, -3.967, -97, 0.55, 0.04, 6, 'glow')
    box(yellow, 0, -3.96, -97, 4, 0.04, 0.52, 'glow')
  }
}
