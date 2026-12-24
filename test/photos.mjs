import { setup } from './session.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
const { p, click, goto, snap, finish } = await setup({ size: '1400x800' })
const samples = [
  ['wide', 1400, 800],
  ['mobile', 390, 844],
  ['tiny', 320, 568],
  ['square', 600, 600],
  ['land', 844, 390],
]
try {
  // Exercise the production menus with synthetic save records for each ending.
  await p.addInitScript(() => {
    const clears = Array(30).fill(7)
    if (innerWidth === 390) clears.fill(0, 18)
    localStorage.setItem('penguins-together.v1', JSON.stringify({ v: 1, clears, scarf: 2 }))
  })
  for (const [tag, width, height] of samples) {
    await p.setViewportSize({ width, height })
    await goto()
    await p.waitForTimeout(823)
    await snap('print-' + tag)
    let prev = await p.locator('canvas').first().boundingBox()
    await p.locator('[data-act=card]').waitFor({ state: 'visible' })
    let pending = p.waitForEvent('download', { timeout: 14000 })
    await click('card', 246)
    let file = await pending
    const name = '../visuals/print-' + tag + '-card.png'
    await file.saveAs(name)
    const png = await fs.readFile(name)
    assert.equal(png.readUInt32BE(16), 1000)
    assert.equal(png.readUInt32BE(20), 1200)
    let next = await p.locator('canvas').first().boundingBox()
    assert.deepEqual(prev, next)
    await click('home', 630)
    await snap('print-' + tag + '-village')
    console.log(tag, png.length)
  }
} finally {
  await finish()
}
