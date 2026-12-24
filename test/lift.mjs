import { Input, pivot, hintDelta } from '../src/input.js'
import { launch } from '../src/physics.js'
import { levels, solution } from '../src/levels.js'
import { camera } from './projection.mjs'
import { dist } from '../src/math.js'
import assert from 'node:assert/strict'

// A held preview, then contact rolls by up to five CSS pixels. A device can
// deliver the final change just before the up event, with no intervening draw.
// This is an input event test, not a model of any particular person's swipes.
const dims = [
  [390, 844],
  [844, 390],
  [320, 568],
]
const scores = []
for (const [width, height] of dims) {
  const world = camera({ width, height })
  const score = { size: width + 'x' + height, cases: 0, different: 0, miss: 0, altered: 0 }
  for (const L of levels)
    for (const aim of solution(L)) {
      const state = aim.from
      const origin = pivot(world, state)
      const { x, y } = hintDelta(world, state, aim.aim)
      const e = (dx, dy) => ({
        pointerId: 1,
        clientX: origin.x + dx,
        clientY: origin.y + dy,
        pointerType: 'touch',
      })
      for (let n = 0; n < 16; n++) {
        const input = Object.create(Input.prototype)
        input.canvas = { hasPointerCapture: () => false }
        input.keys = new Set()
        input.origin = { ...origin, pressX: origin.x, pressY: origin.y }
        input.id = 1
        let fired
        input.app = {
          L,
          world,
          state,
          canAim: () => true,
          aim: (v) => {
            input.app.preview = launch(L, state, v)
          },
          fire: (p) => {
            fired = p
          },
        }
        input.move(e(x, y))
        if (!process.argv.includes('--baseline')) input.present()
        const shown = input.app.preview
        const theta = (n * Math.PI) / 4 + 0.21
        const pixels = n < 8 ? 2.5 : 5
        const final = e(x + pixels * Math.cos(theta), y + pixels * Math.sin(theta))
        input.move(final)
        input.up(final)
        score.cases++
        if (fired !== shown) score.different++
        if (
          !fired ||
          (shown.done && !fired.done) ||
          (!shown.fail && fired.fail) ||
          (shown.after.fish && !fired.after.fish) ||
          shown.after.kids.some((i) => !fired.after.kids.includes(i))
        )
          score.miss++
        if (!fired || dist(fired.after, shown.after) > 0.41) score.altered++
      }
    }
  scores.push(score)
}
console.table(scores)
if (!process.argv.includes('--baseline')) for (const s of scores) assert.equal(s.different, 0)
