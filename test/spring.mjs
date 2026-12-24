// Drive actual DOM pointer events against the instrumented local build.
import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { camera } from './projection.mjs'
import { pivot, hintDelta } from '../src/input.js'
import { levels } from '../src/levels.js'
import { MAX_DRAW } from '../src/sling-motion.js'

const mobile = process.argv.includes('mobile')
const label = process.env.LABEL || 'spring'
const { p, goto, click, finish, startDrag, move, endDrag, snap } = await setup({
  size: mobile ? '390x844' : '1366x768',
  mobile,
})
try {
  await goto()
  await click('start', 720)
  await p.evaluate(() => {
    if (!window.a) throw Error('Build with node build.mjs --dev and clear FINAL')
    window.requestAnimationFrame = () => 0
  })
  await p.waitForTimeout(140)
  const w = camera(p.viewportSize()),
    s = levels[0].start
  const pos = pivot(w, s)
  const v = hintDelta(w, s, { angle: 0, power: 1 })
  const frame = async (n = 1) =>
    p.evaluate((n) => {
      for (let i = 0; i < n; i++) {
        a.flow(1 / 60, 1 / 60)
        a.view.tick(1 / 60)
        a.input.present()
      }
      a.view.draw()
      const sling = a.view.fx.sling
      const mom = a.view.birds[0].obj.position
      const tip = sling.pouch.getWorldPosition(sling.pouch.position.clone())
      return {
        draw: mom.z - a.state.z,
        side: mom.x - a.state.x,
        grip: tip.z - mom.z,
        arms: sling.bands.map((b) => b.scale.z),
        anchor: sling.root.position.distanceTo({ x: a.state.x, y: 0, z: a.state.z }),
        visible: sling.root.visible,
        t: a.shotTime,
        power: a.preview?.aim.power,
        travelled: a.shot ? null : Math.hypot(a.input.drag?.dx ?? 0, a.input.drag?.dy ?? 0),
        events: a.eventIndex,
        preview: a.preview?.after,
        result: a.shot?.after,
      }
    }, n)
  await startDrag(pos.x, pos.y)
  const pull = async (k) => {
    await move(pos.x + k * v.x, pos.y + k * v.y)
    await p.waitForFunction(
      ([x, y]) => a.input.drag && Math.hypot(a.input.drag.dx - x, a.input.drag.dy - y) < 0.01,
      [k * v.x, k * v.y],
      { polling: 12, timeout: 2500 },
    )
    const q = await frame(5)
    assert.ok(q.visible && q.anchor === 0 && Math.abs(q.side) < 0.0001)
    assert.ok(Math.abs(q.grip - 0.78) < 0.0001)
    return q
  }
  const low = await pull(0.26)
  const mid = await pull(0.66)
  const full = await pull(1.02)
  const far = await pull(1.32)
  assert.ok(0 < low.draw && low.draw < mid.draw && mid.draw < full.draw)
  assert.ok(far.travelled > full.travelled + 30)
  assert.equal(far.power, 1)
  assert.ok(Math.abs(far.draw - MAX_DRAW) < 0.0001)
  assert.deepEqual(full.arms, far.arms)
  // Chromium transports subpixel pointer coordinates as floats.
  const { x, z, ...outcome } = full.preview
  const { x: fx, z: fz, ...other } = far.preview
  assert.deepEqual(outcome, other)
  assert.ok(Math.hypot(x - fx, z - fz) < 0.00001)
  assert.ok(Math.abs(full.draw - far.draw) < 1e-10)
  console.log('draw at 26%, 66%, beyond full twice', low.draw, mid.draw, full.draw, far.draw)
  console.log('pointer distances at cap', full.travelled, far.travelled, 'band lengths', far.arms)
  await snap(label + '-taut')
  // Relax a little, then launch through the fork.
  const final = await pull(0.66)
  await endDrag()
  await p.waitForFunction(() => !!a.shot, undefined, { polling: 12, timeout: 2500 })
  const trace = []
  for (let i = 1; i <= 20; i++) {
    const q = await frame()
    assert.deepEqual(q.result, final.preview)
    if (q.t < 0) {
      assert.ok(q.events === 0 && q.visible && q.draw > 0)
      assert.ok(Math.abs(q.grip - 0.78) < 0.0001)
    }
    assert.ok(q.draw < (trace.at(-1)?.draw ?? final.draw))
    if ([3, 6, 9].includes(i)) await snap(label + '-out-' + i)
    trace.push(q)
  }
  assert.ok(trace.filter((q) => q.t < 0).length >= 5)
  assert.ok(!trace.at(-1).visible)
  assert.ok(trace.at(-1).draw < 0)
  console.log(
    'launch 60 Hz, signed distance from fork',
    trace
      .slice(0, 12)
      .map((q) => q.draw.toFixed(3))
      .join(' '),
  )
  await frame(134)
  assert.equal(await p.evaluate(() => a.data.clears[0]), 7)
  console.log('OK tension cap, cradle alignment, departure, 3 stars')
} finally {
  await finish()
}
