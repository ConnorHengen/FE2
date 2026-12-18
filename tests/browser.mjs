import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1120, height: 630 } })
const errors = []
p.on('pageerror', (e) => {
  console.log(e)
  errors.push(e)
})
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 800))
})
fs.mkdirSync('captures', { recursive: true })
const snap = async (id) => {
  await p.waitForTimeout(460)
  await p.screenshot({ path: 'captures/' + id + '.jpg' })
  console.log(id)
}
await p.goto(process.env.BASE || 'http://localhost:5173/')
await snap('title')
await p.getByText('New Game').click()
await snap('choose')
await p.getByText('Female', { exact: true }).click()
await p.waitForSelector('#face')
await snap('start')
await p.keyboard.press('g')
await snap('gear')
await p.keyboard.press('Escape')
await p.keyboard.press('i')
await snap('bag')
await p.keyboard.press('Escape')
await p.keyboard.down('w')
await p.waitForFunction(
  () => document.querySelector('#mission').innerText.includes('locker'),
  undefined,
  { timeout: 60000 },
)
await p.keyboard.up('w')
await p.waitForSelector('#mission')
await snap('mall')
await p.keyboard.press('v')
await snap('third')
await p.keyboard.press('p')
await p.getByText('Save Game').click()
await p.locator('button').first().click()
await p.getByText('Load Game').click()
await p.locator('button').nth(1).click()
await p.waitForSelector('#face')
await snap('loaded')
assert.equal(errors.length, 0)
await b.close()
