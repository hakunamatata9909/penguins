import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'
import { camera } from './projection.mjs'
import { pivot, hintDelta } from '../src/input.js'
import { pathToFileURL } from 'node:url'

const { p, finish, click, stroke, goto, startDrag, move, endDrag } = await setup({
  mobile: true,
  size: '390x844',
})
try {
  await p.addInitScript(() => {
    window.calls = []
    const original = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = original.apply(this, args)
      if (this.buffer && !this.loop) window.calls.push(this.context.currentTime)
      return result
    }
  })
  const count = () => p.evaluate(() => window.calls.length)
  if (process.argv[2]) await p.goto(pathToFileURL(process.argv[2]).href)
  else await goto()
  await click('start', 710)
  const L = levels[0],
    cam = camera(p.viewportSize()),
    o = pivot(cam, L.start),
    d = hintDelta(cam, L.start, { angle: 0, power: 0.66 })
  await startDrag(o.x, o.y)
  await move(o.x + d.x, o.y + d.y)
  await p.locator('#note.forecast').waitFor()
  await p.waitForTimeout(300)
  assert.equal(await count(), 0)
  await move(o.x, o.y)
  await endDrag()
  await p.locator('#pips:not(.aiming)').waitFor()
  assert.equal(await count(), 0)
  const effects = async (on) => {
    await click('pause', 300)
    await click('options', 300)
    await click('toggle-sound', 300)
    const settings = await p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
    assert.equal(settings.sound, on)
    assert.equal(settings.music, true)
    await p.keyboard.press('Escape')
    await click('resume', 300)
  }
  await effects(false)
  await stroke(solution(L)[0])
  await p.locator('.success').waitFor({ timeout: 10000 })
  assert.equal(await count(), 0)
  await click('next', 760)
  await effects(true)
  await stroke(solution(levels[1])[0])
  await p.waitForFunction(() => window.calls.length >= 2, null, { timeout: 8000 })
  assert.equal(await count(), 2)
  console.log(
    'Touch: preview and cancel silent. Effects off: 0 calls, music on. Restored: 2 pickups, 2 calls.',
  )
} finally {
  await finish()
}
