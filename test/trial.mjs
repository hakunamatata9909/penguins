import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'
import { camera } from './projection.mjs'
import { pivot, hintDelta } from '../src/input.js'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const label = process.env.LABEL || 'trial'
const { p, finish, drag, snap, click } = await setup({ size: '1366x768' })
try {
  await p.addInitScript(() => localStorage.setItem('penguins-together.v1', 'unchanged'))
  await p.goto(pathToFileURL('dist/trial.html').href)
  await p.locator('#load').waitFor({ state: 'hidden' })
  const sel = p.locator('#playtest select')
  assert.equal(await sel.inputValue(), '10')
  assert.equal(await p.locator('#playtest option').count(), 15)
  for (const n of [1, 4, 7, 11, 15, 8, 12, 14, 6, 10, 9, 5, 2, 3, 13]) {
    await sel.selectOption(String(n - 1))
    assert.equal(await p.locator('.ice-key:visible').count(), levels[n - 1].ice.length)
    assert.equal(await p.locator('.stage-plate span').textContent(), levels[n - 1].name)
    await p.waitForTimeout(85)
  }
  await p.locator('[data-jump="10"]').click()
  await p.waitForTimeout(800)
  await snap(label + '-11')
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height })
    await sel.selectOption('14')
    await p.waitForTimeout(700)
    const bounds = await p
      .locator('#playtest')
      .evaluate((n) =>
        Array.from(n.querySelectorAll('select,button'), (t) => t.getBoundingClientRect()).map((r) => [
          r.x,
          r.right,
          r.bottom,
        ]),
      )
    assert.ok(
      bounds.every(([a, b, y]) => a >= 0 && b <= width && y <= height),
      JSON.stringify(bounds),
    )
    await snap(label + '-' + width)
  }
  const board = await p.locator('#world').evaluate((n) => ({ width: n.clientWidth, height: n.clientHeight }))
  const w = camera(board)
  await p.locator('[data-jump="0"]').click()
  await p.waitForTimeout(650)
  const shot = solution(levels[0])[0]
  const d = hintDelta(w, shot.from, shot.aim)
  await drag(d.x, d.y, pivot(w, shot.from))
  await p.locator('.success').waitFor()
  await click('next', 720)
  assert.equal(await sel.inputValue(), '1')
  assert.equal(await p.evaluate(() => localStorage.getItem('penguins-together.v1')), 'unchanged')
  console.log(
    'All 15 boards, toolbar, 4 viewport sizes, first launch, next level and isolated progress passed.',
  )
} finally {
  await finish()
}
