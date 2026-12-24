// Check that every authored demonstrated pull clears the in-game controls.
import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'
import { hintDelta, pivot } from '../src/input.js'
import { camera } from './projection.mjs'
import assert from 'node:assert/strict'
const { p, goto, click, finish } = await setup({ size: '1366x768' })
try {
  await goto()
  await click('start', 720)
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [640, 480],
    [800, 500],
    [568, 320],
    [390, 844],
    [320, 568],
    [344, 275],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(190)
    const w = camera({ width, height }),
      list = []
    for (const L of levels)
      for (const shot of solution(L)) {
        const d = hintDelta(w, shot.from, shot.aim)
        const q = pivot(w, shot.from)
        for (const t of [0, 1])
          list.push([L.id + 1, shot.from.move + 1, Math.round(q.x + t * d.x), Math.round(q.y + t * d.y)])
      }
    const blocked = await p.evaluate(
      (list) =>
        list
          .map(([i, m, x, y]) => {
            const at = document.elementFromPoint(x, y)
            if (at.tagName === 'CANVAS') return null
            return [i, m, x, y, at.closest('[data-act]')?.dataset.act || at.tagName]
          })
          .filter(Boolean),
      list,
    )
    assert.deepEqual(blocked, [], width + 'x' + height + ' controls obscured a guide target')
    console.log(width, height, list.length, 'guide start/end points clear of controls')
  }
} finally {
  await finish()
}
