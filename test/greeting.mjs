import { setup } from './session.mjs'
import assert from 'node:assert/strict'
const label = process.env.LABEL || 'greet'
const { p, goto, snap, finish } = await setup({ mobile: true, size: '390x844', dpr: 2 })
try {
  await goto()
  assert.ok(await p.evaluate(() => !!window.a), 'This is a development-build test.')
  await p.evaluate(() => {
    a.data.quality = 'high'
    window.requestAnimationFrame = () => 0
  })
  await p.waitForTimeout(166)
  for (const [width, height] of [
    [390, 844],
    [320, 320],
    [1280, 720],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    for (const i of [1, 2, 0]) {
      const pt = await p.evaluate((i) => {
        a.resize()
        a.view.clock = 2.754
        a.view.since = 2.754
        a.view.tick(0)
        a.view.draw()
        const b = w.birds.list[i].obj
        return w.sample(b.position.x, b.position.z, b.position.y + b.scale.y * (i ? 0.95 : 1.08))
      }, i)
      await p.touchscreen.tap(pt.x, pt.y)
      assert.equal(await p.evaluate(() => a.view.greeting.index), i)
      const response = await p.evaluate((i) => {
        for (let j = 0; j < 16; j++) a.view.tick(1 / 60)
        a.view.draw()
        return {
          replied: a.view.greeting.reply,
          hop: a.view.greeting.hop(a.view.clock, i),
          look: a.view.greeting.look,
        }
      }, i)
      assert.ok(response.hop > 0.91 && response.replied)
      if (i) assert.ok(i === 1 ? response.look < -0.7 : response.look > 0.7)
      if (i === 1 || width === 320) await snap(label + '-' + width + '-' + i)
      await p.evaluate(() => {
        for (let j = 0; j < 31; j++) a.view.tick(0.075)
        a.view.draw()
      })
    }
    console.log(width, height, 'individual touch replies OK')
  }
} finally {
  await finish()
}
