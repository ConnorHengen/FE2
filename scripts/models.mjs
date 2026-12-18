import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { builder, save } from './base.mjs'
import fs from 'node:fs'
const navy = 0x25233a,
  metal = 0xb1c2da,
  gold = 0xffb416,
  red = 0xe22638,
  white = 0xfff2d8,
  black = 0x171528
const roles = {
  Player_Female: red,
  Player_Male: 0x903295,
  NPC_Shaman: 0xb46637,
  NPC_HostileSurvivor: 0x702331,
  NPC_Tourist: 0x198fbe,
  NPC_Guide: 0x3f59ce,
  NPC_Hippie: 0xf77835,
  NPC_Rescue: gold,
  NPC_Worker: 0x49a494,
  NPC_Employee: 0x7650cd,
  NPC_Injured: 0x36b094,
  Arms_Male: 0x903295,
  Arms_Female: red,
}
for (let [role, coat] of Object.entries(roles)) {
  const fp = role.startsWith('Arms'),
    elder = role === 'NPC_Shaman',
    girl = role.includes('Female') || role.includes('Employee'),
    skin = elder ? coat : role.includes('Rescue') ? 0x935032 : 0xd79060,
    hair = elder ? 0xd7c8bd : girl ? 0x45222a : 0x744337
  const { group, box, ball, rod } = builder()
  const bones = [],
    byName = {},
    parts = []
  function bone(n, parent, x, y, z = 0) {
    const b = new T.Bone()
    b.name = n
    b.position.set(x, y, z)
    if (parent) byName[parent].add(b)
    bones.push(b)
    byName[n] = b
    return b
  }
  bone('Hips', '', 0, 0.93)
  bone('Spine', 'Hips', 0, 0.22)
  bone('Chest', 'Spine', 0, 0.23)
  bone('Head', 'Chest', 0, 0.23)
  bone('Pack', 'Chest', 0, -0.09, 0.18)
  function weight(n) {
    for (const o of group.children.splice(0)) {
      o.updateMatrix()
      let g = o.geometry.toNonIndexed().applyMatrix4(o.matrix)
      const count = g.attributes.position.count
      const idx = new Uint16Array(count * 4),
        w = new Float32Array(count * 4)
      for (let i = 0; i < count; i++) {
        idx[i * 4] = bones.indexOf(byName[n])
        w[i * 4] = 1
      }
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(idx, 4))
      g.setAttribute('skinWeight', new T.Float32BufferAttribute(w, 4))
      parts.push([g, o.material])
    }
  }
  if (!fp) {
    rod(elder ? white : navy, 0, 0.92, 0, 0.18, 0.2, 0.2, 'Pants')
    rod(black, 0, 1, 0, 0.188, 0.063)
    box(gold, 0, 1, -0.19, 0.087, 0.055, 0.02)
    weight('Hips')
    rod(coat, 0, 1.155, 0, 0.215, 0.27, 0.193, 'Coat').scale.z = 0.79
    weight('Spine')
    ball(coat, 0, 1.36, 0, girl ? 0.232 : 0.263, 0.21, 0.174, 'Coat')
    rod(elder ? skin : navy, 0, 1.52, 0, 0.134, 0.1, 0.148)
    if (!elder) {
      box(navy, 0, 1.32, 0.205, 0.35, 0.48, 0.19)
      box(0xb35222, 0, 1.31, 0.317, 0.3, 0.28, 0.064)
      rod(0xe3732b, 0, 1.55, 0.235, 0.083, 0.47, 0.083, '', 0, 0, 1.57)
      for (let k of [-1, 1]) {
        box(navy, 0.14 * k, 1.33, -0.135, 0.04, 0.37, 0.052)
        box(metal, 0.14 * k, 1.31, -0.165, 0.05, 0.041, 0.017)
        box(navy, 0.15 * k, 1.55, 0.235, 0.033, 0.172, 0.172)
      }
      box(metal, 0, 1.28, -0.173, 0.012, 0.37, 0.012)
    } else
      for (let i = 0; i < 18; i++)
        ball(
          0x542622,
          0.144 * Math.cos(i * 0.35),
          1.4 + 0.11 * Math.sin(i * 0.35),
          -0.15,
          0.021,
          0.022,
          0.02,
        )
    weight('Chest')
    ball(skin, 0, 1.65, -0.026, 0.128, 0.169, 0.135)
    ball(hair, 0, 1.728, 0.002, 0.145, 0.114, 0.145)
    ball(skin, 0, 1.635, -0.158, 0.024, 0.031, 0.031)
    box(0x732c25, 0, 1.59, -0.145, 0.054, 0.01, 0.012)
    for (let k of [-1, 1]) {
      ball(girl ? hair : skin, k * 0.12, 1.66, 0, 0.029, 0.062, 0.039)
      ball(elder ? white : navy, 0.059 * k, 1.674, -0.141, 0.061, elder ? 0.012 : 0.045, 0.026)
      box(elder ? hair : 0x639bd9, k * 0.06, 1.692, -0.166, 0.064, 0.009, 0.005)
    }
    if (elder) {
      rod(hair, 0, 1.52, -0.11, 0.103, 0.2, 0.014)
      ball(hair, 0, 1.864, 0.034, 0.075, 0.091, 0.071)
      box(white, 0, 1.73, -0.146, 0.117, 0.017, 0.01)
    }
    if (girl) ball(hair, 0, 1.61, 0.14, 0.064, 0.21, 0.061)
    if (!girl && !elder) {
      rod(coat, 0, 1.78, 0, 0.091, 0.125, 0.152)
      rod(navy, 0, 1.739, 0, 0.151, 0.044)
    }
    weight('Head')
  }
  for (let k of [-1, 1]) {
    const s = k < 0 ? 'L' : 'R'
    bone('Arm' + s, 'Chest', k * 0.213, 0.037)
    bone('Elbow' + s, 'Arm' + s, k * 0.31, 0)
    bone('Hand' + s, 'Elbow' + s, k * 0.283, 0)
    bone('Grip' + s, 'Hand' + s, k * 0.083, 0)
    const arm = (x, r, len, c, n) => rod(c, x * k, 1.417, 0, r, len, r * 0.975, n, 0, 0, Math.PI / 2)
    arm(0.363, 0.094, 0.31, coat, 'Coat')
    ball(coat, k * 0.235, 1.417, 0, 0.105, 0.107, 0.105, 'Coat')
    if (!elder) arm(0.362, 0.096, 0.045, white, 'Stripe')
    weight('Arm' + s)
    arm(0.639, 0.083, 0.26, coat, 'Coat')
    ball(coat, 0.52 * k, 1.417, 0, 0.085, 0.09, 0.085, 'Coat')
    if (!elder) {
      arm(0.698, 0.085, 0.063, gold, 'Stripe')
      arm(0.773, 0.073, 0.067, navy, 'Gloves')
      arm(0.753, 0.079, 0.011, black, 'Welt')
      arm(0.782, 0.076, 0.012, black, 'Welt')
      for (let j = 0; j < 3; j++) arm(0.55 + 0.043 * j, 0.085, 0.012, coat, 'Coat')
      if (k === -1) {
        box(black, -0.755, 1.491, 0, 0.064, 0.035, 0.075)
        box(0x5bddb7, -0.755, 1.511, 0, 0.045, 0.01, 0.058)
      }
    }
    weight('Elbow' + s)
    const glove = elder ? skin : navy
    ball(glove, 0.864 * k, 1.417, 0, 0.097, 0.049, 0.063, 'Gloves')
    for (let i = 0; i < 4; i++)
      ball(glove, 0.947 * k, 1.409, 0.036 - i * 0.024, 0.048, 0.028, 0.016, 'Gloves')
    ball(glove, 0.876 * k, 1.4, -0.057, 0.051, 0.031, 0.027, 'Gloves')
    if (!elder) {
      for (let j = 0; j < 3; j++) box(0x4e496b, 0.882 * k, 1.46, 0.029 - j * 0.027, 0.047, 0.016, 0.018)
      box(0x9f85aa, 0.848 * k, 1.465, 0, 0.011, 0.006, 0.065)
    }
    weight('Hand' + s)
    bone('Thigh' + s, 'Hips', k * 0.105, 0)
    bone('Knee' + s, 'Thigh' + s, 0, -0.426)
    bone('Foot' + s, 'Knee' + s, 0, -0.4)
    if (!fp) {
      const leg = elder ? skin : 0x555572
      rod(leg, 0.105 * k, 0.707, 0, 0.105, 0.425, 0.087, 'Pants')
      if (!elder) box(navy, 0.18 * k, 0.714, 0, 0.077, 0.16, 0.145)
      weight('Thigh' + s)
      rod(leg, 0.105 * k, 0.328, 0, 0.089, 0.39, 0.071, 'Pants')
      ball(leg, 0.105 * k, 0.51, 0, 0.09, 0.092, 0.091, 'Pants')
      weight('Knee' + s)
      box(elder ? skin : navy, 0.105 * k, 0.085, -0.045, 0.159, 0.139, 0.27, 'Boots')
      box(black, 0.105 * k, 0.023, -0.045, 0.17, 0.046, 0.28)
      if (!elder) box(gold, 0.105 * k, 0.143, -0.11, 0.117, 0.036, 0.091)
      weight('Foot' + s)
    }
  }
  const materials = [],
    geos = []
  for (const mat of new Set(parts.map((p) => p[1]))) {
    materials.push(mat)
    geos.push(mergeGeometries(parts.filter((p) => p[1] === mat).map((p) => p[0])))
  }
  const mesh = new T.SkinnedMesh(mergeGeometries(geos, true), materials)
  mesh.name = 'Body'
  group.add(mesh)
  group.add(bones[0])
  group.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  const clips = []
  for (const [name, swing, lean, lift] of [
    ['Idle', 0.04, -0.04, 0],
    ['Walk', 0.48, -0.09, 0.12],
    ['Sprint', 0.87, -0.29, 0.48],
    ['Crouch', 0.22, -0.52, 0.64],
    ['Slide', 0.12, -0.19, 1.04],
    ['Jump', 0.15, -0.22, 0.76],
    ['Fall', 0.13, 0.14, 0.15],
    ['Climb', 0.52, -0.08, 0.82],
    ['Mantle', 0.65, -0.46, 0.61],
    ['Balance', 0.25, -0.1, 0.18],
    ['Exhausted', 0.09, -0.68, 0.29],
    ['Talk', 0.08, -0.05, 0],
    ['Use', 0.14, -0.2, 0.1],
    ['Carry', 0.26, -0.17, 0.11],
    ['Flare', 0.28, -0.05, 0],
    ['Attack', 0.3, -0.44, 0.25],
    ['Hit', 0.24, 0.29, 0.36],
    ['Block', 0.21, -0.15, 0.21],
  ]) {
    const tracks = []
    function track(n, f) {
      const v = [0, 1, 0, -1, 0].flatMap((t) =>
        new T.Quaternion().setFromEuler(new T.Euler(...f(t))).toArray(),
      )
      tracks.push(new T.QuaternionKeyframeTrack(n + '.quaternion', [0, 0.25, 0.5, 0.75, 1], v))
    }
    track('Spine', (t) => [lean + t * (name === 'Exhausted' ? 0.11 : 0.022), t * swing * 0.12, 0])
    track('Head', (t) => [-lean * 0.54 + t * (name === 'Talk' ? 0.12 : 0.025), 0.076 * t, 0])
    for (let k of [-1, 1]) {
      const s = k < 0 ? 'L' : 'R'
      track('Thigh' + s, (t) => [k * t * swing + lift, 0, 0])
      track('Knee' + s, (t) => [-lift * 1.25 - Math.max(0, t * k) * swing * 0.71, 0, 0])
      track('Arm' + s, (t) => [-t * k * swing, 0, k * (name === 'Balance' ? -0.2 : -1.39)])
      track('Elbow' + s, (t) => [0, k * 0.37, 0])
    }
    clips.push(new T.AnimationClip(name, 1, tracks))
  }
  await save((fp ? 'FP_' : 'CH_') + role, group, clips)
}
const items = JSON.parse(fs.readFileSync('public/data/items.json'))
for (const [id, [, , , name, slot, , color]] of Object.entries(items)) {
  const { group, box, rod, ball, add } = builder()
  const c = color ? parseInt(color.slice(1), 16) : red
  const ring = (r, t, x, y, z) => add(new T.TorusGeometry(r, t, 7, 20), c, x, y, z)
  if (id === 'axe') {
    rod(0xf27b12, 0, 0.09, 0, 0.023, 0.57)
    rod(navy, 0, -0.085, 0, 0.027, 0.26)
    rod(metal, 0, 0.314, 0, 0.031, 0.043)
    for (let i = 0; i < 4; i++) rod(0xf9df97, 0, 0.13 + i * 0.021, 0, 0.0236, 0.006)
    box(navy, 0, 0.244, 0, 0.029, 0.076, 0.047)
    box(white, 0, 0.244, 0, 0.009, 0.054, 0.049)
    for (let i = 0; i < 7; i++) rod(black, 0, -0.19 + i * 0.032, 0, 0.029, 0.011)
    const sh = new T.Shape()
    sh.moveTo(-0.26, 0.27)
    sh.quadraticCurveTo(-0.15, 0.45, 0.14, 0.41)
    sh.lineTo(0.18, 0.33)
    sh.lineTo(0.04, 0.35)
    sh.lineTo(0.015, 0.31)
    sh.lineTo(-0.04, 0.32)
    sh.lineTo(-0.044, 0.35)
    sh.lineTo(-0.14, 0.335)
    sh.closePath()
    add(
      new T.ExtrudeGeometry(sh, {
        depth: 0.035,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelSegments: 1,
      }),
      metal,
      0,
      0,
      -0.02,
    )
    for (let i = 0; i < 4; i++) rod(navy, -0.12 + i * 0.045, 0.369, 0, 0.009, 0.05, 0.009, '', 1.57)
  } else if (id === 'rope' || id === 'clip') {
    for (let i = 0; i < (id === 'rope' ? 7 : 1); i++) ring(0.09, 0.012, 0, 0, i * 0.018).scale.y = 1.55
    box(metal, 0.09, 0, 0.04, 0.033, 0.09, 0.12)
  } else if (['o2', 'nitro', 'water', 'flare', 'coffee', 'torch', 'cell'].includes(id)) {
    let r = id === 'flare' ? 0.022 : id === 'o2' || id === 'nitro' ? 0.09 : 0.045,
      h = id === 'coffee' ? 0.15 : r > 0.05 ? 0.39 : 0.25
    rod(
      { o2: gold, water: 0x378dec, coffee: white, torch: navy, nitro: metal, cell: gold }[id] || red,
      0,
      0.04,
      0,
      r,
      h,
    )
    for (let k of [-1, 1]) rod(metal, 0, 0.04 + k * h * 0.48, 0, r * 1.08, 0.02)
    rod(id === 'nitro' ? gold : navy, 0, 0.044, 0, r * 1.02, h * 0.31)
    rod(black, 0, h * 0.5 + 0.072, 0, r * 0.62, 0.053)
    if (id === 'o2') {
      ball(gold, 0, 0.23, 0, r, 0.063, r)
      box(metal, 0, 0.313, 0, 0.113, 0.039, 0.05)
    }
  } else if (slot === 'Eyewear') {
    for (let k of [-1, 1]) {
      ball(navy, 0.054 * k, 0, 0, 0.063, 0.043, 0.032)
      ball(c, 0.054 * k, 0, -0.009, 0.057, 0.038, 0.029)
      box(navy, 0.11 * k, 0, 0.055, 0.012, 0.01, 0.116)
    }
  } else if (slot === 'Headwear' || slot === 'Face') {
    rod(c, 0, 0, 0, 0.126, 0.066, 0.136)
    if (id === 'beanie') {
      ball(c, 0, 0.032, 0, 0.147, 0.101, 0.15)
      ball(white, 0, 0.139, 0, 0.036, 0.036, 0.036)
    }
    if (id === 'hat') {
      box(navy, 0, 0, -0.134, 0.1, 0.078, 0.052)
      ball(white, 0, 0, -0.164, 0.031, 0.031, 0.011)
    }
  } else if (slot === 'Backpack') {
    box(c, 0, 0, 0.137, 0.41, 0.52, 0.27)
    box(navy, 0, -0.04, 0.286, 0.33, 0.25, 0.065)
  } else if (slot === 'Jacket' || slot === 'Base layer') {
    rod(c, 0, -0.095, 0, 0.264, 0.46, 0.21).scale.z = 0.75
    rod(navy, 0, 0.119, 0, 0.16, 0.102)
    box(white, 0, -0.08, -0.191, 0.018, 0.424, 0.014)
  } else if (['Trousers', 'Gloves', 'Boots', 'Accessories'].includes(slot)) {
    for (let k of [-1, 1]) {
      box(c, 0.1 * k, 0, 0, 0.16, slot === 'Trousers' ? 0.53 : 0.15, 0.21)
      box(navy, 0.1 * k, -0.08, 0, 0.167, 0.05, 0.23)
    }
  } else {
    box(
      id === 'radio' ? navy : id === 'bar' ? gold : id === 'cash' ? 0x28bc88 : c,
      0,
      0,
      0,
      0.21,
      0.126,
      0.066,
    )
    if (id === 'med') {
      box(white, 0, 0, 0, 0.1, 0.027, 0.071)
      box(white, 0, 0, 0, 0.025, 0.102, 0.073)
    } else {
      box(white, 0, 0, 0, 0.15, 0.049, 0.07)
      if (id === 'radio') rod(black, 0.071, 0.127, 0, 0.012, 0.14)
    }
  }
  await save((slot ? 'GEAR_' : 'ITEM_') + name, group)
}
