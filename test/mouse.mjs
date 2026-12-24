import { setup } from './session.mjs'
import { camera } from './projection.mjs'
import { levels } from '../src/levels.js'
import { wrap } from '../src/math.js'
import { pivot, hintDelta } from '../src/input.js'
import assert from 'node:assert/strict'

// Black-box release test. The expected bearing is derived geometrically,
// without calling the game's mapping from drag to aim.
const label = process.env.LABEL || 'pull'
const { p, click, snap, finish, goto, startDrag, move, endDrag } = await setup({
  size: process.env.SIZE || '1366x768',
  dpr: Number(process.env.DPR) || 1,
})
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
const w = camera(p.viewportSize())
const { start } = levels[0]
const base = w.sample(start.x, start.z)
const b = pivot(w, start)
const mid = { x: Math.round(w.width * 0.53), y: Math.round(w.height * 0.43) }
const preview = p.locator('#pips.aiming')
const undo = p.locator('[data-act=undo]:enabled')
const drag = async ({ x, y }, dx = -70, dy = 54) => {
  await startDrag(x, y)
  await move(b.x + dx, b.y + dy)
  await preview.waitFor()
}
try {
  await goto()
  await click('start', 740)
  assert.equal(await p.evaluate(() => !!window.a), false)
  await snap(label + '-start')
  await move(mid.x, mid.y)
  await p.waitForTimeout(152)
  assert.ok(await preview.isHidden())
  await p.mouse.click(mid.x, mid.y)
  await drag(mid)
  await move(b.x, b.y)
  await preview.waitFor({ state: 'hidden' })
  await endDrag()
  await drag(mid)
  await p.mouse.down({ button: 'right' })
  await p.mouse.up({ button: 'right' })
  await endDrag()
  await preview.waitFor({ state: 'hidden' })
  await drag(mid)
  await p.keyboard.press('Escape')
  await endDrag()
  assert.deepEqual((await save()).resume.moves, [])
  console.log('OK hover, click, return to penguin, right button and Esc consume no moves')
  let ref
  for (const origin of [
    mid,
    { x: Math.round(b.x - 124), y: Math.round(b.y + 64) },
    { x: Math.round(base.x), y: Math.round(base.y) },
  ]) {
    await drag(origin)
    await p.waitForTimeout(120)
    await endDrag()
    await undo.waitFor()
    const moves = (await save()).resume.moves
    assert.equal(moves.length, 1)
    const projected = w.ground(base.x + 70, base.y - 54)
    const angle = Math.atan2(projected.x - start.x, start.z - projected.z)
    assert.ok(Math.abs(wrap(moves[0][0] - angle)) < 1e-6)
    ref ??= moves[0]
    assert.deepEqual(moves[0], ref)
    await click('undo', 160)
    assert.deepEqual((await save()).resume.moves, [])
  }
  console.log('Same opposite bearing and power from 3 origins', ref)
  await click('hint', 220)
  // The origin wrapper is zero-sized. The animated glove is its own box.
  await p.locator('#ghost .ghost-hand').waitFor()
  await p.waitForFunction(
    () => Number(getComputedStyle(document.querySelector('.ghost-hand')).opacity) > 0.85,
  )
  await snap(label + '-guide')
  await click('hint', 200)
  const pull = hintDelta(w, start, { angle: 0, power: 0.66 })
  await drag(mid, pull.x, pull.y)
  await p.locator('#note.forecast').waitFor()
  await p.waitForTimeout(320)
  await snap(label + '-aim')
  await endDrag()
  await p.locator('.success').waitFor()
  assert.equal((await save()).clears[0], 7)
  await click('map')
  await click('back')
  await click('daily')
  await click('race')
  await drag(mid)
  await p.waitForTimeout(1180)
  assert.equal(await p.locator('#time').textContent(), '02:30')
  await endDrag()
  await p.waitForFunction(() => document.querySelector('#time').textContent === '02:29')
  console.log('OK guide, first rescue and timer starts only on release')
} catch (e) {
  await snap(label + '-failed')
  console.log((await p.locator('#ui').innerText()).slice(0, 340))
  throw e
} finally {
  await finish()
}
