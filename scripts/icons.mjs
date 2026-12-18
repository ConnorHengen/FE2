import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await b.newPage()
p.on('pageerror', console.log)
await p.goto('http://localhost:5173/icons.html')
await p.waitForFunction(() => window.ready)
for (let [id, d] of Object.entries(await p.evaluate(() => window.icons)))
  fs.writeFileSync('public/icons/' + id + '.png', Buffer.from(d, 'base64'))
await b.close()
