import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, solution, attemptLimit } from '../src/levels.js'
import { startState, launch } from '../src/physics.js'
import { credit, liveTask, shortTask, task } from '../src/objectives.js'
test('live and compact goals match the final award on every course', () => {
  for (const L of levels) {
    const state = startState(L)
    assert.ok(task(L) && shortTask(L))
    assert.ok(!liveTask(L, state).ready)
    for (const step of solution(L)) {
      const q = step.after
      const condition = liveTask(L, q)
      assert.ok(!(condition.ready && condition.missed), L.name)
      if (q.done) assert.equal(condition.ready, !!(credit(L, q) & 4))
    }
  }
})
test('no-bounce objective cannot be earned early and a projected miss does not change the board', () => {
  const L = levels[10],
    s = startState(L)
  const miss = launch(L, s, { angle: 0, power: 0.45 })
  assert.equal(liveTask(L, miss.after).missed, true)
  assert.deepEqual(s, startState(L))
  const [a, b, c] = solution(L)
  assert.deepEqual(
    [s, a.after, b.after, c.after].map((x) => liveTask(L, x).ready),
    [false, false, false, true],
  )
  assert.equal(attemptLimit(L), 3)
})
test('a final launch in progress does not predict a premature failure', () => {
  const L = levels[0],
    s = { ...startState(L), move: 1 }
  assert.equal(liveTask(L, s).missed, true)
  assert.equal(liveTask(L, { ...s, inFlight: true }).missed, false)
})
