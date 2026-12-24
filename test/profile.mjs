import { setup } from './session.mjs'
const { p, goto, finish } = await setup({ size: process.env.SIZE || '1300x800', dpr: +process.env.DPR || 1 })
try {
  await goto()
  await p.evaluate(() => a.load(14))
  await p.waitForTimeout(1200)
  const groups = await p.evaluate(() => {
    const value = (o) =>
      o.geometry ? (o.geometry.index?.count || o.geometry.attributes.position.count) / 3 : 0
    return Object.fromEntries(
      ['actors', 'scenery', 'base', 'distant', 'overlay'].map((key) => {
        let parts = []
        w[key].traverse((o) => {
          if (value(o)) parts.push(Math.floor(value(o)))
        })
        return [key, [parts.reduce((s, x) => s + x, 0), parts.slice(0, 10)]]
      }),
    )
  })
  console.log('single pass geometry', groups)
  for (let quality of ['high', 'low']) {
    await p.evaluate((q) => a.handle('quality-' + q), quality)
    await p.evaluate(() => a.hide())
    await p.waitForTimeout(600)
    console.log(
      quality,
      await p.evaluate(async () => {
        let times = []
        let start = a.view.since,
          r = w.renderer
        while (a.view.since - start < 3) {
          const old = a.view.since
          await new Promise(requestAnimationFrame)
          if (old < a.view.since) times.push((a.view.since - old) * 1e3)
        }
        times.sort((a, b) => a - b)
        return {
          size: [w.canvas.width, w.canvas.height],
          frames: times.length,
          fps: times.length / (a.view.since - start),
          p95Ms: times[Math.floor(times.length * 0.95)],
          ...r.info.memory,
          ...r.info.render,
        }
      }),
    )
  }
} finally {
  await finish()
}
