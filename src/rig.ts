import * as T from 'three'
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { items, model } from './content'
const loader = new GLTFLoader(),
  cache = new Map<string, Promise<GLTF>>()
export function load(name: string) {
  if (!cache.has(name)) cache.set(name, loader.loadAsync('./models/' + name + '.glb'))
  return cache.get(name)!
}
const V = T.Vector3,
  Q = T.Quaternion
export class Rig {
  root = new T.Group()
  mesh: T.Object3D
  mixer: T.AnimationMixer
  actions: Record<string, T.AnimationAction> = {}
  joints: Record<string, T.Object3D> = {}
  last = ''
  wardrobe = ''
  held = ''
  item = new T.Group()
  addons = new T.Group()
  colors = new Map<T.MeshStandardMaterial, T.Color>()
  constructor(
    g: GLTF,
    public fp = false,
  ) {
    this.mesh = clone(g.scene)
    this.root.add(this.mesh)
    this.mixer = new T.AnimationMixer(this.mesh)
    for (const clip of g.animations) this.actions[clip.name] = this.mixer.clipAction(clip)
    this.mesh.traverse((n) => {
      if (n.name) this.joints[n.name] = n
      if (n instanceof T.Mesh) {
        n.frustumCulled = false
        n.material = n.material.clone()
        this.colors.set(n.material, n.material.color.clone())
      }
    })
    this.joints.HandR.add(this.item)
    this.root.add(this.addons)
  }
  dress(gear: Record<string, string>) {
    const key = JSON.stringify(gear)
    if (key === this.wardrobe) return
    this.wardrobe = key
    for (let [m, c] of this.colors) {
      const id =
        gear[
          (
            {
              Coat: 'Jacket',
              Pants: 'Trousers',
              Gloves: 'Gloves',
              Boots: 'Boots',
              Stripe: 'Base layer',
            } as Record<string, string>
          )[m.name.split('_')[0]]
        ]
      m.color.copy(c)
      if (id) m.color.set(items[id][6]!)
    }
    for (let child of [...this.addons.children]) child.removeFromParent()
    this.mesh.traverse((o) => {
      if (o.userData.kit) o.visible = false
    })
    if (this.fp) return
    for (let [slot, id] of Object.entries(gear)) {
      const joint = (
        {
          Headwear: 'Head',
          Face: 'Head',
          Eyewear: 'Head',
          Backpack: 'Pack',
          Accessories: 'Hips',
          'Base layer': 'Chest',
        } as Record<string, string>
      )[slot]
      if (!joint) continue
      load(model(id)).then((g) => {
        if (this.wardrobe !== key) return
        let b = this.joints[joint],
          a = b.children.find((n) => n.userData.kit === id)
        if (!a) {
          a = g.scene.clone()
          a.userData.kit = id
          b.add(a)
        }
        a.visible = true
        if (joint === 'Head')
          a.position.set(
            0,
            slot === 'Face' ? -0.012 : slot === 'Headwear' ? 0.14 : 0.065,
            slot === 'Eyewear' ? -0.173 : -0.041,
          )
        if (slot === 'Accessories') a.position.set(0, -0.87, -0.05)
      })
    }
  }
  equip(id: string) {
    if (this.held === id) return
    this.held = id
    this.item.clear()
    if (!id) return
    load(model(id)).then((g) => {
      if (this.held !== id) return
      const o = g.scene.clone()
      if (this.fp && id !== 'axe') o.scale.setScalar(0.7)
      o.position.set(0.076, 0.05, -0.055)
      o.rotation.z = id === 'axe' ? -0.28 : -0.12
      if (id === 'axe' && this.fp) o.scale.setScalar(0.83)
      this.item.add(o)
    })
  }
  // Two-link pole-vector IK in the shoulder parent's local space.
  solve(side: string, target: T.Vector3, pole: T.Vector3) {
    const upper = this.joints['Arm' + side],
      lower = this.joints['Elbow' + side],
      hand = this.joints['Hand' + side]
    const a = lower.position.length(),
      b = hand.position.length(),
      d = T.MathUtils.clamp(target.length(), 0.05, a + b - 0.0001)
    const n = target.normalize(),
      along = (a * a - b * b + d * d) / (2 * d)
    const mid = n
      .clone()
      .multiplyScalar(along)
      .addScaledVector(
        pole.addScaledVector(n, -pole.dot(n)).normalize(),
        Math.sqrt(Math.max(0, a * a - along * along)),
      )
    upper.quaternion.setFromUnitVectors(lower.position.clone().normalize(), mid.clone().normalize())
    lower.quaternion.setFromUnitVectors(
      hand.position.clone().normalize(),
      n.multiplyScalar(d).sub(mid).normalize().applyQuaternion(upper.quaternion.clone().invert()),
    )
    hand.quaternion
      .copy(lower.quaternion)
      .invert()
      .multiply(upper.quaternion.clone().invert())
      .multiply(new Q().setFromEuler(new T.Euler(0, side === 'R' ? 1.45 : -1.45, 0)))
    if (side === 'R')
      this.item.quaternion
        .copy(hand.quaternion)
        .invert()
        .multiply(lower.quaternion.clone().invert())
        .multiply(upper.quaternion.clone().invert())
  }
  animate(pose: string, t: number, dt: number, held = '', crouch = false) {
    if (!this.actions[pose]) pose = 'Idle'
    if (this.last !== pose) {
      this.actions[this.last]?.fadeOut(0.12)
      this.actions[pose].reset().fadeIn(0.12).play()
      this.last = pose
    }
    this.mixer.update(dt * (pose === 'Sprint' ? 1.6 : 1))
    this.equip(held)
    const v = Math.sin(t * (pose === 'Sprint' ? 13 : 8))
    this.mesh.position.y = this.fp
      ? -0.0
      : crouch || pose === 'Crouch'
        ? -0.27
        : pose === 'Slide'
          ? -0.45
          : 0
    if (this.fp) this.joints.Spine.rotation.set(0, 0, 0)
    for (let k of [-1, 1]) {
      const right = k > 0
      let x = k * 0.092,
        y = -0.53,
        z = -0.115
      if (this.fp) {
        x = k * 0.09
        y = -0.147 + 0.017 * Math.sin(t * 3)
        z = -0.46
        if (pose === 'Walk' || pose === 'Sprint') {
          y += 0.025 * v * k
          z += v * k * 0.035
        }
      }
      if (right && held) {
        y = this.fp ? -0.108 : -0.22
        z = -0.464
      }
      if (pose === 'Walk' || pose === 'Sprint') {
        if (!this.fp) {
          z += k * v * 0.26
          y += 0.12
        }
      }
      if (pose === 'Balance') {
        x = k * 0.54
        y = -0.08
        z = -0.155
      }
      if (pose === 'Exhausted') {
        y = -0.4
        z = -0.3
      }
      if (pose === 'Talk' && right) {
        z = -0.39
        y = -0.08 + v * 0.12
      }
      if (pose === 'Jump' || pose === 'Fall' || pose === 'Slide') {
        x = k * 0.16
        y = -0.03
        z = -0.39
      }
      if (pose === 'Climb' || pose === 'Mantle') {
        y = 0.18 + v * k * 0.28
        z = -0.445
        x = 0.02 * k
      }
      if (pose === 'Carry' || held === 'nitro') {
        x = -0.12 * k
        z = -0.5
        y = -0.15
      }
      if (pose === 'Attack' && right) {
        z = -0.54
        y = 0.13 + 0.21 * v
        x = -0.125
      }
      if (pose === 'Block') {
        y = 0.05
        x = -k * 0.18
        z = -0.37
      }
      if (pose === 'Use' && right) {
        y = 0.015
        x = -0.113
        z = -0.42
      }
      if (pose === 'Flare' && right) y = 0.012
      if (this.fp && pose === 'Balance') {
        x = k * 0.19
        y = -0.091
        z = -0.54
      }
      if (
        this.fp &&
        right &&
        held === 'axe' &&
        !['Attack', 'Climb', 'Mantle', 'Balance'].includes(pose)
      ) {
        x = 0.067
        y = -0.103
        z = -0.53
      }
      if (this.fp && right && held && held !== 'axe' && pose === 'Use') {
        x = -0.116
        y = 0.01
        z = -0.43
      }
      if (this.fp && pose === 'Exhausted') {
        y = -0.15 + 0.025 * v
        z = -0.46
      }
      this.solve(right ? 'R' : 'L', new V(x, y, z), new V(k * 0.45, -1, 0.36))
    }
    this.item.position.set(-0.074, 0.02, -0.054)
    if (pose === 'Attack') {
      const phase = Math.min(1, this.actions.Attack.time / 0.48)
      this.item.rotateX(-1.2 * Math.sin(phase * Math.PI))
    }
  }
}
