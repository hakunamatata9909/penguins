import assert from 'node:assert/strict'
import test from 'node:test'
import { levels } from '../src/levels.js'
import { launch, startState, sampleShot, trailPoint } from '../src/physics.js'
import { Input, deltaAim, pivot } from '../src/input.js'
import { camera } from './projection.mjs'

const stage = levels[9],
  from = startState(stage)
const w = camera({ width: 720, height: 1060 })

test('Typhoon: never face the return leg before the physical impact, even between frames', () => {
  const shot = launch(stage, from, deltaAim(w, from, 87, -252))
  const wall = shot.events[0]
  assert.equal(wall.type, 'bounce')
  assert.ok(wall.t > 0.1 && wall.t < 0.11)
  const initial = shot.frames[0].yaw
  const after = sampleShot(shot, wall.t).yaw
  assert.ok(Math.cos(initial - after) < -0.99)
  const next = trailPoint(shot, wall.arc + 1)
  assert.ok(Math.cos(Math.atan2(next.x - wall.x, next.z - wall.z) - after) > 0.99999)
  for (const t of [0, 0.03, 0.08, wall.t - 0.001, wall.t - 1e-8])
    assert.equal(sampleShot(shot, t).yaw, initial)
  assert.equal(sampleShot(shot, wall.t + 1e-8).yaw, after)
  assert.equal(shot.after.kids.length, 1)
  assert.equal(shot.after.walls, 1)
  assert.equal(shot.fail, '')
})

test('no early reversal when only tension changes, including a later jet', () => {
  for (const degrees of [0, 14, -14]) {
    const angle = Math.PI + (degrees * Math.PI) / 180
    for (let i = 1; i <= 100; i++) {
      const shot = launch(stage, from, { angle, power: i / 100 })
      const hit = shot.events[0]
      const yaw = shot.frames[0].yaw
      assert.ok(Math.cos(yaw + angle - Math.PI) > 0.999999)
      assert.equal(sampleShot(shot, (hit?.t ?? shot.t) - 1e-6).yaw, yaw)
      if (degrees === 0 && i === 80) assert.ok(shot.events.some((e) => e.type === 'jet'))
    }
  }
})

test('same absolute mouse endpoint gives the same shot across the pivot, including a final unpainted move', () => {
  const L = levels[0],
    state = startState(L)
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [844, 390],
    [720, 1060],
  ]) {
    const world = camera({ width, height })
    const center = pivot(world, state)
    const foot = world.sample(state.x, state.z)
    for (const dx of [-99, -1, 1, 99]) {
      let reference
      for (const offset of [-128, 0, 128]) {
        let result
        const input = Object.create(Input.prototype)
        input.keys = new Set()
        input.canvas = { hasPointerCapture: () => false }
        input.app = {
          world,
          state,
          canAim: () => true,
          aim: (a, direct) => {
            assert.equal(direct, true)
            input.app.preview = launch(L, state, a)
          },
          fire: (p) => {
            result = p
          },
        }
        input.origin = { ...center, pressX: center.x + offset, pressY: center.y }
        input.id = 1
        const at = (x) => ({
          pointerId: 1,
          pointerType: 'mouse',
          clientX: center.x + x,
          clientY: center.y + 41,
        })
        input.move(at(-dx))
        input.present()
        input.up(at(dx))
        const f = result.frames[1],
          step = world.sample(f.x, f.z)
        assert.ok((step.x - foot.x) * dx < 0)
        assert.ok(step.y < foot.y)
        reference ??= result.aim
        assert.deepEqual(result.aim, reference)
      }
    }
  }
})
