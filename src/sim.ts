import { items, levels, floor, height, Entity, Trigger } from './content'
import { Navigation } from './navigation'
import { Physics } from './physics'
type Dict<T> = Record<string, T>
export const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v))
export function distance(a: { x: number; s: number }, b: { x: number; s: number }) {
  return Math.hypot(a.x - b.x, a.s - b.s)
}
export type Keys = { x: number; z: number; run: boolean; low: boolean; jump: boolean; block: boolean }
export function fresh(hero = 'Female') {
  return {
    version: 2,
    hero,
    chapter: 0,
    x: 0,
    y: 0.02,
    s: 0,
    yaw: 0,
    pitch: 0,
    third: false,
    time: 0,
    hp: 100,
    heat: 100,
    stamina: 100,
    oxygen: 100,
    water: 100,
    food: 100,
    glare: 0,
    injured: false,
    tank: 0,
    light: false,
    battery: 100,
    flare: 0,
    warmer: 0,
    bag: { cash: 165, bar: 2, water: 1, coffee: 1, med: 1, shades: 1, o2: 1, radio: 1 } as Dict<number>,
    gear: { Eyewear: 'shades' } as Dict<string>,
    quick: ['bar', 'o2', 'coffee'],
    slot: 0,
    clear: {} as Dict<boolean>,
    open: {} as Dict<boolean>,
    events: {} as Dict<{ i: number; delay: number; done: boolean }>,
    actors: {} as Dict<{
      x: number
      s: number
      y: number
      hp: number
      mode: string
      waypoint: number
      trail: { x: number; y: number; s: number }[]
      replan: number
      clock: number
      yaw: number
    }>,
    drops: [] as Entity[],
    weather: 'Clear',
    side: '',
    sideDone: false,
    elapsed: 0,
    entry: 0,
    jobs: {} as Dict<'active' | 'complete'>,
    deliveries: 0,
    discovered: [] as string[],
    windClock: 0,
    rescueTime: -1,
    death: '',
    ride: null as null | { id: string; t: number; x: number; s: number; y: number },
    crateS: 40,
    grip: false,
    checkpoint: '',
  }
}
export type State = ReturnType<typeof fresh>
export class Game {
  p: State
  physics: Physics
  nav: Navigation
  jumpGrace = 0
  queued = 0
  wasJump = false
  landing = 0
  tired = false
  vx = 0
  vs = 0
  vy = 0
  ground = false
  shake = 0
  rocks = 0
  pose = 'Idle'
  swing = 0
  useTime = 0
  used = ''
  slide = 0
  low = false
  blocking = false
  dialog?: { o: Entity; index: number; lines: string[]; finish: () => void }
  shop?: Entity
  end = false
  notice = ''
  ttl = 0
  sound = (key: string) => {}
  checkpoint = () => {}
  constructor(p: State) {
    this.p = p
    this.physics = new Physics(this.l)
    this.nav = new Navigation(this.l)
    if (!p.entry) {
      p.weather = this.l.weather
      p.entry = 1
    }
    for (const o of this.l.objects)
      if (o.role)
        p.actors[o.id] ??= {
          x: o.x,
          y: o.y,
          s: o.s,
          yaw: Math.PI,
          hp: 100,
          mode: o.role === 'Injured' ? 'Crouch' : 'Idle',
          clock: 0,
          waypoint: 0,
          trail: [],
          replan: 0,
        }
  }
  get l() {
    return levels[this.p.chapter]
  }
  get objects() {
    return this.l.objects
      .map((o) => (o.kind === 'crate' ? { ...o, s: this.p.crateS } : o))
      .concat(this.p.drops)
  }
  get objective() {
    return this.l.goals.find(([id]) => !this.p.clear[id]) || this.l.goals.at(-1)!
  }
  get target() {
    const id = this.objective[0]
    return (
      this.objects.find((o) => o.id === id) || { x: 0, s: id === 'cross' ? 72 : id === 'duck' ? 60 : 6 }
    )
  }
  get job() {
    const p = this.p
    const from = this.l.objects.find((o) => o.job && p.jobs[o.id] === 'active')
    if (!from) return
    const obj = p.clear[from.job!.find] ? from : this.l.objects.find((o) => o.id === from.job!.find)!
    return { summary: p.clear[from.job!.find] ? 'Return to ' + from.name : from.job!.title, obj }
  }
  get area() {
    return floor(this.l, this.p.x, this.p.s)
  }
  get shelter() {
    return (
      ['mall', 'lift', 'plant', 'cave', 'hut'].includes(this.area?.type || '') ||
      this.l.objects.some(
        (o) =>
          (o.kind === 'tent' && Math.abs(this.p.x - o.x) < 2 && Math.abs(this.p.s - o.s) < 2.5) ||
          (o.kind === 'roof' && Math.abs(this.p.x - o.x) < 3.45 && Math.abs(this.p.s - o.s) < 4),
      )
    )
  }
  get altitude() {
    return Math.round(
      this.l.alt + this.p.y - (this.p.chapter === 0 ? Math.max(0, 3 - this.p.time) * 10 : 0),
    )
  }
  get held() {
    return this.p.bag.nitro
      ? 'nitro'
      : this.p.flare > 0
        ? 'flare'
        : this.useTime > 0
          ? this.used
          : this.p.ride
            ? 'axe'
            : this.p.quick[this.p.slot]
  }
  get busy() {
    return !!(this.dialog || this.shop || this.p.death || this.end)
  }
  say(t: string, time = 3) {
    this.notice = t
    this.ttl = time
  }
  mod(k: string) {
    return Object.values(this.p.gear).reduce((m, id) => m + (items[id]?.[5]?.[k] || 0), 0)
  }
  get space() {
    return (
      36 +
      this.mod('capacity') -
      Object.entries(this.p.bag).reduce((a, [id, n]) => (id === 'cash' ? a : a + n), 0)
    )
  }
  give(data: Dict<number>) {
    const p = this.p
    for (let [id, n] of Object.entries(data)) {
      p.bag[id] = (p.bag[id] || 0) + n
      if (n < 0 && !p.bag[id]) {
        if (p.gear[items[id][4]!] === id) delete p.gear[items[id][4]!]
      }
      if (id === 'axe' && n > 0 && !p.quick.includes(id)) p.quick[0] = id
      if (id === 'flare' && n > 0 && !p.quick.includes(id)) p.quick[2] = id
    }
    this.say(
      Object.entries(data)
        .map(([k, n]) => (n > 0 ? '+' : '') + n + ' ' + items[k][0])
        .join('   •   '),
    )
    this.sound('item')
  }
  trade(id: string, sell: boolean) {
    const p = this.p,
      cost = items[id][1]
    if (!cost || id === 'cash' || !this.shop) return
    if (sell) {
      if (!p.bag[id]) return
      this.give({ [id]: -1, cash: Math.floor(cost * 0.6) })
    } else if (!this.shop.stock!.includes(id)) return
    else if (cost > p.bag.cash) this.say('Not enough Future Money')
    else if (this.space <= 0) this.say('Backpack full')
    else this.give({ [id]: 1, cash: -cost })
  }
  drop(id: string) {
    const p = this.p
    if (!p.bag[id] || ['nitro', 'cash'].includes(id)) return
    this.give({ [id]: -1 })
    p.drops.push({
      id: 'drop' + p.drops.length,
      x: p.x,
      y: p.y,
      s: p.s,
      kind: 'loot',
      name: items[id][0],
      loot: { [id]: 1 },
    })
  }
  use(id: string) {
    const p = this.p
    if (!p.bag[id]) return this.say('Empty slot • Assign an item in Inventory')
    const [name, , desc, , slot] = items[id]
    if (slot) {
      if (p.gear[slot] === id) delete p.gear[slot]
      else p.gear[slot] = id
      this.sound('item')
      return
    }
    this.used = id
    this.useTime = 0.87
    switch (id) {
      case 'bar':
        p.stamina += 60
        p.food += 40
        break
      case 'water':
        p.water += 60
        break
      case 'coffee':
        p.stamina += 45
        p.heat += 25
        p.water += 15
        break
      case 'med':
        p.hp += 60
        p.injured = false
        break
      case 'o2':
        p.tank += 45
        p.oxygen = p.stamina = 100
        break
      case 'heat':
        p.warmer += 60
        p.heat += 25
        break
      case 'flare':
        p.flare = 35
        break
      case 'cell':
        p.battery = 100
        break
      case 'torch':
        p.light = !p.light
        return this.say(p.light ? 'Lamp on' : 'Lamp off')
      case 'radio':
        return this.say('Rescue Six   /   ' + this.objective.slice(1).join(' • '))
      case 'axe':
        return this.attack()
      default:
        return this.say(desc)
    }
    for (let k of ['hp', 'heat', 'water', 'stamina', 'food'] as const) p[k] = clamp(p[k])
    p.bag[id]--
    this.say(name + '   •   ' + desc)
    this.sound('item')
  }
  complete(id: string) {
    if (this.p.clear[id]) return
    const important = this.objective[0] === id
    this.p.clear[id] = true
    if (important) {
      this.sound('bell')
      if (
        ['teacher', 'wall', 'power', 'brother', 'load', 'drop', 'baba', 'relay', 'pilot'].includes(id)
      ) {
        this.p.checkpoint = id
        this.checkpoint()
      }
    }
  }
  get nearby() {
    const p = this.p
    return this.objects
      .filter(
        (o) =>
          !['tent', 'enemy', 'hurdle', 'door', 'roof', 'fallen', 'plate'].includes(o.kind) &&
          (!p.clear[o.id] || o.role || o.kind === 'climb') &&
          Math.abs(p.y - (p.actors[o.id] || o).y) < 2.5 &&
          distance(p, p.actors[o.id] || o) < (o.kind === 'climb' ? 2.45 : 2.9),
      )
      .sort(
        (a, b) =>
          Number(b.id === this.objective[0]) - Number(a.id === this.objective[0]) ||
          distance(p, p.actors[a.id] || a) - distance(p, p.actors[b.id] || b),
      )[0]
  }
  interact() {
    const p = this.p
    if (this.dialog) {
      if (++this.dialog.index >= this.dialog.lines.length) {
        const cb = this.dialog.finish
        this.dialog = undefined
        cb()
      }
      return
    }
    if (p.ride || this.busy) return
    if (p.grip) {
      p.grip = false
      this.say('Released')
      return
    }
    const o = this.nearby
    if (!o) return this.say('Move closer to interact', 1)
    const id = o.id,
      done = p.clear[id]
    const goalIndex = this.l.goals.findIndex((g) => g[0] === id)
    if (!done && goalIndex >= 0 && id !== this.objective[0])
      return this.say(this.objective[1] + ' first')
    const missing = o.need?.filter((k) => !p.bag[k] && !(k === 'flare' && p.flare > 0))
    if (!done && id === 'brother' && !p.bag.o2 && !p.clear.aid)
      return this.say('Find an oxygen tank in the west yellow tent')
    if (!done && missing?.length)
      return this.say('Requires ' + missing.map((k) => items[k][0]).join(' + '))
    if (!done && id === 'steep' && !p.gear.Accessories) return this.say('Equip crampons in Gear')
    if (o.job && p.jobs[id] === 'active') {
      const finished = p.clear[o.job.find]
      this.dialog = {
        o,
        index: 0,
        lines: finished
          ? [
              'You made it back. Let me see what you found.',
              'That’s it. Here, take this before you head down.',
            ]
          : [o.lines!.at(-1)!],
        finish: () => {
          if (finished) {
            p.jobs[id] = 'complete'
            p.deliveries++
            this.give(o.job!.reward)
          }
        },
      }
      return
    }
    if (done && o.id === 'pilot' && !p.bag.flare && !p.flare && !p.clear.signal) {
      this.dialog = {
        o,
        index: 0,
        lines: ['One more flare. Save it for the beacon across the river.'],
        finish: () => this.give({ flare: 1 }),
      }
      return
    }
    if (o.lines) {
      this.dialog = {
        o,
        index: 0,
        lines:
          done && o.kind !== 'shop'
            ? [id === 'teacher' ? 'Watch where I put my hands. Then follow.' : 'Safe travels, friend.']
            : o.lines,
        finish: () => {
          if (o.kind === 'shop') this.shop = o
          if (done) return
          if (o.job) p.jobs[id] = 'active'
          if (o.side) p.side = o.side
          if (o.act === 'rescue') {
            p.bag.o2--
            p.sideDone = !!p.side
            p.side = ''
            if (p.sideDone) this.give({ cash: 100 })
            p.actors[id].mode = 'Idle'
          }
          if (o.give) this.give(o.give)
          this.complete(id)
        },
      }
      return
    }
    if (o.kind === 'brittle') {
      if (!p.bag.axe) return this.say('An ice axe is required')
      this.attack()
      this.sound('crack')
      this.shake = 0.29
      p.open[id] = true
    }
    if (o.kind === 'crate' && p.clear.plate) return this.say('Freight locked to the switch')
    if (o.kind === 'crate') {
      p.grip = !p.grip
      this.say(p.grip ? 'W / S   Push or pull   •   E to release' : 'Released')
      return
    }
    if (o.kind === 'exit') {
      if (p.chapter === 9 && p.time - p.rescueTime < 4.5)
        return this.say('Wait for Rescue Six to touch down')
      this.end = true
      return
    }
    if (o.kind === 'climb') {
      p.ride = { id, t: 0, x: p.x, s: p.s, y: p.y }
      p.yaw = 0
      p.pitch = 0
      return
    }
    if (o.kind === 'loot' || o.kind === 'switch' || o.kind === 'cargo') {
      this.useTime = 0.45
      this.used = ''
    }
    if (o.kind === 'loot') {
      this.give(o.loot!)
      if (id === 'kit') p.slot = 0
      if (['orbit', 'meter', 'pass', 'hut1', 'hut-1', 'research', 'rescuehut', 'outpost'].includes(id)) {
        p.discovered.push(id)
        this.say('Cache found  •  ' + this.notice, 5)
      }
    }
    if (o.kind === 'cargo') this.give({ nitro: 1 })
    if (id === 'blast') p.bag.nitro = 0
    if (id === 'signal' && p.chapter === 9) {
      if (p.flare <= 0) this.use('flare')
      p.rescueTime = p.time
    }
    if (o.kind === 'ice') {
      p.open[id] = true
      this.used = id === 'blast' ? 'nitro' : 'laser'
      this.useTime = 0.9
    }
    this.complete(id)
  }
  attack() {
    if (this.swing > 0 || this.busy || this.p.bag.nitro) return
    this.swing = 0.48
    if (this.p.bag.axe) {
      this.useTime = 0.46
      this.used = 'axe'
    }
    const nearby = this.nearby
    if (nearby?.kind === 'brittle' && this.p.bag.axe) {
      this.p.open[nearby.id] = true
      this.complete(nearby.id)
      this.shake = 0.29
      this.sound('crack')
    }
    this.sound('hit')
    const p = this.p
    for (const o of this.l.objects)
      if (o.kind === 'enemy' && !p.clear[o.id]) {
        const a = p.actors[o.id]
        if (
          distance(p, a) < 2.48 &&
          (a.x - p.x) * Math.sin(p.yaw) + (a.s - p.s) * Math.cos(p.yaw) > -0.25
        ) {
          a.hp -= a.mode === 'Block' ? 5 : p.bag.axe ? 39 : 21
          a.mode = 'Hit'
          a.clock = 0.36
          this.shake = 0.18
          if (a.hp <= 0) {
            this.complete(o.id)
            this.give({ cash: 50 })
          }
        }
      }
  }
  script(e: Trigger, dt: number) {
    const p = this.p,
      inside =
        p.s >= e.at && p.s <= (e.max ?? Infinity) && Math.abs(p.x - (e.x || 0)) <= (e.r ?? Infinity)
    let run = p.events[e.id]
    if (!run) {
      if (!inside || (e.after && !p.clear[e.after])) return
      run = p.events[e.id] = { i: 0, delay: 0, done: false }
    }
    if (run.done) {
      if (!inside && e.once === false) delete p.events[e.id]
      return
    }
    run.delay -= dt
    if (run.delay > 0) return
    while (run.i < e.actions.length) {
      const [type, v] = e.actions[run.i++]
      switch (type) {
        case 'wait':
          run.delay = v
          return
        case 'sound':
          this.sound(v)
          break
        case 'say':
          this.say(v, 4)
          break
        case 'shake':
          this.shake = v
          break
        case 'weather':
          p.weather = v
          break
        case 'rocks':
          this.rocks = v
          break
        case 'open':
        case 'collapse':
          p.open[v] = true
          break
        case 'close':
          p.open[v] = false
          break
        case 'complete':
          this.complete(v)
          break
        case 'give':
          this.give(v)
          break
        case 'checkpoint':
          p.checkpoint = e.id
          this.checkpoint()
          break
        case 'fail':
          p.death = v
          break
        case 'actor':
          p.actors[v].mode = e.actions[run.i - 1][2]
          break
        case 'camera':
          p.yaw = v
          break
      }
    }
    run.done = true
  }
  survival(dt: number, cost: number) {
    const p = this.p,
      inside = this.shelter,
      h = clamp((this.altitude - 3800) / 5000, 0, 1)
    const storm = p.weather === 'Blizzard' ? 2.45 : p.weather === 'Clear' ? 0 : 0.85
    p.heat = clamp(
      p.heat +
        dt *
          (inside
            ? 9
            : (p.flare > 0 ? 1.9 : 0) -
              (1.07 + h * 0.55 + storm * (1 - Math.min(1, this.mod('wind')))) *
                Math.max(0.14, 1 - this.mod('heat')) *
                (p.warmer > 0 ? 0.21 : 1)),
    )
    p.glare = clamp(p.glare + dt * (inside || storm ? -4 : 1.2 * (1 - this.mod('glare'))))
    p.food = clamp(p.food - dt * (0.086 + cost * 0.013))
    p.water = clamp(p.water - dt * (0.135 + cost * 0.016))
    p.oxygen = p.tank > 0 ? 100 : clamp(p.oxygen + dt * (inside ? 5 : 1 - h * 1.25 - cost * 0.075))
    p.stamina =
      p.tank > 0
        ? 100
        : clamp(
            p.stamina +
              dt * (cost ? -cost * (1 + h * 0.32) : p.food * p.water > 0 ? (inside ? 15 : 7) : 2),
          )
    p.hp = clamp(
      p.hp -
        dt *
          ((p.heat < 12 ? 2 : 0) +
            (p.oxygen < 10 ? 4 : 0) +
            (p.injured ? 0.43 : 0) +
            (p.water * p.food === 0 ? 0.6 : 0)),
    )
    if (p.light) {
      p.battery = clamp(p.battery - dt * 1.1)
      if (!p.battery) p.light = false
    }
    for (let k of ['tank', 'flare', 'warmer'] as const) p[k] = Math.max(0, p[k] - dt)
    if (!p.heat) p.death = 'Frozen solid'
    else if (!p.hp) p.death = 'Lost on the mountain'
  }
  navigate(o: Entity, dt: number, x: number, s: number, speed: number) {
    const p = this.p,
      a = p.actors[o.id]
    a.replan -= dt
    if (a.replan <= 0) {
      a.trail = this.nav.path(a, { x, s }, p.open)
      a.replan = 1.1
    }
    const next = a.trail[0]
    if (!next) {
      a.mode = 'Idle'
      return
    }
    const dx = next.x - a.x,
      ds = next.s - a.s,
      dy = next.y - a.y,
      d = Math.hypot(dx, dy, ds)
    if (d < 0.055) {
      a.trail.shift()
      return
    }
    a.yaw = Math.atan2(dx, ds)
    const climbing = Math.abs(dy) > 0.51
    const stride = Math.min(1, (dt * (climbing ? 1.9 : speed)) / d)
    a.x += stride * dx
    a.s += stride * ds
    a.y += stride * dy
    a.mode = climbing ? 'Climb' : speed > 3 ? 'Sprint' : 'Walk'
  }
  actors(dt: number) {
    const p = this.p
    for (const o of this.l.objects)
      if (o.role) {
        if (o.kind === 'fallen') continue
        let a = p.actors[o.id],
          d = distance(p, a)
        a.clock -= dt
        const face = () => (a.yaw = Math.atan2(p.x - a.x, p.s - a.s))
        if (o.kind === 'enemy') {
          if (a.hp <= 0 || d > 12) continue
          face()
          if (a.clock > 0) continue
          if (a.mode === 'Attack') {
            if (d < 2.25) {
              p.hp -= this.blocking ? 2 : 19
              this.shake = 0.25
              this.sound('hit')
            }
            a.mode = 'Block'
            a.clock = 0.77
          } else if (d > 1.65) {
            this.navigate(o, dt, p.x, p.s, 3.45)
            if (d < 2.2) face()
          } else {
            a.mode = 'Attack'
            a.clock = 0.68
          }
          continue
        }
        if (o.route && d > 2.9) {
          const panic = o.panic && p.s >= o.panic
          const path = panic ? [[o.x, 24]] : o.route
          const [x, s] = path[a.waypoint % path.length]
          if (Math.hypot(a.x - x, a.s - s) < 0.7) {
            a.mode = 'Idle'
            if (!panic && a.clock < 0) {
              a.waypoint++
              a.replan = 0
              a.clock = 2.6
            }
          } else this.navigate(o, dt, x, s, panic ? 4.5 : 1.35)
          continue
        }
        if (o.id === 'engineer' && p.clear.engineer && d > 2) {
          this.navigate(o, dt, -3, 42, 2.8)
          continue
        }
        if (o.id === 'teacher' && p.clear.teacher) {
          const stage = this.objective[0]
          const [s, y] = (
            {
              jump: [50, 0],
              ledge: [56, 1.45],
              duck: [61.8, 1.45],
              cross: [73, 1.45],
              wall: [82, 5],
              exit: [88, 5],
            } as Record<string, number[]>
          )[stage] || [42, 0]
          a.yaw = 0
          if (a.s < s) {
            const climbing = (a.s > 52 && a.s < 54) || (a.s > 78 && a.s < 80)
            a.s = Math.min(s, a.s + dt * (climbing ? 1.25 : 4.1))
            a.y =
              a.s < 52
                ? Math.max(0, 1 - Math.abs(48 - a.s))
                : clamp((a.s - 52) / 2, 0, 1) * 1.45 + clamp((a.s - 78) / 2, 0, 1) * 3.55
            a.mode =
              a.s > 57.6 && a.s < 60.4
                ? 'Crouch'
                : climbing
                  ? 'Climb'
                  : a.y > 0 && a.s < 52
                    ? 'Jump'
                    : a.s > 62 && a.s < 71
                      ? 'Balance'
                      : 'Walk'
          } else {
            a.x = Math.min(1.5, a.x + dt * 2)
            a.y = y
            a.mode = 'Idle'
            face()
          }
          if (a.s < s) a.x = Math.max(0, a.x - dt * 3)
        } else if (o.act === 'follow' && p.clear[o.id] && d > 2.4) {
          this.navigate(o, dt, p.x, p.s, 2.8)
        } else if (d < 6) {
          face()
          if (o.role !== 'Injured' || p.clear[o.id]) a.mode = 'Idle'
        }
      }
  }
  step(k: Keys, dt: number) {
    if (this.busy) return
    const p = this.p
    p.time += dt
    p.elapsed += dt
    this.shake = Math.max(0, this.shake - dt)
    this.rocks -= dt
    this.landing = Math.max(0, this.landing - dt * 3.8)
    if (!this.shelter) {
      p.windClock += dt
      if (p.windClock > 55 && p.weather !== 'Night') {
        p.windClock = 0
        p.weather =
          p.weather === 'Clear' ? 'Light snow' : p.weather === 'Light snow' ? 'Blizzard' : 'Clear'
        this.say('Weather update  •  ' + p.weather)
      }
    }
    if (p.stamina <= 2) this.tired = true
    if (p.stamina > 23) this.tired = false
    this.ttl -= dt
    this.swing -= dt
    this.useTime -= dt
    this.slide -= dt
    for (const e of this.l.events) this.script(e, dt)
    this.blocking = k.block
    this.actors(dt)
    if (p.ride) {
      let r = p.ride,
        o = this.l.objects.find((o) => o.id === r.id)!,
        [x, s, y] = o.to!
      r.t = clamp(r.t + (k.z * dt * 2.5) / Math.max(1.65, Math.abs(y - r.y)), 0, 1)
      p.y = r.y + (y - r.y) * r.t + Math.sin(r.t * Math.PI) * 0.19
      p.s = r.s + (s - r.s) * r.t
      p.x = r.x + (x - r.x) * r.t
      this.pose = r.id === 'ledge' ? 'Mantle' : 'Climb'
      if (r.t === 1 || (r.t === 0 && k.z < 0)) {
        p.ride = null
        this.vy = this.vs = this.vx = 0
        if (r.t === 1) {
          p.y += 0.022
          this.complete(o.id)
        }
      }
      this.survival(dt, k.z ? 8 * (1 - this.mod('climb')) : 0)
      return
    }
    const t = this.area?.type,
      move = Math.min(1, Math.hypot(k.x, k.z)),
      run = k.run && move && !this.tired && !p.bag.nitro
    if (k.low && run && !this.low) this.slide = 0.58
    this.low = k.low || this.slide > 0 || (p.chapter === 0 && Math.abs(p.s - 59) < 0.68 && this.low)
    const speed =
      (this.slide > 0 ? 7 : this.low ? 2 : run ? 6.5 : p.bag.nitro ? 2.9 : 4.15) *
      (t === 'deep' ? 0.64 : 1) *
      (this.tired ? 0.68 : 1) *
      (1 + this.mod('speed')) *
      (this.space < 0 ? 0.81 : 1)
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      lerp = Math.min(1, dt * (t === 'ice' ? 3 + this.mod('grip') * 11 : 18))
    const norm = Math.max(1, Math.hypot(k.x, k.z))
    this.vx += (((k.x * c + k.z * s) * speed) / norm - this.vx) * lerp
    this.vs += (((k.z * c - k.x * s) * speed) / norm - this.vs) * lerp
    if (!this.shelter && p.weather !== 'Clear')
      this.vx += dt * (p.weather === 'Blizzard' ? 6 : 1.1) * Math.sin(p.time * 1.6)
    if (k.jump && !this.wasJump) this.queued = 0.15
    this.wasJump = k.jump
    if (this.ground) this.jumpGrace = 0.12
    this.jumpGrace -= dt
    this.queued -= dt
    if (this.queued > 0 && this.jumpGrace > 0 && p.stamina >= 8) {
      this.queued = this.jumpGrace = 0
      this.vy = 5.65
      this.ground = false
      p.stamina -= 8
      if (p.bag.nitro) p.death = 'Canister ruptured'
    }
    this.vy -= dt * 18
    const crate = this.physics.obstacles.get('crate')
    if (crate) {
      if (p.grip) {
        if (Math.abs(p.x + 2) > 1.5 || Math.abs(p.s - p.crateS) > 2.9) p.grip = false
        else p.crateS = clamp(p.crateS + this.vs * dt, 37, 49)
      }
      if (Math.abs(p.crateS - 46) < 0.77 && !p.clear.plate) {
        p.crateS = 46
        p.grip = false
        this.complete('plate')
        this.say('Cargo lock engaged  •  West breaker armed')
      }
      crate.setTranslation({ x: -2, y: 3.52, z: p.crateS })
    }
    const next = this.physics.move(
      p.x,
      p.y,
      p.s,
      this.vx * dt,
      this.vy * dt,
      this.vs * dt,
      this.low,
      p.open,
    )
    this.ground = next.ground
    Object.assign(p, next)
    if (this.ground) {
      if (this.vy < -4) {
        this.landing = Math.min(1, -this.vy * 0.1)
        this.sound('step')
      }
      if (this.vy < -11) {
        p.hp -= (-this.vy - 10) * 8
        p.injured = true
        this.shake = 0.36
        if (p.bag.nitro) p.death = 'Canister ruptured'
      }
      this.vy = 0
    }
    if (p.y < Math.min(...this.l.areas.map((a) => Math.min(a.y, a.end))) - 5)
      p.death = 'Lost in a crevasse'
    if (p.chapter === 0 && p.clear.teacher && p.s > 48.35 && !p.clear.jump) this.complete('jump')
    if (this.rocks > 0 && p.chapter === 3 && p.s < 70 && Math.abs(p.x + 3) < 1) p.hp -= dt * 13
    this.pose = p.grip
      ? 'Carry'
      : this.swing > 0
        ? 'Attack'
        : k.block
          ? 'Block'
          : this.useTime > 0
            ? 'Use'
            : p.bag.nitro
              ? 'Carry'
              : p.flare > 0
                ? 'Flare'
                : !this.ground
                  ? this.vy > 0
                    ? 'Jump'
                    : 'Fall'
                  : this.slide > 0
                    ? 'Slide'
                    : this.low
                      ? 'Crouch'
                      : this.tired
                        ? 'Exhausted'
                        : !move
                          ? 'Idle'
                          : t === 'beam' || t === 'bridge'
                            ? 'Balance'
                            : run
                              ? 'Sprint'
                              : 'Walk'
    this.survival(dt, run ? 11 : 0)
  }
}
