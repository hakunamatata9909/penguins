import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
const args = process.argv.slice(2)
const [width, height] = args[2]?.split('x').map(Number) ?? [620, 962]
const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +args[4] || 1 })
p.on('console', (m) => {
  if (m.type() !== 'warning' || !m.text().includes('stall')) console.log(m.type(), m.text().slice(0, 1800))
})
p.on('pageerror', (e) => console.error(e))
await p.goto(
  pathToFileURL(path.resolve('dist/' + (process.env.FINAL ? 'index' : 'dev') + '.html')).href +
    '?' +
    (args[1] || ''),
)
try {
  await p.locator('#load').waitFor({ state: 'hidden', timeout: 7000 })
  await p.waitForTimeout(Number(args[3] || 850))
  console.log(await p.evaluate(() => [window.w?.renderer.info.render, window.w?.renderer.info.memory]))
  await p.screenshot({ path: '../visuals/' + (args[0] || 'shot') + '.png', timeout: 7000 })
} finally {
  await browser.close()
}
