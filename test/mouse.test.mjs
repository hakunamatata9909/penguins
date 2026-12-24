import test from 'node:test'
import assert from 'node:assert/strict'
import { Input, deltaAim, hintDelta, aimLength } from '../src/input.js'
import { levels, solution } from '../src/levels.js'
import { startState, stars, launch } from '../src/physics.js'
import { wrap } from '../src/math.js'
import { camera } from './projection.mjs'

const sizes = [
  [320, 568],
  [390, 844],
  [568, 320],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
]
test('the projected glide points exactly away from the pull, even at the far edge of the ice', () => {
  for (const [width, height] of sizes) {
    const w = camera({ width, height })
    for (const s of [
      { x: 0, z: 0 },
      { x: 4.85, z: -5.5 },
      { x: -4.21, z: 6.39 },
    ]) {
      const p = w.sample(s.x, s.z)
      for (let i = 0; i < 32; i++) {
        const dx = Math.cos((i * Math.PI) / 16),
          dy = Math.sin((i * Math.PI) / 16)
        let prev = 0
        for (const dist of [13, 37, 76, 119, 184, 264, 374]) {
          const a = deltaAim(w, s, dx * dist, dy * dist)
          const q = w.sample(s.x + Math.sin(a.angle), s.z - Math.cos(a.angle))
          const angle = Math.atan2(q.y - p.y, q.x - p.x)
          assert.ok(Math.abs(wrap(angle - Math.atan2(-dy, -dx))) < 1e-9)
          assert.ok(a.power >= prev && a.power <= 1)
          prev = a.power
        }
        assert.equal(prev, 1)
      }
    }
  }
})

test('the same slingshot guide restores all 69 authored moves and all objectives in both orientations', () => {
  for (const [width, height] of sizes) {
    const w = camera({ width, height })
    let count = 0
    for (const L of levels) {
      let s = startState(L)
      for (const step of solution(L)) {
        const v = hintDelta(w, s, step.aim)
        const a = deltaAim(w, s, v.x, v.y)
        assert.ok(Math.abs(wrap(a.angle - step.aim.angle)) < 1e-8)
        assert.ok(Math.abs(a.power - step.aim.power) < 1e-8)
        s = launch(L, s, a).after
        count++
      }
      assert.equal(stars(L, s), 3, L.name)
    }
    assert.equal(count, 69)
  }
})

test('full power chimes once per pull, including a retreat and return to full strength', () => {
  const world = camera({ width: 1366, height: 768 }),
    state = startState(levels[0])
  const input = Object.create(Input.prototype)
  const sounds = []
  input.app = {
    world,
    state,
    canAim: () => true,
    aim: (aim) => {
      input.app.preview = { aim }
    },
    sound: { play: (s) => sounds.push(s) },
  }
  input.canvas = { hasPointerCapture: () => false }
  input.id = 12
  input.keys = new Set()
  input.origin = { x: 550, y: 400, charged: false }
  const at = (factor) => ({ pointerId: 12, clientX: 550 - aimLength(world) * factor, clientY: 400 })
  for (const k of [0.2, 0.7, 0.96]) input.move(at(k))
  assert.deepEqual(sounds, [])
  for (const k of [1, 1.1, 0.99, 1.2, 0.55, 1]) input.move(at(k))
  assert.deepEqual(sounds, ['charged'])
  input.up(at(0))
  assert.equal(input.app.preview, null)
  assert.equal(input.id, null)
})
