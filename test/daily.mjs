import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { dailyCourse, solution } from '../src/levels.js'
import fs from 'node:fs/promises'

const { p, ctx, goto, click, snap, finish, stroke } = await setup({ mobile: true, size: '412x892' })
const label = process.env.LABEL || 'daily'
const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
const tick = () => p.locator('#time').textContent()
const delay = (ms) => p.waitForTimeout(ms)

try {
  await goto()
  await click('daily', 400)
  const key = await p.evaluate(() => new Date(Date.now() + 32400000).toISOString().slice(0, 10))
  await click('race', 1384)
  const L = dailyCourse(key, 0)
  console.log('daily seed', key, L.id + 1)
  assert.equal(await tick(), '02:30')
  let then = performance.now(),
    pause = 0
  for (let shot of solution(L)) {
    await stroke(shot)
    await delay((shot.t / 1.135 + 0.24) * 1000)
  }
  await delay(1470)
  let points = Number((await p.locator('#score').textContent()).replaceAll(',', ''))
  console.log('score', points, await tick())
  assert.ok(points > 0)
  await click('pause', 326)
  let a = await tick()
  let start = performance.now()
  await delay(3010)
  assert.equal(a, await tick())
  await click('resume', 100)
  pause += performance.now() - start + 240
  await snap(label + '-race')
  await click('skip', 590)
  let seconds = () => (performance.now() - then - pause) / 1000
  console.log('timed section', seconds().toFixed(2), await tick())
  await p.locator('.big-score').waitFor({ state: 'visible', timeout: 180000 })
  let elapsed = seconds()
  console.log('result in active seconds', elapsed.toFixed(3), 'best', JSON.stringify((await read()).daily))
  assert.ok(elapsed > 148.7 && elapsed < 154)
  assert.equal((await read()).daily[key], points)
  assert.equal((await read()).firstDaily[key], points)
  await delay(496)
  await snap(label + '-result')
  const pending = p.waitForEvent('download')
  await click('card', 124)
  const image = await pending
  const name = '../visuals/' + label + '-daily-card.png'
  await image.saveAs(name)
  const bytes = await fs.readFile(name)
  assert.equal(bytes.readUInt32BE(16), 1000)
  assert.equal(bytes.readUInt32BE(20), 1200)
  assert.match(image.suggestedFilename(), new RegExp(key + '-' + points + '\\.png$'))
  console.log('First record and printable card confirmed', bytes.length)
  await click('home', 400)
  await goto()
  assert.equal((await read()).firstDaily[key], points)
  assert.equal((await read()).daily[key], points)
  assert.equal(
    (await read()).clears.reduce((a, b) => a + b),
    0,
  )
} finally {
  await finish()
}
