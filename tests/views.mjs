// Deterministic render checks on the Vite dev server. This page has no game loop.
import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 960, height: 540 } })
p.on('pageerror', console.log)
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text())
})
fs.mkdirSync('captures', { recursive: true })
await p.route('**/inspection', (r) =>
  r.fulfill({
    contentType: 'text/html',
    body: '<link rel="stylesheet" href="/src/style.css"><canvas id="game"></canvas><div id="hud"></div><canvas id="ice"></canvas>',
  }),
)
await p.goto((process.env.BASE || 'http://localhost:5173/') + 'inspection')
await p.evaluate(async () => {
  const { content, initPhysics, Game, fresh, View, clearHUD, hud } = await import('/tests/screen.ts')
  await content()
  await initPhysics()
  const view = new View()
  window.inspect = async (chapter, x, s, y, pitch, heat, yaw = 0, flare = 0) => {
    clearHUD()
    const g = new Game({ ...fresh(), chapter, x, s, y, pitch, heat, yaw, flare })
    g.p.bag.axe = 1
    g.p.quick = ['axe', 'o2', 'flare']
    g.p.bag.flare = 2
    if (!chapter) {
      g.p.clear = { arrival: true, kit: true }
      g.p.time = 6
    }
    await view.build(g)
    hud(g)
    view.render(g, 2, 0.1, false)
    await new Promise((r) => setTimeout(r, 600))
    await document.fonts.ready
    view.render(g, 2.3, 0.1, false)
    g.physics.dispose()
  }
})
for (let [name, ...args] of [
  ['service', 1, 0, 1, 0, 0, 100],
  ['valley', 5, 0, 8, 0, 0, 100],
  ['khumbu', 6, 0, 15, 0, -0.2, 95],
  ['shrine', 7, 0, 12, 0, 0, 100],
  ['cave', 0, 0, 39, 0, 0, 100],
  ['ridge', 2, 3, 44, -3, -0.18, 93],
  ['camp', 3, -20, 23, 0, -0.06, 72],
  ['storm', 8, 0, 31, 0, 0, 46, 0, 28],
  ['hotel', 4, 0, 2, 0, 0, 100],
  ['village', 9, 0, 26, -4, 0, 100, 1.1],
]) {
  await p.evaluate((args) => window.inspect(...args), args)
  await p.screenshot({ path: 'captures/' + name + '.jpg' })
  console.log(name)
}
await b.close()
