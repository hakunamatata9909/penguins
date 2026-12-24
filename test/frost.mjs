import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'
import assert from 'node:assert/strict'

const label = process.env.LABEL || 'frost'
const mobile = process.argv.includes('mobile')
const { p, goto, stroke, click, snap, finish } = await setup({
  size: mobile ? '390x844' : '1280x800',
  mobile,
})
const key = 'penguins-together.v1'
const waitFor = (n) =>
  p.waitForFunction(
    ([key, n]) => JSON.parse(localStorage.getItem(key)).resume?.moves.length === n,
    [key, n],
    { timeout: 8800 },
  )
const tags = () => p.locator('.ice-key:visible').allTextContents()
try {
  await p.addInitScript((key) => {
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 2,
          clears: Array(14).fill(7),
          continueId: 14,
          resume: { id: 14, moves: [[1, 0.34]] },
        }),
      )
  }, key)
  await goto()
  await click('start', 780)
  await waitFor(0)
  const [first, second, last] = solution(levels[14])
  assert.deepEqual(await tags(), ['2', '', '2'])
  await snap(label + '-start')
  await stroke(first, {
    check: async () => {
      await p.waitForTimeout(510)
      await snap(label + '-aim')
      assert.equal(await p.locator('.ice-key.ready').count(), 1)
    },
  })
  await waitFor(1)
  assert.deepEqual(await tags(), ['', '1'])
  await click('undo', 360)
  await waitFor(0)
  assert.deepEqual(await tags(), ['2', '', '2'])
  await stroke(first)
  await waitFor(1)
  await goto()
  await click('start', 750)
  await waitFor(1)
  assert.deepEqual(await tags(), ['', '1'])
  await stroke(second, {
    check: async () => {
      await p.waitForTimeout(430)
      assert.equal(await p.locator('.ice-key.ready:visible').count(), 2)
      await snap(label + '-return')
    },
  })
  await waitFor(2)
  assert.deepEqual(await tags(), [])
  await stroke(last, {
    check: async () => {
      await p.waitForTimeout(400)
      await snap(label + '-bank')
    },
  })
  await p.locator('.success').waitFor({ timeout: 9500 })
  assert.equal(await p.evaluate((key) => JSON.parse(localStorage.getItem(key)).clears[14], key), 7)
  console.log(
    'Final puzzle passed. Stale shot discarded, 3 locks, forecast, undo, reload, both portal counts and 3 stars.',
  )
} finally {
  await finish()
}
