import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'

const label = process.env.LABEL || 'navigation'
const mobile = process.argv.includes('mobile')
const { p, click, goto, snap, stroke, finish } = await setup({
  size: process.env.SIZE || '390x844',
  mobile,
  dpr: Number(process.env.DPR) || 1,
})
try {
  await goto()
  await click('start', 720)
  const [one] = solution(levels[0])
  await stroke(one)
  await p.locator('#pips .used').first().waitFor()
  await click('pause', 405)
  await snap(label + '-paused')
  const clock = () => p.evaluate(() => (window.a ? [a.shotTime, a.history.length, a.view.clock] : null))
  const before = await clock()
  assert.equal(await p.locator('.pause-links button').count(), 2)
  await click('map', 327)
  await click('tab-1', 241)
  await click('back', 311)
  assert.deepEqual(await clock(), before)
  await click('map', 327)
  await snap(label + '-paused-map')
  assert.deepEqual(await clock(), before)
  await click('choose-0', 0)
  await p.locator('.success').waitFor()
  await click('next', 619)
  const [a, b] = solution(levels[1])
  await stroke(a)
  await p.waitForFunction(() => document.querySelector('[data-act=undo]')?.disabled === false)
  await stroke(b, {
    check: async () => {
      await p.locator('#note.forecast').waitFor()
      assert.equal(await p.evaluate(() => (window.a ? window.a.view.fx.track.mesh.visible : false)), false)
      assert.equal(await p.locator('#note .won').count(), 3)
      await snap(label + '-clean')
    },
  })
  await p.locator('.success').waitFor()
  await click('next', 616)
  await click('pause', 280)
  await click('map', 342)
  await click('tab-0', 280)
  await click('choose-0', 736)
  await click('hint', 183)
  await stroke(
    { ...one, aim: { ...one.aim, angle: one.aim.angle + 0.108 } },
    {
      check: async () => {
        await p.waitForFunction(() => document.querySelector('#helper')?.textContent.includes('목표'))
        const message = await p.locator('#helper').textContent()
        console.log('equal power, off-axis prompt', message)
        assert.doesNotMatch(message, /길게|짧게/)
        await snap(label + '-heading')
      },
    },
  )
  console.log(
    'OK mid-glide pause > map > back and re-select, old marks absent on new aim, direction-only guidance.',
  )
} catch (e) {
  console.log((await p.locator('#ui').innerText()).slice(0, 460))
  await snap(label + '-error')
  throw e
} finally {
  await finish()
}
