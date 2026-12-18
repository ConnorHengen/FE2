import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const page = await b.newPage({ viewport: { width: 800, height: 450 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.log(e)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  // Instrument only the dev-server response inside this browser. Drive ordinary
  // simulation ticks at accelerated speed, then use the real chapter menu.
  await page.route('**/src/main.ts*', async (r) => {
    const response = await r.fetch()
    const body =
      (await response.text()) +
      '\nimport { route as drive } from "/tests/run.ts"; window.traverse=()=>{drive(game);press("KeyE");return game.l.name}'
    await r.fulfill({ response, body })
  })
  await page.goto(process.env.BASE || 'http://localhost:5173/')
  await page.getByText('New Game').click()
  await page.getByText('Male', { exact: true }).click()
  for (let n = 0; n < 10; n++) {
    await page.waitForSelector('#mission', { timeout: 50000 })
    console.log(await page.evaluate(() => window.traverse()))
    if (n !== 9) {
      await page.locator('#menu button').first().click()
    }
  }
  await page.getByText('Evacuated', { exact: true }).waitFor()
  fs.mkdirSync('captures', { recursive: true })
  await page.screenshot({ path: 'captures/ending.jpg' })
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
