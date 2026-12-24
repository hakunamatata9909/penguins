import { setup } from './session.mjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'

const size = process.env.SIZE || '1200x750',
  fps = 30
const movie = process.argv.includes('movie')
const out = process.env.LABEL || 'portrait'
const { p, goto, snap, finish } = await setup({ size, dpr: Number(process.env.DPR || 1.25) })
const times = [0.3, 0.82, 1.17, 1.6, 2.53, 3.38, 4.44]
try {
  await goto()
  if (movie) await fs.mkdir('../visuals/' + out, { recursive: true })
  // Stop only the test build's UI loop for a deterministic, frame-by-frame render.
  await p.evaluate(() => {
    if (!window.a) throw Error('Use the dev build for this check.')
    window.requestAnimationFrame = () => 0
  })
  await p.waitForTimeout(170)
  await p.evaluate(() => {
    a.home()
    a.view.clock = 0
    a.view.since = 0
    document.getAnimations().forEach((x) => x.cancel())
  })
  if (process.env.LOW)
    await p.evaluate(() => {
      a.handle('quality-low')
      a.hide()
    })
  if (process.env.HIDE_UI) await p.locator('#ui').evaluate((el) => (el.style.visibility = 'hidden'))
  let time = 0,
    i = 0
  const draw = async (sec) => {
    const intervals = await p.evaluate(
      ([sec, prev]) => {
        for (let tt = prev; tt < sec - 1e-7; tt += 1 / 60) a.view.tick(Math.min(1 / 60, sec - tt))
        a.view.draw()
        return a.view.birds.map((b) => Number(b.u.gaze.value.z.toFixed(4)))
      },
      [sec, time],
    )
    time = sec
    return intervals
  }
  if (movie) {
    const duration = Number(process.env.SECONDS || 6)
    for (i = 0; i < fps * duration; i++) {
      const values = await draw(i / fps)
      await snap(out + '/' + String(i).padStart(4, '0'))
      if (!(i % 30)) console.log((i / fps).toFixed(2), values)
    }
  } else {
    for (const t of times) {
      const levels = await draw(t)
      console.log(t, levels)
      await snap(out + '-' + ++i)
      const closed = levels.map((v, j) => (v < 0.13 ? j : -1)).filter((j) => j >= 0)
      if (i < 6) assert.deepEqual(closed, [[], [1], [1], [0], [2]][i - 1])
    }
  }
} finally {
  await finish()
}
