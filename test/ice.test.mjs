import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, solution, dailyCourse } from '../src/levels.js'
import { frozen, launch, startState, stars, toAim } from '../src/physics.js'
import { load, checkpoint, restore } from '../src/store.js'

test('the campaign introduces a single lock, then two, then three, with a last-shot rescue', () => {
  assert.deepEqual(
    levels.map((L) => L.ice.length),
    [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  )
  assert.deepEqual(
    levels.slice(0, 3).map((L) => solution(L).length),
    [1, 2, 2],
  )
  for (const L of levels.slice(3, 15)) {
    const route = solution(L),
      all = route.flatMap((p) => p.events)
    assert.equal(route.length, 3)
    assert.equal(stars(L, route[2].after), 3)
    assert.ok(route[2].events.some((e) => e.type === 'kid'))
    for (const rule of L.ice) {
      const matching = all.filter((e) => e.i === rule.i)
      const melt = matching.findIndex((e) => e.type === 'thaw')
      assert.ok(melt >= 0 && melt < matching.findIndex((e) => e.type === 'kid'))
      assert.equal(matching.filter((e) => e.type === 'thaw').length, 1)
      const trigger = { gates: 'out', jets: 'jet', fish: 'fish' }[rule.need]
      assert.equal(
        all.slice(0, all.indexOf(matching[melt])).filter((e) => e.type === trigger).length,
        rule.count,
      )
    }
  }
  for (let i = 0; i < 24; i++) assert.equal(dailyCourse('2026-12-12', i).ice.length, 0)
})

test('a frozen chick reflects a glide, thawed ice lets it through in the same shot', () => {
  const L = levels[6],
    rule = L.ice[0]
  const s = { ...startState(L), x: L.kids[rule.i].x, z: L.kids[rule.i].z + 2.5 }
  const p = launch(L, s, toAim(s, L.kids[rule.i]))
  assert.ok(p.events.some((e) => e.type === 'bounce' && e.i === rule.i))
  assert.ok(!p.after.kids.includes(rule.i))
  assert.ok(solution(L)[0].after.kids.includes(rule.i))
})

test('falling into water restores ice and undo restores the exact remaining counters', () => {
  const L = levels[3],
    step = solution(L)[1]
  const p = launch({ ...L, holes: [{ x: step.after.x, z: step.after.z, r: 0.28 }] }, step.from, step.aim)
  assert.equal(p.fail, 'splash')
  assert.ok(p.events.some((e) => e.type === 'thaw'))
  assert.ok(frozen(L.ice[0], p.after))
  const end = levels[14],
    steps = solution(end)
  const save = load({ v: 2, clears: Array(14).fill(7) })
  for (const n of [1, 2, 1, 0]) {
    checkpoint(save, end, steps.slice(0, n))
    const played = restore(load(JSON.parse(JSON.stringify(save))), end)
    assert.deepEqual(
      played.map((p) => p.after),
      steps.slice(0, n).map((p) => p.after),
    )
  }
  const prev = load({ ...save, resume: { id: 14, moves: [[1, 1]] } })
  assert.deepEqual(prev.resume.moves, [])
  assert.deepEqual(prev.clears, save.clears)
})
