import R from '@dimforge/rapier3d-compat'
import { Level } from './content'
export const initPhysics = () => R.init()
export class Physics {
  world = new R.World({ x: 0, y: -18, z: 0 })
  ctrl = this.world.createCharacterController(0.012)
  player: R.Collider
  obstacles = new Map<string, R.Collider>()
  constructor(l: Level) {
    const solid = (x: number, y: number, s: number, w: number, h: number, d: number) =>
      this.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, s))
    for (const a of l.areas) {
      const pitch = Math.atan2(a.end - a.y, a.b - a.a)
      const c = solid(
        a.x,
        (a.y + a.end) / 2 - 0.16 / Math.cos(pitch),
        (a.b + a.a) / 2,
        a.w,
        0.32,
        Math.hypot(a.b - a.a, a.end - a.y),
      )
      c.setRotation({ x: -Math.sin(pitch / 2), y: 0, z: 0, w: Math.cos(pitch / 2) })
      if (a.type === 'bridge') this.obstacles.set('bridge', c)
    }
    for (const b of l.blocks) solid(...(b as [number, number, number, number, number, number]))
    for (let o of l.objects) {
      const { x, y, s, kind: k } = o
      if (['door', 'ice', 'hurdle'].includes(k)) {
        const h = k === 'hurdle' ? 0.49 : 3.6
        this.obstacles.set(o.id, solid(x, y + h / 2, s, k === 'door' ? 2.84 : 9, h, 0.28))
      }
      if (k === 'climb' && o.to![2] > y) solid(x, (o.to![2] + y) / 2, s + 1, 8, o.to![2] - y, 0.1)
      if (k === 'brittle') this.obstacles.set(o.id, solid(x, y + 1, s, 3, 2, 0.56))
      if (k === 'crate') this.obstacles.set(o.id, solid(x, y + 0.52, s, 1, 1.04, 1))
    }
    this.player = this.world.createCollider(R.ColliderDesc.capsule(0.55, 0.27))
    this.ctrl.enableSnapToGround(0.16)
    this.ctrl.enableAutostep(0.18, 0.2, false)
  }
  move(
    x: number,
    y: number,
    s: number,
    dx: number,
    dy: number,
    ds: number,
    low: boolean,
    open: Record<string, boolean>,
  ) {
    for (const [id, c] of this.obstacles) c.setEnabled(!open[id])
    const r = low ? 0.26 : 0.55
    if (this.player.halfHeight() !== r) this.player.setHalfHeight(r)
    this.player.setTranslation({ x, y: y + r + 0.27, z: s })
    this.world.step()
    this.ctrl.computeColliderMovement(this.player, { x: dx, y: dy, z: ds })
    const m = this.ctrl.computedMovement()
    return { x: x + m.x, y: y + m.y, s: s + m.z, ground: this.ctrl.computedGrounded() }
  }
  dispose() {
    this.world.free()
  }
}
