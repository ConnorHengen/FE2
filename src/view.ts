import * as T from 'three'
import { Rig, load } from './rig'
import { Game } from './sim'
import { settings } from './storage'
const V = T.Vector3
const tex = new T.TextureLoader()
function map(name: string) {
  const t = tex.load('./art/' + name + '.png')
  t.colorSpace = T.SRGBColorSpace
  return t
}
const panorama = map('mountain'),
  tiles = map('atlas')
panorama.wrapS = T.MirroredRepeatWrapping
panorama.repeat.x = 2
const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
function glowTexture() {
  const c = canvas(64, 64),
    a = c.getContext('2d')!,
    g = a.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.22, '#ffffff6a')
  g.addColorStop(1, '#ffffff00')
  a.fillStyle = g
  a.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(c)
}
const glow = glowTexture()
function label([x, y, s, w, h, text, bg, rot]: any[]) {
  const c = canvas(512, Math.round((512 * h) / w)),
    a = c.getContext('2d')!
  a.fillStyle = bg
  a.fillRect(0, 0, c.width, c.height)
  a.strokeStyle = '#f2db98'
  a.lineWidth = 6
  a.strokeRect(3, 3, 506, c.height - 6)
  a.fillStyle = 'white'
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  a.font = 'italic 900 ' + c.height * 0.55 + 'px sans-serif'
  a.fillText(text, 256, c.height * 0.54, 469)
  const m = new T.CanvasTexture(c)
  m.colorSpace = T.SRGBColorSpace
  const sign = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: m }))
  sign.position.set(x, y, -s)
  sign.rotation.y = rot
  return sign
}
function block(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  lit = false,
) {
  const m = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    lit
      ? new T.MeshBasicMaterial({ color: c })
      : new T.MeshPhongMaterial({ color: c, specular: 0x626b88 }),
  )
  m.position.set(x, y, z)
  g.add(m)
  return m
}
export class View {
  renderer = new T.WebGLRenderer({
    canvas: document.querySelector('#game')!,
    antialias: false,
    alpha: true,
  })
  scene = new T.Scene()
  cam = new T.PerspectiveCamera(70, 1, 0.028, 450)
  overlay = new T.Scene()
  fpCam = new T.PerspectiveCamera(65, 1, 0.023, 5)
  world = new T.Group()
  figures: Record<string, Rig> = {}
  bodies: Record<string, T.Group> = {}
  player!: Rig
  arms!: Rig
  sky = new T.Mesh(
    new T.CylinderGeometry(160, 160, 185, 80, 1, true),
    new T.MeshBasicMaterial({ map: panorama, side: T.BackSide, fog: false }),
  )
  hemi = new T.HemisphereLight(0xdfeaff, 0x9894d6, 1.8)
  sun = new T.DirectionalLight(0xffe2ca, 1.96)
  light = new T.PointLight(0xff6031, 0, 13)
  spot = new T.SpotLight(0xe3f6ff, 0, 26, 0.58, 0.64)
  warm = new T.PointLight(0xff9a4a, 20, 9)
  snow = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      color: 0xffffff,
      size: 0.078,
      map: glow,
      transparent: true,
      depthWrite: false,
    }),
  )
  stones: T.Mesh[] = []
  bridge: T.Mesh[] = []
  flash = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0xff5724,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  eye = 1.59
  lean = 0
  helicopter = new T.Group()
  rotors = new T.Group()
  spark = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0xffef86,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  preview = new T.Scene()
  pvCam = new T.PerspectiveCamera(33, 1, 0.1, 8)
  dummy!: Rig
  w = 0
  h = 0
  constructor() {
    this.renderer.autoClear = false
    const heli = this.helicopter
    const body = new T.Mesh(new T.SphereGeometry(1, 12, 9), new T.MeshPhongMaterial({ color: 0xe43e32 }))
    body.scale.set(1.6, 1.41, 3.12)
    heli.add(body)
    block(heli, 0x18293d, 0, 0.22, 1.4, 2.7, 1.44, 2.58)
    block(heli, 0xffae18, 0, 0.24, -4.6, 0.55, 0.6, 5.7)
    block(heli, 0xcc281e, 0, 1, -7, 0.19, 2, 0.97)
    block(heli, 0xff1138, 0, 2, -7, 0.17, 0.16, 0.2, true)
    for (let k of [-1, 1]) {
      block(heli, 0x303344, k, -1.62, 0, 0.14, 0.11, 4.2)
      block(heli, 0x303344, k, -1.15, 0, 0.12, 0.97, 0.15)
    }
    block(heli, 0x323344, 0, 1.6, 0, 0.16, 1.18, 0.16)
    heli.add(this.rotors)
    this.rotors.position.y = 2.1
    block(this.rotors, 0x363753, 0, 0, 0, 11, 0.08, 0.26)
    block(this.rotors, 0x363753, 0, 0, 0, 0.26, 0.08, 11)
    this.scene.add(heli)
    this.sun.position.set(-12, 18, 9)
    this.sky.scale.x = -1
    this.sky.scale.y = 1.35
    this.scene.fog = new T.FogExp2(0xacbcf6, 0.016)
    this.scene.add(
      this.world,
      this.cam,
      this.hemi,
      this.sun,
      this.sky,
      this.light,
      this.spot,
      this.spot.target,
      this.warm,
      this.snow,
    )
    this.snow.geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        Array.from({ length: 7200 }, () => Math.random() * 30 - 15),
        3,
      ),
    )
    this.overlay.add(this.fpCam, new T.HemisphereLight(0xfff3ff, 0x988acb, 2.2), this.sun.clone())
    this.pvCam.position.set(0, 1, 3.65)
    this.preview.add(this.hemi.clone(), this.sun.clone())
    for (let i = 0; i < 16; i++) {
      const rock = new T.Mesh(
        new T.DodecahedronGeometry(0.47),
        new T.MeshPhongMaterial({ color: 0x80829b }),
      )
      this.scene.add(rock)
      this.stones.push(rock)
    }
  }
  async build(g: Game) {
    this.world.clear()
    this.figures = {}
    this.bodies = {}
    this.bridge = []
    const [level, hero, hands] = await Promise.all([
      load(g.l.model),
      load('CH_Player_' + g.p.hero),
      load('FP_Arms_' + g.p.hero),
    ])
    const env = level.scene.clone()
    const mats = new Map<string, T.Material>()
    env.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      const name = m.material.name,
        key = name.split('_')[0],
        color = m.material.color
      if (key === 'bridge') this.bridge.push(m)
      if (!mats.has(name)) {
        const mat =
          key === 'glow'
            ? new T.MeshBasicMaterial({ color })
            : new T.MeshPhongMaterial({
                color,
                side: T.DoubleSide,
                specular: key === 'ice' ? 0x9bcef4 : 0x545177,
                shininess: key === 'snow' ? 22 : 48,
              })
        const i = ['rock', 'ice', 'snow', 'steel', 'bridge'].indexOf(key)
        if (i >= 0) {
          const atlasIndex = Math.min(i, 3)
          // Tile the appropriate quadrant across long floors and walls.
          mat.map = tiles
          mat.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <map_fragment>',
              'diffuseColor *= texture2D(map, vec2(' +
                ((atlasIndex % 2) * 0.5 + 0.003) +
                ',' +
                (atlasIndex < 2 ? 0.503 : 0.003) +
                ')+fract(vMapUv)*0.494);',
            )
          }
          mat.customProgramCacheKey = () => String(atlasIndex)
        }
        mats.set(name, mat)
      }
      m.material = mats.get(name)!
    })
    this.world.add(env)
    // Small pools of coloured light on interior floors, baked by position.
    for (const a of g.l.areas) {
      if (!['mall', 'lift', 'plant'].includes(a.type)) continue
      for (let s = a.a + 1; s < a.b; s += 4)
        for (let k of [-1, 1]) {
          const pool = new T.Mesh(
            new T.PlaneGeometry(5, 6),
            new T.MeshBasicMaterial({
              color: k === 1 ? 0xff9663 : 0x679bff,
              map: glow,
              transparent: true,
              opacity: 0.34,
              blending: T.AdditiveBlending,
              depthWrite: false,
            }),
          )
          pool.rotation.x = -Math.PI / 2
          pool.position.set(a.x + k * a.w * 0.21, a.y + 0.019, -s)
          this.world.add(pool)
        }
    }
    for (const s of g.l.signs) this.world.add(label(s))
    for (const [x, y, s, color] of g.l.lights) {
      const sp = new T.Sprite(
        new T.SpriteMaterial({ map: glow, color, blending: T.AdditiveBlending, depthWrite: false }),
      )
      sp.position.set(x, y, -s)
      sp.scale.set(2, 2, 1)
      this.world.add(sp)
    }
    const shadow = (rig: Rig) => {
      const plane = new T.Mesh(
        new T.PlaneGeometry(1.72, 1.14),
        new T.MeshBasicMaterial({
          map: glow,
          color: 0x030520,
          transparent: true,
          opacity: 0.91,
          depthWrite: false,
        }),
      )
      plane.rotation.x = -Math.PI / 2
      plane.position.y = 0.024
      rig.root.add(plane)
    }
    this.player = new Rig(hero)
    shadow(this.player)
    this.world.add(this.player.root)
    this.dummy = new Rig(hero)
    this.preview.clear()
    this.preview.add(this.dummy.root, this.hemi.clone(), this.sun.clone())
    this.fpCam.clear()
    this.arms = new Rig(hands, true)
    this.fpCam.add(this.arms.root)
    this.arms.root.position.set(0, -1.54, 0.036)
    await Promise.all(
      g.objects.map(async (o) => {
        if (o.role) {
          const f = new Rig(await load('CH_NPC_' + o.role))
          this.figures[o.id] = f
          shadow(f)
          this.world.add(f.root)
        } else this.prop(o)
      }),
    )
  }
  prop(o: Game['objects'][number]) {
    const b = new T.Group()
    this.world.add(b)
    b.position.set(o.x, o.y, -o.s)
    this.bodies[o.id] = b
    const steel = 0x586488,
      ink = 0x272841,
      yellow = 0xffbf24,
      t = o.kind
    if (t === 'loot' || t === 'cargo' || t === 'switch') {
      const h = o.name.toLowerCase().includes('locker') ? 2 : t === 'switch' ? 1.35 : 0.68
      block(b, t === 'switch' ? 0xcd4923 : steel, 0, h * 0.5, 0, 1, h, 0.73)
      for (let k of [-1, 1]) {
        block(b, yellow, 0.32 * k, h * 0.5, 0, 0.071, h + 0.04, 0.77)
        block(b, ink, 0, h * 0.5 + k * h * 0.4, 0, 1.045, 0.07, 0.77)
      }
      if (h === 2) {
        for (let i = 0; i < 4; i++) block(b, ink, 0, 1.76 - i * 0.06, 0.377, 0.41, 0.025, 0.037)
        block(b, ink, 0.205, 1, 0.38, 0.08, 0.31, 0.056)
        block(b, 0xbaccdd, 0.21, 0.99, 0.42, 0.031, 0.23, 0.04)
        b.add(label([0, 1.24, -0.382, 0.48, 0.19, '▲   0' + ((o.s % 9) + 1), '#223061', 0]))
      } else {
        for (let k of [-1, 1]) block(b, 0xc1c9d8, k * 0.31, h * 0.74, 0.41, 0.092, 0.154, 0.029)
        block(b, ink, 0, h * 0.38, 0.38, 0.31, 0.079, 0.066)
      }
      block(b, 0x34ffdc, 0, h * 0.74, 0.383, 0.36, 0.084, 0.036, true)
      b.add(label([0, h + 0.22, 0, 1.72, 0.36, o.name, '#263865', 0]))
    }
    if (t === 'plate') block(b, 0x38edab, 0, 0.07, 0, 2.14, 0.03, 2.14, true)
    if (t === 'crate') {
      block(b, 0xab6731, 0, 0.52, 0, 1, 1.04, 1)
      for (let k of [-1, 1]) block(b, ink, 0.32 * k, 0.52, 0, 0.07, 1.06, 1.04)
    }
    if (t === 'hurdle' || t === 'ice' || t === 'brittle') {
      if (t === 'brittle') b.scale.set(0.34, 0.61, 1)
      const h = t !== 'hurdle' ? 3.6 : 0.49
      for (let j = -6; j <= 6; j++) {
        const r = new T.Mesh(
          new T.DodecahedronGeometry(1),
          new T.MeshPhongMaterial({ color: 0x86daff, shininess: 37, map: tiles }),
        )
        r.geometry.attributes.uv.array.forEach((v, i, arr) => (arr[i] = 0.51 + v * 0.47))
        r.scale.set(0.73, h * (0.65 + Math.cos(j * 2) * 0.09), 0.42)
        r.position.set(j * 0.71, h * 0.41, 0)
        b.add(r)
      }
    }
    if (t === 'door') {
      b.add(
        label([
          0,
          2.02,
          -0.16,
          2.24,
          0.5,
          o.id === 'lift' ? 'SUMMIT   /   8,848 m' : 'KEEP CLEAR',
          '#26234a',
          0,
        ]),
      )
      for (let k of [-1, 1]) {
        block(b, steel, k * 0.699, 1.68, 0, 1.39, 3.36, 0.26)
        for (let q of [-1, 1]) block(b, yellow, k * 0.699, 1.14, q * 0.14, 1.37, 0.093, 0.02, true)
      }
    }
  }
  render(g: Game, t: number, dt: number, preview: boolean) {
    const p = g.p,
      r = this.renderer,
      W = innerWidth,
      H = innerHeight
    let w = Math.floor((Math.min(1440, W) * settings.resolution) / 100),
      h = Math.floor((w * H) / W)
    if (w !== this.w || h !== this.h) {
      this.w = w
      this.h = h
      r.setSize(w, h, false)
      for (let c of [this.cam, this.fpCam]) {
        c.aspect = W / H
        c.updateProjectionMatrix()
      }
    }
    r.setViewport(0, 0, w, h)
    r.setScissorTest(false)
    r.setClearColor(0x6e94cd, 1)
    r.clear()
    const night = p.weather === 'Night',
      storm = p.weather === 'Blizzard',
      cave = g.area?.type === 'cave',
      inside = g.shelter
    const fog = this.scene.fog as T.FogExp2
    fog.density = cave ? 0.043 : inside ? 0.018 : storm ? 0.086 : night ? 0.026 : 0.011
    fog.color.set(cave ? 0x2555a2 : night ? 0x152559 : storm ? 0xa8bde2 : 0xadcafa)
    this.sky.material.color.set(night ? 0x27336e : storm ? 0x999fb8 : 0xffffff)
    this.helicopter.visible = p.chapter === 9
    const descent = p.rescueTime >= 0 ? Math.min(1, (p.time - p.rescueTime) * 0.225) : 0
    this.helicopter.position.set(
      (1 - descent) * 18,
      -2.19 + (1 - descent) * 19 + 0.08 * Math.sin(t * 4),
      -99 - (1 - descent) * 23,
    )
    this.rotors.rotation.y = t * 26

    this.sky.visible = !storm || inside
    r.setClearColor(fog.color, 1)
    r.clear()
    this.hemi.intensity = cave ? 0.92 : inside ? 1.54 : night ? 0.63 : 1.79
    this.sun.intensity = cave ? 0.59 : inside ? 1.19 : night ? 0.49 : 1.91
    this.hemi.color.set(cave ? 0x689eff : 0xe3ecff)
    const pos = new V(p.x, p.y, -p.s),
      cam = this.cam
    const third = p.third || !!g.dialog
    const heading = g.dialog
      ? Math.atan2(p.actors[g.dialog.o.id].x - p.x, p.actors[g.dialog.o.id].s - p.s)
      : p.yaw
    cam.rotation.set(g.dialog ? -0.09 : p.pitch, -heading, 0, 'YXZ')
    const bob = g.pose === 'Walk' || g.pose === 'Sprint' ? 0.028 * Math.sin(t * 12) : 0
    cam.position.copy(pos)
    this.eye += ((g.low ? 1 : 1.59) - this.eye) * (1 - Math.exp(-dt * 18))
    const target = g.dialog ? 57 : g.pose === 'Sprint' ? 76 : g.pose === 'Slide' ? 80 : 70
    cam.fov += (target - cam.fov) * (1 - Math.exp(-dt * 9))
    cam.updateProjectionMatrix()
    const sideways = g.vx * Math.cos(heading) - g.vs * Math.sin(heading)
    this.lean += (-sideways * 0.005 - this.lean) * (1 - Math.exp(-dt * 9))
    cam.rotateZ(this.lean + (g.pose === 'Balance' ? 0.024 * Math.sin(t * 2) : 0))
    cam.position.y += this.eye + bob - 0.11 * Math.sin(g.landing * Math.PI)
    this.arms.root.rotation.z = this.lean * 2
    this.arms.root.position.y = -1.535 + bob * 0.35 + 0.018 * Math.sin(g.landing * Math.PI)
    if (third) {
      const back = new V(g.dialog ? 0.61 : 0.48, 0.28, g.dialog ? 1.36 : 2.93).applyQuaternion(
        cam.quaternion,
      )
      const ray = new T.Raycaster(cam.position, back.clone().normalize(), 0.08, back.length())
      const hit = ray.intersectObjects(
        [this.world.children[0], ...Object.values(this.bodies).filter((b) => b.visible)],
        true,
      )[0]
      if (hit) back.setLength(Math.max(0.1, hit.distance - 0.22))
      cam.position.add(back)
    }
    cam.position.y += Math.min(1, g.shake) * 0.067 * Math.sin(t * 51)
    this.sky.position.copy(cam.position)
    this.player.root.position.copy(pos)
    this.player.root.rotation.y = -heading
    this.player.root.visible = third && cam.position.distanceTo(pos) > 1.66
    const rig = third ? this.player : this.arms
    rig.dress(p.gear)
    rig.animate(g.pose, t, dt, p.bag[g.held] || p.flare > 0 || g.useTime > 0 ? g.held : '', g.low)
    this.flash.visible = p.flare > 0
    rig.item.add(this.flash)
    this.flash.position.set(0.08, 0.26, -0.052)
    this.flash.scale.setScalar(0.46 + 0.035 * Math.sin(t * 49))
    rig.item.add(this.spark)
    this.spark.visible = p.flare > 0
    this.spark.position.set(0.072, 0.226, -0.042)
    this.spark.scale.set(0.12, 0.23 + Math.sin(t * 28) * 0.03, 0.12)
    this.light.position.copy(cam.position)
    this.light.intensity = p.flare > 0 ? 44 + Math.sin(t * 34) * 5 : 0
    this.spot.position.copy(cam.position)
    this.spot.target.position.copy(cam.position).add(cam.getWorldDirection(new V()))
    this.spot.intensity = p.light || g.mod('lamp') ? 90 : 0
    let near = Infinity
    for (const [x, y, s] of g.l.lights) {
      const d = Math.hypot(p.x - x, p.s - s)
      if (d < near) {
        near = d
        this.warm.position.set(x, y, -s)
      }
    }
    this.warm.intensity = near > 9 ? 0 : 27
    for (const o of g.objects) {
      const a = p.actors[o.id],
        f = this.figures[o.id]
      if (f) {
        f.root.visible = a.hp > 0 && Math.hypot(p.x - a.x, p.s - a.s) < 46
        if (!f.root.visible) continue
        f.root.position.set(a.x, a.y, -a.s)
        f.root.rotation.y = -a.yaw
        if (o.kind === 'fallen') {
          f.root.rotation.z = 1.41
          f.root.position.y += 0.1
        }
        f.animate(g.dialog?.o === o ? 'Talk' : a.mode, t, dt)
      } else {
        if (!this.bodies[o.id]) this.prop(o)
        const b = this.bodies[o.id]
        b.visible = !p.open[o.id] && (!p.clear[o.id] || !['loot', 'cargo'].includes(o.kind))
        if (o.kind === 'plate') b.visible = !!p.clear.plate
        if (o.kind === 'crate') b.position.z = -p.crateS
        if (o.kind === 'door')
          b.position.y = o.y + (o.id === 'lift' && p.time < 3 ? Math.max(0, p.time - 2.4) * 4.5 : 0)
      }
    }
    for (let m of this.bridge) m.visible = !p.open.bridge
    this.snow.visible = !inside && (storm || p.weather === 'Light snow')
    if (this.snow.visible) {
      this.snow.position.copy(cam.position)
      const v = this.snow.geometry.attributes.position
      for (let i = 0; i < v.count; i++) {
        v.setY(i, ((v.getY(i) + 45 - dt * (storm ? 10 : 2)) % 30) - 15)
        v.setX(i, ((v.getX(i) + 45 + dt * (storm ? 11 : 0.42)) % 30) - 15)
      }
      v.needsUpdate = true
      this.snow.geometry.setDrawRange(0, storm ? 2400 : 570)
    }
    this.stones.forEach((m, i) => {
      m.visible = g.rocks > 0
      m.position.set(p.x + Math.sin(i) * 4, p.y + ((i * 4 + g.rocks * 9) % 14) - 2, -p.s - i)
      m.rotation.x = t + i
    })
    r.render(this.scene, cam)
    if (!third) {
      r.clearDepth()
      r.render(this.overlay, this.fpCam)
    }
    if (preview) {
      r.setClearColor(0x161753, 1)
      r.clear()
      this.dummy.root.rotation.y = Math.PI + Math.sin(t * 0.72) * 1.05
      this.dummy.dress(p.gear)
      this.dummy.animate('Idle', t, dt)
      r.clearDepth()
      r.setViewport(0.036 * w, 0.16 * h, 0.29 * w, 0.66 * h)
      this.pvCam.aspect = (0.29 * w) / (0.66 * h)
      this.pvCam.updateProjectionMatrix()
      r.render(this.preview, this.pvCam)
    }
  }
}
