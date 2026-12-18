import { floor, height, Level } from './content'
type Node = { x: number; s: number; y: number }
type Edge = { next: Node; length: number; climb: boolean }
// A metre-spaced walk graph derived from authored collision surfaces. Ladders and
// climbing walls are directed links. No paths are inferred across crevasses.
export class Navigation {
  nodes = new Map<number, Node>()
  edges = new Map<Node, Edge[]>()
  constructor(public level: Level) {
    const key = (x: number, s: number) => s * 512 + x
    for (const a of level.areas)
      for (let s = Math.ceil(a.a); s <= a.b; s++)
        for (let x = Math.ceil(a.x - a.w / 2 + 0.32); x <= a.x + a.w / 2 - 0.32; x++) {
          const y = height(a, s)
          if (
            level.blocks.some(
              ([cx, cy, cs, w, h, d]) =>
                Math.abs(x - cx) < w / 2 + 0.26 &&
                Math.abs(s - cs) < d / 2 + 0.26 &&
                cy + h / 2 > y + 0.18 &&
                cy - h / 2 < y + 1.7,
            )
          )
            continue
          this.nodes.set(key(x, s), { x, y, s })
        }
    for (const a of this.nodes.values()) {
      const edges: Edge[] = []
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++) {
          const next = this.nodes.get(key(a.x + i, a.s + j))
          if (
            next &&
            a !== next &&
            Math.abs(a.y - next.y) < 0.58 &&
            floor(level, a.x + i / 2, a.s + j / 2)
          )
            edges.push({ next, length: Math.hypot(i, j), climb: false })
        }
      for (const o of level.objects)
        if (o.kind === 'climb' && o.x === a.x && o.s === a.s) {
          const next = this.nodes.get(key(o.to![0], o.to![1]))
          if (next) edges.push({ next, length: Math.abs(next.y - a.y) + 2, climb: true })
        }
      this.edges.set(a, edges)
    }
  }
  nearest(x: number, s: number) {
    let best: Node | undefined,
      d = Infinity
    for (const n of this.nodes.values()) {
      const r = (x - n.x) ** 2 + (s - n.s) ** 2
      if (r < d) {
        d = r
        best = n
        if (!d) break
      }
    }
    return best!
  }
  path(a: { x: number; s: number }, target: { x: number; s: number }, open: Record<string, boolean>) {
    const start = this.nearest(a.x, a.s),
      end = this.nearest(target.x, target.s)
    const queue = [start],
      dist = new Map([[start, 0]]),
      parent = new Map<Node, Node>()
    const score = (n: Node) => dist.get(n)! + Math.hypot(n.x - end.x, n.s - end.s)
    const doors = this.level.objects.filter((o) => ['door', 'ice'].includes(o.kind) && !open[o.id])
    while (queue.length) {
      queue.sort((u, v) => score(v) - score(u))
      const n = queue.pop()!
      if (n === end) {
        const result: Node[] = []
        for (let ptr = end; ptr !== start; ptr = parent.get(ptr)!) result.unshift(ptr)
        return result
      }
      for (const { next, length } of this.edges.get(n)!) {
        const cost = dist.get(n)! + length
        if (cost >= (dist.get(next) ?? Infinity)) continue
        if (
          doors.some(
            (o) =>
              Math.abs(o.s - next.s) < 0.6 && Math.abs(o.x - next.x) < (o.kind === 'ice' ? 4.5 : 1.5),
          )
        )
          continue
        parent.set(next, n)
        dist.set(next, cost)
        if (!queue.includes(next)) queue.push(next)
      }
    }
    return []
  }
}
