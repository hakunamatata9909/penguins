import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { levels } from '../src/levels.js'
import { startState, launch } from '../src/physics.js'
import { pivot, deltaAim } from '../src/input.js'
import { camera } from './projection.mjs'

const mobile = process.argv.includes('mobile')
const label = process.env.LABEL || 'facing'
const { p, goto, click, startDrag, move, endDrag, finish, snap } = await setup({ size: '720x1060', mobile })
const w = camera(p.viewportSize()),
  s = startState(levels[9]),
  o = pivot(w, s)
const key = 'penguins-together.v1'
const dev = !process.env.FINAL
const frame = async (n = 1, dt = 1 / 60) =>
  p.evaluate(
    ([n, dt]) => {
      const active = []
      for (let i = 0; i < n; i++) {
        a.flow(dt, dt)
        a.view.tick(dt)
        a.input.present()
        const shot = a.preview ?? a.shot ?? a.hints?.[0]
        if (!shot) continue
        const yaw = a.view.birds[0].obj.rotation.y
        const hit = shot.events[0]
        const t = a.shot ? a.shotTime : 0
        const x = shot.frames[0]
        const f = shot.frames.find((f) => f.t >= t) ?? shot.frames.at(-1)
        const first = shot.frames.find((f) => f.t >= hit?.t)
        active.push({
          t,
          yaw,
          yaw0: x.yaw,
          heading: f.yaw,
          after: first?.yaw,
          power: shot.aim.power,
          turn: hit?.type,
          contact: hit?.t,
        })
      }
      a.view.draw()
      return active
    },
    [n, dt],
  )
try {
  await p.addInitScript((key) => {
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify({ v: 2, clears: Array(9).fill(7), continueId: 9, scarf: 1 }))
  }, key)
  await goto()
  await click('start', 820)
  assert.match(await p.locator('.stage-plate').innerText(), /태풍의 눈/)
  assert.equal(await p.evaluate(() => !!window.a), dev)
  if (dev) {
    await p.evaluate(() => {
      window.requestAnimationFrame = () => 0
    })
    await p.waitForTimeout(160)
    await startDrag(o.x, o.y)
    // Two immediate reversals with no time for a smoothing loop.
    for (const y of [110, -110, 100]) {
      await move(o.x, o.y + y)
      const [v] = await frame(1, 1 / 120)
      assert.ok(Math.cos(v.yaw - v.yaw0) > 0.99999)
    }
    await move(o.x, o.y)
    await endDrag()
    await frame(20)
    await p.keyboard.press('h')
    const [help] = await frame()
    assert.ok(Math.cos(help.yaw - help.yaw0) > 0.99999)
    await p.keyboard.press('h')
    await frame(25)
  }
  await startDrag(o.x, o.y)
  await move(o.x + 87, o.y - 252)
  if (dev) {
    const held = await frame(25)
    for (const v of held) {
      assert.equal(v.turn, 'bounce')
      assert.ok(Math.cos(v.yaw - v.yaw0) > 0.99999)
      assert.ok(Math.cos(v.yaw - v.after) < -0.99)
    }
    const marker = await p.evaluate(() => {
      const dots = a.view.fx.dots
      const modes = Array.from({ length: dots.count }, (_, j) => dots.d[2 * j + 1])
      const contact = a.preview.events[0]
      const outgoing = modes.findIndex((m) => m > 1.5)
      const head = a.preview.frames.find((f) => f.t >= contact.t)
      const x = dots.p[outgoing * 3] - contact.x
      const z = dots.p[outgoing * 3 + 2] - contact.z
      const sling = a.view.fx.sling
      const pin = sling.pin.getWorldPosition(sling.pin.position.clone())
      const screen = a.world.sample(pin.x, pin.z, pin.y)
      const pos = a.view.birds[0].obj.position
      const dx = pos.x - a.state.x,
        dz = pos.z - a.state.z
      const heading = a.preview.frames[0].yaw
      return [
        modes.some((m) => m < -5),
        Math.cos(Math.atan2(x, z) - head.yaw),
        screen.x,
        screen.y,
        Math.cos(Math.atan2(dx, dz) - heading),
        Math.hypot(dx, dz),
        sling.draw,
      ]
    })
    assert.ok(marker[0] && marker[1] > 0.9999, JSON.stringify(marker))
    assert.ok(Math.hypot(marker[2] - o.x, marker[3] - o.y) < 0.01, JSON.stringify(marker))
    assert.ok(marker[4] < -0.9999 && marker[5] > 0.15 && Math.abs(marker[5] - marker[6]) < 1e-6)
    console.log('OK instant aim, hint, tight reversal and outgoing marker', marker)
  } else await p.waitForTimeout(440)
  await p.locator('#pips.charged').waitFor()
  await p.screenshot({
    path: '../visuals/' + label + '-close.png',
    clip: { x: 42, y: 326, width: 415, height: 607 },
  })
  await snap(label + '-board')
  await endDrag()
  if (dev) {
    const trace = await frame(48, 1 / 120)
    assert.ok(trace.some((f) => f.t > f.contact))
    for (const f of trace) assert.ok(Math.cos(f.yaw - (f.t < f.contact ? f.yaw0 : f.after)) > 0.99999)
    await frame(160)
    console.log('OK heading through wall contact on 48 frames')
  }
  await p.locator('[data-act=undo]:enabled').waitFor()
  const moves = await p.evaluate((key) => JSON.parse(localStorage.getItem(key)).resume.moves, key)
  const shot = launch(levels[9], s, deltaAim(w, s, 87, -252))
  assert.equal(moves.length, 1)
  assert.ok(Math.abs(moves[0][0] - shot.aim.angle) < 1e-6 && moves[0][1] === 1)
  assert.equal(await p.locator('#kids').innerText(), '1/5')
  console.log('OK stage 10, same recorded shot, one chick, single move', moves[0])
} catch (e) {
  await snap(label + '-failed')
  throw e
} finally {
  await finish()
}
