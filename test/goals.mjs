import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'
import { camera } from './projection.mjs'
import { pivot, hintDelta } from '../src/input.js'
const mobile = process.argv.includes('mobile')
const label = process.env.LABEL || 'goals'
const { p, goto, click, snap, startDrag, move, endDrag, stroke, finish } = await setup({
  mobile,
  size: process.env.SIZE || (mobile ? '390x844' : '1280x800'),
})
const key = 'penguins-together.v1',
  L = levels[10]
// Only the arrival prediction has a filled label on the game board.
const checkLabels = async () => {
  const overlays = await p
    .locator(
      '.stage-plate, .missions, .mission, #attempts, #pips, #joining, .ice-key, .goal-note:not(.forecast), .try-cost',
    )
    .evaluateAll((nodes) =>
      nodes
        .filter((node) => {
          const css = getComputedStyle(node)
          return (
            css.backgroundImage !== 'none' ||
            css.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
            css.boxShadow !== 'none' ||
            css.borderTopWidth !== '0px'
          )
        })
        .map((node) => node.className || node.id),
    )
  assert.deepEqual(overlays, [])
}
const count = async (left) => {
  await checkLabels()
  assert.equal(await p.locator('#shots').innerText(), left + ' / 3')
  assert.equal(await p.locator('#pips .used').count(), 3 - left)
  assert.equal(await p.locator('#attempts').getAttribute('data-left'), '3')
  assert.equal(await p.locator('.mission:visible').count(), 3)
}
const modes = () => p.locator('.mission').evaluateAll((rows) => rows.map((n) => n.dataset.mode))
try {
  await p.addInitScript(
    (k) => localStorage.setItem(k, JSON.stringify({ v: 2, clears: Array(10).fill(7) })),
    key,
  )
  await goto()
  await click('start', 820)
  assert.deepEqual(await p.locator('.mission-name .long-title').allTextContents(), [
    '5마리와 집으로',
    '물고기와 함께 도착',
    '한 번도 안 튕기기',
  ])
  assert.ok(!(await p.locator('#ui').innerText()).includes('하트'))
  await count(3)
  await snap(label + '-start')
  const w = camera(p.viewportSize()),
    o = pivot(w, L.start),
    v = hintDelta(w, L.start, { angle: 0, power: 0.45 })
  await startDrag(o.x, o.y)
  await move(o.x + v.x, o.y + v.y)
  await p.waitForTimeout(410)
  await count(3)
  assert.equal((await modes())[2], 'miss')
  assert.equal(await p.locator('#objective').innerText(), '반사 예정')
  await snap(label + '-warning')
  await move(o.x, o.y)
  await endDrag()
  await p.waitForTimeout(300)
  await count(3)
  assert.deepEqual(await modes(), ['', '', ''])
  const path = solution(L)
  for (const [i, step] of path.entries()) {
    await stroke(step, {
      check: async () => {
        await p.waitForTimeout(390)
        await count(3 - i)
        assert.ok(await p.locator('#power').isVisible())
        if (i === 0) assert.deepEqual(await modes(), ['ready', 'forecast', ''])
        if (i === 2) {
          assert.deepEqual(await modes(), ['forecast', 'forecast', 'forecast'])
          const note = p.locator('#note.forecast')
          assert.equal(await note.textContent(), '이대로 놓으면 도착!')
          assert.equal(await note.locator('.won').count(), 3)
          const appearance = await note.evaluate((el) => {
            const css = getComputedStyle(el)
            return [
              css.backgroundColor,
              css.borderTopColor,
              css.borderTopWidth,
              Number.parseFloat(css.borderRadius) / Number.parseFloat(css.fontSize),
            ]
          })
          assert.deepEqual(appearance.slice(0, 3), ['rgba(11, 73, 103, 0.92)', 'rgb(162, 255, 244)', '1px'])
          assert.ok(Math.abs(appearance[3] - 2) < 0.001)
        }
        await snap(label + '-aim' + i)
      },
    })
    if (i < 2) {
      await p.waitForFunction(
        ([key, i]) => JSON.parse(localStorage.getItem(key))?.resume?.moves.length === i + 1,
        [key, i],
        { timeout: 8000 },
      )
      await p.waitForTimeout(415)
      await count(2 - i)
      assert.deepEqual(await modes(), ['', 'met', ''])
      await snap(label + '-move' + i)
    }
  }
  await p.locator('.success').waitFor({ timeout: 9000 })
  await p.waitForTimeout(1150)
  assert.equal(await p.locator('.success .objectives .lit').count(), 3)
  assert.equal(await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).clears[10], key), 7)
  await snap(label + '-won')
  console.log(
    'Stage 11. Unboxed labels, original arrival callout with three stars. Three goals visible, preview and cancel bounce warning, remaining shots 3 → 2 → 1, three predicted and three awarded stars.',
  )
} catch (e) {
  console.log((await p.locator('#ui').innerText()).slice(0, 340))
  await snap(label + '-issue')
  throw e
} finally {
  await finish()
}
