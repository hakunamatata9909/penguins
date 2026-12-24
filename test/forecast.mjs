import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { camera } from './projection.mjs'
import { hintDelta, pivot } from '../src/input.js'
import { levels, solution } from '../src/levels.js'
import { startState } from '../src/physics.js'

const label = process.env.LABEL || 'swipes'
const mobile = process.argv.includes('mobile')
const { p, click, goto, snap, stroke, startDrag, move, endDrag, finish } = await setup({
  size: process.env.SIZE || (mobile ? '390x844' : '1366x768'),
  dpr: Number(process.env.DPR) || 1,
  mobile,
})
const text = (id) => p.locator('#' + id).textContent()
const release = async (path, check) => {
  await stroke(path, { check })
}
try {
  await goto()
  await click('start', 0)
  const { width, height } = p.viewportSize()
  const w = camera(p.viewportSize()),
    state = startState(levels[0])
  const start = pivot(w, state)
  await startDrag(start.x, start.y)
  const aim = { angle: 0, power: 0.66 }
  const { x, y } = hintDelta(w, state, aim)
  await move(start.x + x, start.y + y)
  await p.locator('#note.forecast').waitFor()
  assert.equal(await text('kids'), '0/2')
  assert.equal(await text('joining'), '+2')
  assert.equal(await p.locator('#note .won').count(), 3)
  assert.equal(await p.locator('#fish.nearby').count(), 1)
  await p.waitForTimeout(344)
  await snap(label + '-first')
  await move(start.x, start.y)
  await endDrag()
  await p.locator('#pips:not(.aiming)').waitFor()
  assert.equal(await text('joining'), '')
  assert.equal(await p.locator('#fish.nearby').count(), 0)
  await release(solution(levels[0])[0])
  await p.locator('.success').waitFor()
  await click('next', 12)
  const [a, b] = solution(levels[1])
  await release(a, async () => {
    await p.locator('#fish.nearby').waitFor()
    assert.equal(await text('joining'), '+2')
    await p.waitForTimeout(370)
    await snap(label + '-line')
  })
  await p.waitForFunction(
    () =>
      document.getElementById('kids').innerText === '2/3' &&
      document.querySelector('[data-act=undo]')?.disabled === false,
  )
  assert.equal(await text('joining'), '')
  assert.equal(await p.locator('#fish.caught').count(), 1)
  await release(b, async () => {
    await p.locator('#note.forecast').waitFor()
    assert.equal(await text('kids'), '2/3')
    assert.equal(await text('joining'), '+1')
    assert.equal(await p.locator('#note .won').count(), 3)
    await snap(label + '-before')
  })
  await p.locator('.success').waitFor()
  assert.equal(await p.locator('.success>.stars>.won').count(), 3)
  await snap(label + '-after')
  console.log(
    'OK early drag, zero-cost cancel, fish, pending/actual catches, preview and result stars match.',
    width,
    height,
  )
} catch (error) {
  console.log((await p.locator('#ui').innerText()).slice(0, 500))
  await snap(label + '-error')
  throw error
} finally {
  await finish()
}
