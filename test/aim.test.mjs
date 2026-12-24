import test from 'node:test'
import assert from 'node:assert/strict'
import { Input, deltaAim, aimLength, assist } from '../src/input.js'
import { startState, launch, stars } from '../src/physics.js'
import { levels } from '../src/levels.js'
import { dist } from '../src/math.js'

const first = levels[0]
const start = startState(first)

test('moving one pixel across the former snap boundary keeps the same rescue and direction', () => {
  const a = [6, 7].map((dx) => {
    const aim = { angle: Math.atan2(dx, 90), power: 0.54 }
    const shot = assist(first, start, aim)
    assert.equal(shot.after.kids.length, 2)
    assert.equal(shot.aim.angle, aim.angle)
    return shot.after
  })
  assert.ok(dist(a[0], a[1]) < 0.12)
})

test('the first demonstration makes it home with the chicks, but falls short without their push', () => {
  const aim = { angle: 0, power: 0.66 }
  const family = launch(first, start, aim)
  assert.equal(stars(first, family.after), 3)
  const solo = launch({ ...first, kids: [] }, start, aim)
  assert.equal(solo.done, false)
  assert.ok(Math.abs(family.soloArc - solo.arc) < 1e-6)
  assert.ok(family.arc - family.soloArc > 0.5)
  assert.equal(launch({ ...first, kids: first.kids.slice(1) }, start, aim).done, false)
  assert.deepEqual(
    family.events.filter((e) => e.type === 'kid').map((e) => e.joined),
    [1, 2],
  )
})

test('a full left pull has one rebound and stops behind the penguin', () => {
  const world = {
    width: 390,
    height: 844,
    sample: (x, z) => ({ x: x + 195, y: z + 420 }),
    ground: (x, y) => ({ x: x - 195, z: y - 420 }),
  }
  const at = (dx) => assist(first, start, deltaAim(world, start, dx, 0))
  const shot = at(-210)
  assert.equal(shot.turn, 1)
  assert.ok(shot.after.x < start.x)
  assert.equal(shot.aim.power, 1)
  assert.deepEqual(shot.after, at(-aimLength(world)).after)
  assert.deepEqual(shot.after, at(-360).after)
})

test('release uses the visible path for tiny lift jitter, but returning to origin cancels', () => {
  const shot = launch(first, start, { angle: 0, power: 0.68 })
  const input = Object.create(Input.prototype)
  const fired = []
  input.canvas = { hasPointerCapture: () => false }
  input.keys = new Set()
  input.app = {
    world: { width: 390, height: 844, sample: () => ({ x: 80, y: 400 }), ground: (x, y) => ({ x, z: y }) },
    state: start,
    canAim: () => true,
    fire: (p) => fired.push(p),
  }
  for (const [x, y] of [
    [82, 519],
    [80, 400],
  ]) {
    input.id = 1
    input.origin = { x: 80, y: 400 }
    input.drag = { dx: 0, dy: 120, active: true }
    input.app.preview = shot
    input.present()
    input.up({ pointerType: 'touch', pointerId: 1, clientX: x, clientY: y })
    assert.equal(input.app.preview, null)
  }
  assert.equal(fired.length, 1)
  assert.equal(fired[0], shot)
})

test('touch rolls respect the last rendered sample without swallowing flicks or deliberate corrections', () => {
  const run = (points) => {
    const input = Object.create(Input.prototype)
    const world = {
      width: 390,
      height: 844,
      sample: (x, z) => ({ x: x + 195, y: z + 420 }),
      ground: (x, y) => ({ x: x - 195, z: y - 420 }),
    }
    let fired
    input.app = {
      world,
      state: start,
      canAim: () => true,
      aim: (v) => {
        input.app.preview = v
      },
      fire: (v) => {
        fired = v
      },
      tap() {},
    }
    input.id = 14
    input.origin = { x: 100, y: 200 }
    input.keys = new Set()
    input.canvas = { hasPointerCapture: () => false }
    for (const [x, y, op] of points) {
      const e = { clientX: 100 + x, clientY: 200 + y, pointerId: 14, pointerType: 'touch' }
      if (op === 'release') input.up(e)
      else {
        input.move(e)
        if (op === 'draw') input.present()
      }
    }
    return fired
  }
  const seen = [0, 70, 'draw']
  assert.equal(run([seen, [5, 70], [5, 70, 'release']]).angle, 0)
  assert.ok(run([seen, [5, 70, 'draw'], [5, 70, 'release']]).angle < -0.06)
  assert.ok(run([seen, [21, 70], [21, 70, 'release']]).angle < -0.28)
  assert.equal(run([seen, [3, -7, 'release']]), undefined)
  assert.equal(
    run([
      [0, -15, 'draw'],
      [0, -11, 'release'],
    ]),
    undefined,
  )
  assert.ok(Math.abs(run([[109, 0, 'release']]).angle + Math.PI / 2) < 1e-12)
})
