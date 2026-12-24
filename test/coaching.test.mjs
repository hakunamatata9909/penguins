import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, solution } from '../src/levels.js'
import { openingTip } from '../src/advice.js'
import { hintFeedback, matchesHint } from '../src/input.js'
import { taskStatus, remaining, task } from '../src/objectives.js'
import { startState } from '../src/physics.js'
import { camera } from './projection.mjs'

test('the guide recommends changing the axis that failed its actual snap test', () => {
  const s = startState(levels[0])
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [1440, 900],
  ]) {
    const w = camera({ width, height })
    for (let i = -10; i <= 10; i++) {
      const aim = { angle: i * 0.327, power: 0.59 }
      for (const sign of [1, -1]) {
        const badAngle = { ...aim, angle: aim.angle + 0.104 * sign }
        const badPower = { ...aim, power: aim.power + 0.08 * sign }
        const good = {
          ...aim,
          angle: aim.angle + 0.102 * sign + Math.PI * 2,
          power: aim.power + 0.071 * sign,
        }
        assert.ok(matchesHint(aim, good))
        assert.ok(!matchesHint(aim, badAngle))
        assert.ok(!matchesHint(aim, badPower))
        assert.doesNotMatch(hintFeedback(w, s, aim, badAngle), /길게|짧게/)
        assert.match(hintFeedback(w, s, aim, badPower), sign === 1 ? /짧게/ : /길게/)
      }
    }
  }
})

test('the map separates fish and extra objectives, preserving the better previous result', () => {
  for (const L of levels) {
    assert.equal(remaining(L, 0), '')
    assert.equal(remaining(L, 7), '')
    assert.equal(remaining(L, 5), '물고기 데려가기')
    assert.equal(remaining(L, 3), task(L))
    assert.equal(remaining(L, 1), '물고기 · ' + task(L))
    const from = startState(L)
    const last = solution(L).at(-1).after
    for (const mask of [0, 1, 3, 5]) {
      assert.equal(taskStatus(L, from, mask).met, false, L.name)
      assert.equal(taskStatus(L, last, mask).met, true, L.name)
    }
    assert.equal(taskStatus(L, last, 5).label, '물고기 데려가기')
    assert.equal(taskStatus(L, from, 7).met, true)
  }
})

test('mission counters distinguish cumulative actions from the largest single rescue', () => {
  const gust = levels[9],
    chain = levels[24],
    relay = levels[13]
  const progress = (L) => solution(L).map((s) => taskStatus(L, s.after, 3).label)
  assert.deepEqual(progress(gust), ['바람 타기 1 / 3', '바람 타기 3 / 3', '바람 타기 3 / 3'])
  assert.deepEqual(progress(chain), ['한 번에 구조 2 / 3', '한 번에 구조 3 / 3', '한 번에 구조 3 / 3'])
  assert.equal(progress(relay)[0], '이제 빛의 문 타기')
  assert.equal(taskStatus(levels[3], startState(levels[3])).met, false)
})

test('retry advice remains optional and matches the authored turns on the trickiest courses', () => {
  for (const L of levels) assert.equal(openingTip(L, 0), L.tip || '')
  const chasm = levels[5],
    nap = levels[20],
    night = levels[22]
  assert.equal(solution(chasm)[0].after.kids.length, 2)
  assert.match(openingTip(chasm, 1), /두 마리/)
  const [a, b] = solution(nap)
  assert.ok(a.after.awake && !a.after.kids.includes(nap.sleep) && b.after.kids.includes(nap.sleep))
  assert.match(openingTip(nap, 1), /돌아올/)
  const [x, y] = solution(night)
  assert.ok(!x.after.awake && y.after.awake)
  assert.match(openingTip(night, 1), /두 번째/)
})
