export type Item = [string, number, string, string, string?, Record<string, number>?, string?]
export type Area = { x: number; a: number; b: number; w: number; y: number; end: number; type: string }
export type Entity = {
  id: string
  x: number
  s: number
  y: number
  kind: string
  name: string
  role?: string
  loot?: Record<string, number>
  lines?: string[]
  need?: string[]
  give?: Record<string, number>
  stock?: string[]
  to?: number[]
  act?: string
  side?: string
  job?: { title: string; find: string; reward: Record<string, number> }
  route?: number[][]
  panic?: number
}
export type Goal = [string, string, string]
export type Trigger = {
  id: string
  at: number
  max?: number
  x?: number
  r?: number
  after?: string
  once?: boolean
  actions: [string, ...any[]][]
}
export type Level = {
  name: string
  alt: number
  model: string
  weather: string
  areas: Area[]
  objects: Entity[]
  events: Trigger[]
  goals: Goal[]
  signs: any[][]
  blocks: number[][]
  lights: number[][]
}
export let items: Record<string, Item>, levels: Level[]
export async function content() {
  ;[items, levels] = await Promise.all(
    ['items', 'levels'].map(async (n) => (await fetch('./data/' + n + '.json')).json()),
  )
}
export function setContent(i: any, l: any) {
  items = i
  levels = l
}
export function height(a: Area, s: number) {
  return a.y + (a.end - a.y) * Math.max(0, Math.min(1, (s - a.a) / (a.b - a.a)))
}
export function floor(l: Level, x: number, s: number) {
  return l.areas.find((a) => Math.abs(a.x - x) <= a.w / 2 && s >= a.a && s <= a.b)
}
export function model(id: string) {
  const it = items[id]
  return (it[4] ? 'GEAR_' : 'ITEM_') + it[3]
}
