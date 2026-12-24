import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setup } from './session.mjs'

// Run with node test/controls.mjs. Always use the offline release, even without FINAL.
const release = new URL('../dist/index.html', import.meta.url).href
const screens = [
  ['390x844', true],
  ['1366x768', false],
  ['1440x900', false],
  ['926x521', true],
  ['844x390', true],
]

// Measure the visible hand, not the solution or the CSS units used to animate it.
// The browser resolves transforms, responsive sizes and custom properties for us.
async function demonstration(p) {
  const hand = p.locator('#tutorial')
  await hand.waitFor({ state: 'visible' })
  const [start, end] = await hand.evaluate((el) => {
    const animation = el.getAnimations().find((a) => a.effect.getKeyframes().some((f) => f.transform))
    const frames = animation.effect.getKeyframes().filter((f) => Number(f.opacity) === 1)
    const { delay, duration } = animation.effect.getComputedTiming()
    const time = animation.currentTime
    try {
      return [frames[0], frames.at(-1)].map((frame) => {
        animation.currentTime = delay + frame.computedOffset * duration
        const rect = el.getBoundingClientRect()
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
      })
    } finally {
      animation.currentTime = time
    }
  })
  const { width, height } = p.viewportSize()
  for (const { x, y } of [start, end]) {
    assert.ok(x > 0 && x < width && y > 0 && y < height, 'Tutorial hand is outside the viewport')
  }
  const dx = end.x - start.x,
    dy = end.y - start.y
  assert.ok(Math.hypot(dx, dy) > 12, 'Tutorial hand did not move')
  return { start, dx, dy }
}

for (const [size, mobile] of screens) {
  await test(`${size} ${mobile ? 'touch' : 'mouse'} first pull`, async (t) => {
    const { p, click, startDrag, move, endDrag, drag, finish } = await setup({ size, mobile })
    try {
      await p.goto(release)
      await p.locator('#load').waitFor({ state: 'hidden' })
      await click('start', 760)
      const { start, dx, dy } = await demonstration(p)
      t.diagnostic(
        `hand at (${start.x.toFixed(1)}, ${start.y.toFixed(1)}), pull (${dx.toFixed(1)}, ${dy.toFixed(1)}) px`,
      )

      // Release at the penguin without Escape, touchCancel or a reset.
      const { width, height } = p.viewportSize()
      const wide = Math.abs(dx) > Math.abs(dy)
      assert.ok(wide ? dx < 0 : dy > 0)
      const x = width * (wide ? 0.5 : 0.22),
        y = height * (wide ? 0.76 : 0.5)
      const waitForPower = (visible) =>
        p.waitForFunction(
          (visible) => document.querySelector('#pips')?.innerText.includes('세기') === visible,
          visible,
          { timeout: 5000 },
        )
      await startDrag(x, y)
      await move(width - x, height - y)
      await waitForPower(true)
      const wrongAngleText = await p.locator('#ui').innerText()
      await move(start.x, start.y)
      await waitForPower(false)
      await endDrag()
      await p.locator('#tutorial').waitFor({ state: 'visible' })
      const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
      assert.equal((await read()).resume?.moves.length, 0, 'Returning to origin consumed a move')
      assert.equal(await p.locator('[data-act="undo"]').isDisabled(), true)

      // Follow the on-screen example in the same game. A missed shot enables
      // Undo instead of opening the result panel, so do not wait out a timeout.
      await drag(dx, dy, { ...start, check: () => waitForPower(true) })
      await p.locator('.success, [data-act="undo"]:enabled').first().waitFor({ timeout: 11000 })
      const save = await read()
      assert.deepEqual(
        {
          wrongAngleAsksForDistance: /조금 더 길게 당겨 봐/.test(wrongAngleText),
          arrived: await p.locator('.success').isVisible(),
          moves: save.best[0],
          objectiveMask: save.clears[0],
        },
        { wrongAngleAsksForDistance: false, arrived: true, moves: 1, objectiveMask: 7 },
        'The tutorial must guide the first pull home with all three objectives',
      )
    } finally {
      await finish()
    }
  })
}
