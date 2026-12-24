import { setup } from './session.mjs'
const args = process.argv.slice(2)
const label = args.shift() || 'lab'
const size = args.shift() || '410x868'
const { p, goto, snap, click, finish } = await setup({ size, dpr: Number(process.env.DPR) || 1 })
// Local art direction helper, available only in --dev builds.
try {
  await goto()
  if (!(await p.evaluate(() => !!window.a))) throw Error('Build the development file for this test.')
  for (let tag of args) {
    const [act, num, j] = tag.split('-')
    await p.evaluate(
      ([act, num, j]) => {
        const a = window.a
        if (act === 'menu') {
          a.home()
          if (num && num !== 'home') a.handle(num)
        } else {
          a.load(+num - 1)
          if (act === 'intro') a.view.since = 0.17
          else a.view.since = 1.8
          if (act === 'stage' || act === 'intro') return
          if (act === 'pause') {
            a.open('pause')
            return
          }
          if (act === 'hint') {
            a.hint()
            return
          }
          a.hint()
          const route = a.hints
          for (let k = 0; k < route.length; k++) {
            const shot = route[k]
            if (act === 'aim' && k === +j) {
              a.aim(shot.aim)
              break
            }
            a.fire(shot)
            if (act === 'slide' && k === +j) {
              a.shotTime = shot.t * 0.31
              break
            }
            a.shotTime = shot.t + 0.01
            a.flow(0, 0)
            a.view.tick(0.26)
          }
        }
      },
      [act, num, j],
    )
    const time = act === 'slide' ? 166 : act === 'result' ? 2130 : act === 'family' ? 1170 : 580
    await p.waitForTimeout(time)
    await snap(label + '-' + tag)
    console.log(
      tag,
      await p.evaluate(() => [
        w.renderer.info.render.triangles,
        w.renderer.info.render.calls,
        Math.round(a.view.since * 100),
      ]),
    )
  }
} finally {
  await finish()
}
