import { setup } from './session.mjs'
import assert from 'node:assert/strict'

import { pivot } from '../src/input.js'
import { camera } from './projection.mjs'
import { levels } from '../src/levels.js'
const label = process.env.LABEL || 'gesture'
const { p, goto, click, snap, finish, startDrag, move, endDrag } = await setup({
  size: '390x844',
  mobile: true,
  dpr: Number(process.env.DPR) || 1,
})
try {
  await goto()
  await click('start', 790)
  const base = pivot(camera(p.viewportSize()), levels[0].start)
  const press = async (x, y) => {
    await startDrag(base.x, base.y)
    await move(x, y)
    await p.locator('#pips.aiming').waitFor()
    await p.waitForTimeout(337)
  }
  // Recreate the reported gesture on the same 390 CSS pixel canvas.
  await press(base.x - 184, base.y)
  assert.match(await p.locator('#note').innerText(), /아래로/)
  assert.match(await p.locator('#pips').innerText(), /100%/)
  assert.equal(await p.locator('#joining').textContent(), '')
  for (const el of ['#ghost', '#helper', '#tutorial']) assert.equal(await p.locator(el).isVisible(), false)
  await snap(label + '-rebound')
  await endDrag()
  await p.waitForFunction(() => document.querySelector('[data-act=undo]')?.disabled === false)
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
  const after = await saved()
  const [angle, power] = after.resume.moves[0]
  assert.equal(power, 1)
  assert.ok(Math.abs(angle - Math.PI / 2) < 0.001)
  await click('undo', 340)
  await snap(label + '-revisit')
  await press(base.x, base.y + 118)
  assert.match(await p.locator('#pips').innerText(), /66%/)
  assert.equal(await p.locator('#joining').textContent(), '+2')
  assert.equal(await p.locator('#note .won').count(), 3)
  await snap(label + '-pull')
  await move(base.x, base.y)
  await endDrag()
  await p.waitForTimeout(170)
  assert.deepEqual((await saved()).resume.moves, [])
  await press(base.x, base.y + 118)
  await endDrag()
  await p.locator('.success').waitFor()
  assert.equal((await saved()).clears[0], 7)
  console.log(
    'OK horizontal 184px -> 100%, one rebound, direction prompt. Undo -> downward 118px -> 66%, +2, cancel and retry -> 3 stars.',
  )
} finally {
  await finish()
}
