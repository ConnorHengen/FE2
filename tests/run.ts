import { fresh, Game } from '../src/sim'
export function walk(g: Game, x: number, s: number, jump = false, run = false) {
  const p = g.p
  for (let i = 0; i < 1500; i++) {
    const dx = x - p.x,
      ds = s - p.s,
      d = Math.hypot(dx, ds)
    if ((d < 0.27 && !p.ride) || g.busy) break
    g.step(
      {
        x: p.ride ? 0 : dx / d,
        z: p.ride ? 1 : ds / d,
        run,
        low: p.chapter === 0 && p.s > 56 && p.s < 61,
        block: false,
        jump: jump && p.s > 46.9 && p.s < 48,
      },
      1 / 60,
    )
  }
  if (Math.hypot(p.x - x, p.s - s) > 1.1 || p.death)
    throw Error(JSON.stringify({ to: [x, s], at: [p.x, p.y, p.s], reason: p.death, goal: g.objective }))
}
export function use(g: Game, id: string) {
  const o = g.l.objects.find((o) => o.id === id)!
  walk(g, o.x, o.s - (o.kind === 'climb' ? 0.55 : 1.18))
  if (g.nearby?.id !== id) throw Error('Target ' + id + ' got ' + g.nearby?.id)
  do {
    g.interact()
  } while (g.dialog)
  if (g.p.ride) walk(g, o.to![0], o.to![1])
  if (!g.p.clear[id] && id !== 'exit' && !g.shop) throw Error(id + ' ' + g.notice)
}
export function opening() {
  const g = new Game(fresh())
  route(g)
  use(g, 'exit')
  return g
}
const idle = { x: 0, z: 0, low: false, block: false, run: false, jump: false }
export function route(g: Game) {
  const i = g.p.chapter
  const act = (id: string) => use(g, id),
    go = (x: number, s: number) => walk(g, x, s)
  switch (i) {
    case 0:
      use(g, 'kit')
      use(g, 'teacher')
      walk(g, 0, 50, true)
      use(g, 'ledge')
      walk(g, 0, 72)
      use(g, 'wall')
      break
    case 1:
      act('cab')
      act('ladder')
      go(-2, 38.8)
      g.interact()
      go(-2, 44.5)
      if (!g.p.clear.plate) throw Error('Plate not armed')
      act('power')
      go(0, 51)
      break
    case 2:
      go(3, 39)
      go(3, 64)
      act('fault')
      break
    case 3:
      go(0, 23)
      go(-7, 26)
      act('aid')
      go(-7, 26)
      go(7, 26)
      act('brother')
      go(7, 36)
      go(-3, 51)
      break
    case 4:
      act('concierge')
      go(0, 35)
      for (let n = 0; n < 600 && !g.p.clear.guard; n++) {
        if (n % 31 === 0) g.attack()
        g.step(idle, 1 / 60)
      }
      if (!g.p.clear.guard) throw Error('Guard still fighting')
      break
    case 5:
      act('load')
      act('blast')
      break
    case 6:
      go(0, 42)
      act('rig')
      g.use('spikes')
      act('drop')
      act('steep')
      break
    case 7:
      act('baba')
      act('west')
      go(1, 24)
      act('east')
      go(2, 66)
      go(2, 83)
      break
    case 8:
      act('relay')
      go(1, 42)
      go(2, 50)
      act('signal')
      break
    case 9:
      act('pilot')
      go(0, 57)
      go(0, 78)
      act('signal')
      for (let t = 0; t < 300; t++) g.step(idle, 1 / 60)
      break
  }

  const exit = g.l.objects.find((o) => o.id === 'exit')!
  go(exit.x, exit.s - 1.18)
  if (g.objective[0] !== 'exit') throw Error(g.objective[1])
}
