import assert from 'node:assert/strict'
import test from 'node:test'
import { levels, solution } from '../src/levels.js'
import { drawDistance, springTime, remainingDraw, MAX_DRAW } from '../src/sling-motion.js'
import { startState } from '../src/physics.js'

test('tension scales the visual draw continuously, stopping at full power near barriers as well as on open ice', () => {
  const L = levels[0],
    s = startState(L)
  assert.equal(drawDistance(L, s, Math.PI, 1), MAX_DRAW)
  assert.equal(drawDistance(L, s, Math.PI, 0), 0)
  assert.equal(drawDistance(L, s, Math.PI, 0.5), MAX_DRAW / 2)
  for (const type of ['rocks', 'holes']) {
    const obstructed = { ...L, [type]: [{ x: 0, z: s.z + 1.8, r: 0.6 }] }
    const full = drawDistance(obstructed, s, Math.PI, 1)
    assert.ok(full > 0 && full < 0.85)
    assert.equal(drawDistance(obstructed, s, Math.PI, 50), full)
  }
  assert.ok(drawDistance(L, { ...s, z: 6.8 }, Math.PI, 1) < 0.48)
  for (const course of levels)
    for (const { from } of solution(course)) {
      let prev = drawDistance(course, from, 0, 1)
      for (let deg = 1; deg <= 360; deg++) {
        const yaw = (deg * Math.PI) / 180,
          d = drawDistance(course, from, yaw, 1)
        assert.ok(d > 0 && d <= MAX_DRAW)
        assert.ok(Math.abs(d - prev) < 0.12, course.name + ' at ' + deg)
        assert.equal(drawDistance(course, from, yaw, 3), d)
        prev = d
      }
    }
})

test('the return stroke accelerates from rest and meets each original glide at its start and speed', () => {
  for (const L of levels)
    for (const path of solution(L)) {
      const { yaw, speed } = path.frames[0]
      const d = drawDistance(L, path.from, yaw, path.aim.power)
      const interval = springTime(d, speed)
      const draw = (t) => remainingDraw(d, speed, interval, t)
      assert.ok(interval > 0 && interval <= 0.148)
      assert.equal(draw(-interval), d)
      let prev = d
      for (let i = 1; i <= 80; i++) {
        const q = draw((-interval * (80 - i)) / 80)
        assert.ok(q >= 0 && q < prev)
        prev = q
      }
      const h = interval * 1e-6
      assert.ok((d - draw(-interval + h)) / h < 0.0001)
      assert.ok(Math.abs(draw(-h) / h - speed) < 0.0001)
      assert.equal(draw(0), 0)
      assert.equal(draw(5), 0)
    }
})
