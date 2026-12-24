import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, solution, guideFor } from '../src/levels.js'
import { launch, stars, startState, toAim } from '../src/physics.js'
import { random, clamp } from '../src/math.js'
import { assist } from '../src/input.js'
import { reviewShot } from '../src/advice.js'

test('quick probes in the recovery search match the animated shots', () => {
  for (const L of levels)
    for (const shot of solution(L)) {
      const quick = launch(L, shot.from, shot.aim, false)
      assert.deepEqual(quick.after, shot.after)
      assert.deepEqual(quick.frames, [])
      assert.deepEqual(quick.events, [])
      assert.equal(quick.t, shot.t)
    }
})
test('on the last stroke, any suggested change must actually get home', () => {
  let checks = 0
  for (const L of levels) {
    const shot = solution(L).at(-1)
    for (const scale of [0.45, 0.63, 0.81, 1.13]) {
      const from = { ...shot.from, move: 2 }
      const miss = assist(L, from, { ...shot.aim, power: clamp(shot.aim.power * scale) })
      const fix = reviewShot(L, miss)
      if (!fix?.tryAim) continue
      const aim = fix.tryAim
      assert.ok(aim.angle === miss.aim.angle || aim.power === miss.aim.power)
      assert.equal(assist(L, from, aim).done, true, L.name)
      checks++
    }
  }
  assert.ok(checks > 45)
})
test('hints only offer routes that can be replayed from the current state', (t) => {
  const seed = random(7339)
  let samples = 0,
    reachable = 0,
    perfect = 0,
    withUndo = 0
  for (const L of levels) {
    const path = solution(L)
    for (let iter = 0; iter < 14; iter++) {
      let s = startState(L)
      let prev = path
      for (let j = 0; j < 2 && !s.done; j++) {
        const left = L.kids.filter((_, i) => !s.kids.includes(i))
        const target = left.length ? left[Math.floor(seed() * left.length)] : L.home
        const a = iter % 2 === 0 && path[j] ? path[j].aim : toAim(s, target)
        s = assist(L, s, {
          angle: a.angle + (seed() - 0.5) * 0.21,
          power: clamp(a.power + (seed() - 0.5) * 0.27, 0.11, 1),
        }).after
        if (s.done) break
        samples++
        const hint = guideFor(L, s)
        if (!hint && prev) withUndo++
        prev = hint
        if (!hint) continue
        reachable++
        let pos = s
        for (const step of hint) {
          assert.deepEqual(step.from, pos)
          assert.ok(step.frames.length)
          pos = launch(L, pos, step.aim).after
          assert.deepEqual(pos, step.after)
        }
        assert.ok(pos.done && pos.move <= L.max)
        if (stars(L, pos) === 3) perfect++
      }
    }
  }
  t.diagnostic(JSON.stringify({ samples, reachable, perfect, withUndo }))
  assert.ok(reachable >= 350 && perfect >= 220)
})
