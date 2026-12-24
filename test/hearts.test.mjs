import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, attemptLimit, solution } from '../src/levels.js'
import { checkpoint, load, restore, runFor, award } from '../src/store.js'

test('heart bands apply to attempts and leave every three-shot puzzle intact', () => {
  assert.deepEqual(levels.map(attemptLimit), [5, 5, 5, ...Array(7).fill(4), ...Array(15).fill(3)])
  for (const L of levels) assert.equal(L.max, 3)
})

test('park and resume multiple boards with different heart counts, independent of stars', () => {
  let d = load({ v: 2, clears: Array(25).fill(7) })
  for (const L of levels) checkpoint(d, L, solution(L).slice(0, 1), attemptLimit(L) - 1)
  d = load(JSON.parse(JSON.stringify(d)))
  for (const L of levels.slice(1)) {
    assert.equal(runFor(d, L).lost, attemptLimit(L) - 1)
    assert.deepEqual(restore(d, L)[0].after, solution(L)[0].after)
  }
  const L = levels.at(-1)
  award(d, L, solution(L).at(-1).after)
  assert.equal(runFor(d, L), undefined)
  assert.equal(runFor(d, levels[0]).lost, 4)
  assert.ok(d.clears.every((c) => c === 7))
})

test('end of an attempt and invalid save inputs cannot restore a free third shot or extra hearts', () => {
  const L = levels[14],
    d = load()
  checkpoint(d, L, solution(L), 1)
  assert.equal(d.resume.lost, 1)
  assert.deepEqual(d.resume.moves, [])
  for (const lost of [-3, 3.1, 100, undefined, NaN, '4']) {
    const run = load({ ...d, resume: { id: 14, board: 2, lost, moves: [[0, 0.5]] } }).resume
    if (lost === 100) {
      assert.equal(run.lost, 3)
      assert.deepEqual(run.moves, [])
    } else assert.equal(run.lost, undefined)
  }
  assert.deepEqual(load({ ...d, resume: { id: 14, board: 1, lost: 2, moves: [[0, 0.5]] } }).resume, {
    id: 14,
    board: 2,
    moves: [],
  })
})
