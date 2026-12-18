import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './setup'
import { opening, use, walk, route } from './run'
import { Game, fresh } from '../src/sim'
import fs from 'node:fs'
import { levels } from '../src/content'
before(setup)
const idle = { x: 0, z: 0, jump: false, block: false, run: false, low: false }
test('descent from lift to evacuation with Rapier, no teleports', () => {
  let g = opening()
  for (let i = 1; i < 10; i++) {
    const p = g.p
    g.physics.dispose()
    g = new Game({ ...fresh(), chapter: i, bag: p.bag, gear: p.gear })
    console.log(g.l.name)
    route(g)
    use(g, 'exit')
    assert(g.end)
  }
})
test('all skinned GLBs bind in T-pose', () => {
  for (const file of fs.readdirSync('public/models').filter((x) => /^(CH|FP)_/.test(x))) {
    const b = fs.readFileSync('public/models/' + file),
      g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)))
    assert(g.skins.length)
    assert(g.animations.length >= 18)
    for (const s of ['L', 'R'])
      for (const n of ['Arm', 'Elbow', 'Hand']) {
        const j = g.nodes.find((a: any) => a.name === n + s)
        assert.deepEqual(j.rotation || [0, 0, 0, 1], [0, 0, 0, 1])
        if (n !== 'Arm') assert.deepEqual(j.translation.slice(1), [0, 0])
        assert.equal(Math.sign(j.translation[0]), s === 'L' ? -1 : 1)
      }
  }
})
test('cold, equipment, oxygen and shelters', () => {
  const g = new Game({ ...fresh(), chapter: 3 })
  g.survival(10, 0)
  const cold = g.p.heat
  g.p.heat = 100
  g.give({ down: 1 })
  g.use('down')
  g.survival(10, 0)
  assert(g.p.heat > cold)
  g.p.s = 31
  g.p.x = 7
  g.survival(4, 0)
  assert.equal(g.p.heat, 100)
  g.use('o2')
  g.survival(10, 20)
  assert.equal(g.p.stamina, 100)
  g.p.s = 3
  g.survival(200, 0)
  assert(g.p.death)
})
test('shop buy/sell and save consistency', () => {
  const g = new Game(fresh())
  g.shop = levels[0].objects.find((o) => o.id === 'shop2')
  g.trade('down', false)
  g.use('down')
  g.trade('down', true)
  assert.equal(g.p.gear.Jacket, undefined)
  assert.equal(g.p.bag.cash, 119)
  g.shop = undefined
  for (let n = 0; n < 60; n++) g.step(idle, 1 / 60)
  const h = new Game(structuredClone(g.p))
  for (let n = 0; n < 125; n++) h.step(idle, 1 / 60)
  assert(h.p.open.lift)
})
test('west pass and the survey return reward survive reload', () => {
  let g = new Game({ ...fresh(), chapter: 2 })
  walk(g, 1, 30)
  use(g, 'surveyor')
  assert.equal(g.p.jobs.surveyor, 'active')
  walk(g, -1, 35)
  walk(g, -12, 35)
  walk(g, -14, 45)
  use(g, 'pass')
  assert(g.shelter)
  g = new Game(structuredClone(g.p))
  walk(g, -14, 36)
  walk(g, -8, 34)
  use(g, 'surveyor')
  assert.equal(g.p.bag.visor, 1)
  use(g, 'surveyor')
  assert.equal(g.p.bag.visor, 1)
})
test('observation deck is connected to Summit Plaza', () => {
  const g = new Game(fresh())
  walk(g, 0, 32)
  walk(g, -19, 32)
  use(g, 'orbit')
  assert.equal(g.p.bag.anorak, 1)
  walk(g, -20, 32)
  walk(g, 0, 32)
  use(g, 'kit')
})
test('Camp IV radio recovery and warm rooms', () => {
  const g = new Game({ ...fresh(), chapter: 3 })
  walk(g, 0, 25)
  walk(g, 14, 25)
  walk(g, 14, 39)
  use(g, 'nurse')
  walk(g, 0, 38)
  walk(g, -21, 38)
  walk(g, -21, 44)
  assert(g.shelter)
  use(g, 'hut-1')
  walk(g, -21, 44)
  walk(g, -21, 38)
  walk(g, 0, 38)
  use(g, 'nurse')
  assert.equal(g.p.bag.haul, 1)
})
test('service engineer follows a ladder link', () => {
  const g = new Game({ ...fresh(), chapter: 1 })
  use(g, 'engineer')
  walk(g, 0, 8)
  for (let i = 0; i < 1000; i++) g.step(idle, 1 / 60)
  assert.equal(g.p.actors.engineer.y, 3)
})
test('every chapter has all role, item, gear and level dependencies', () => {
  const root = 'public/models/'
  const db = JSON.parse(fs.readFileSync('public/data/items.json', 'utf8'))
  for (const l of levels) {
    for (const file of [l.model, ...l.objects.filter((o) => o.role).map((o) => 'CH_NPC_' + o.role)])
      assert(fs.existsSync(root + file + '.glb'), file)
    for (const o of l.objects) {
      for (const key of [
        ...(o.stock || []),
        ...(o.need || []),
        ...Object.keys(o.loot || {}),
        ...Object.keys(o.give || {}),
        ...Object.keys(o.job?.reward || {}),
      ])
        assert(db[key], key)
    }
  }
  for (const id of Object.keys(db)) {
    assert(fs.existsSync(root + (db[id][4] ? 'GEAR_' : 'ITEM_') + db[id][3] + '.glb'), id)
    assert(fs.existsSync('public/icons/' + id + '.png'), id)
  }
})
test('timed bridge collapse, death and saved trigger recovery', () => {
  const g = new Game({ ...fresh(), chapter: 6 })
  walk(g, 0, 23)
  assert(g.p.events.crack.delay > 0)
  const restored = new Game(structuredClone(g.p))
  for (let i = 0; i < 620; i++) restored.step(idle, 1 / 60)
  assert(restored.p.open.bridge)
  assert.match(restored.p.death, /crevasse/)
})
test('the secret high pass reconnects on the lower side', () => {
  const g = new Game({ ...fresh(), chapter: 2 })
  walk(g, 1, 31)
  walk(g, 0, 35)
  walk(g, -14, 35)
  walk(g, -14, 50)
  walk(g, -14, 68)
  walk(g, 1, 68)
  assert(g.ground)
})
test('equipment effects, stamina and food', () => {
  const g = new Game(fresh())
  g.p.stamina = 10
  g.use('bar')
  assert.equal(g.p.stamina, 70)
  g.give({ parka: 1, anorak: 1, mitts: 1 })
  g.use('parka')
  assert.equal(g.mod('heat'), 0.72)
  g.use('anorak')
  assert.equal(g.mod('heat'), 0.18)
  g.use('mitts')
  assert.equal(g.mod('heat'), 0.42)
})
