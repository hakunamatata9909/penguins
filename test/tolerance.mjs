import { levels, MAIN, solution } from '../src/levels.js'
import { launch } from '../src/physics.js'
import { MAX, EXTRA, toAim, startState, stars } from '../src/physics.js'
import { random, clamp, dist } from '../src/math.js'
import fs from 'node:fs'
// This is a motor-tolerance test around a *known* route, not a completion
// rate estimate. Commands are aimed afresh from where each shot landed.
const N = Number(process.argv[2] || 200)
const out = []
for (let L of levels) {
  const runs = []
  const golden = solution(L)
  for (const profile of [
    [1, 0.015],
    [2.5, 0.032],
    [4, 0.055],
  ]) {
    let roll = random(L.id * 579 + 81),
      win = 0,
      perfect = 0,
      seconds = 0,
      shots = 0
    for (let i = 0; i < N; i++) {
      let from = startState(L),
        time = 0
      for (let j = 0; j < L.route.length && !from.done; j++) {
        const [x, z, e] = L.route[j],
          ref = golden[j]
        let aim = toAim(from, { x, z })
        let extra = (ref.after.kids.length - ref.from.kids.length) * EXTRA
        let f = MAX * (1 + 0.035 * from.kids.length)
        aim.power = clamp((e ?? dist(from, { x, z }) - extra) / f + (roll() * 2 - 1) * profile[1], 0.04, 1)
        aim.angle += ((roll() * 2 - 1) * profile[0] * Math.PI) / 180
        const shot = launch(L, from, aim)
        time += shot.t / 1.135 + (shot.fail ? 0.4 : 0)
        shots++
        from = shot.after
      }
      if (from.done) win++
      if (stars(L, from) === 3) perfect++
      seconds += time
    }
    const pct = (n) => Math.round((100 * n) / N)
    runs.push({ w: pct(win), full: pct(perfect), s: seconds / N, m: shots / N })
  }
  out.push({ id: L.id + 1, name: L.name, runs })
  console.log(
    String(L.id + 1).padStart(2),
    runs.map((r) => ('' + r.w).padStart(3) + '/' + ('' + r.full).padStart(3)).join(' | '),
    L.name,
  )
}
for (let i = 0; i < 3; i++) {
  for (let [label, lo, hi] of [
    ['main', 0, MAIN],
    ['bonus', MAIN, levels.length],
  ]) {
    let range = out.slice(lo, hi),
      avg = (k) => Math.round(range.reduce((a, x) => a + x.runs[i][k], 0) / range.length)
    console.log('profile', i, label, 'win', avg('w'), 'all', avg('full'))
  }
}
if (process.argv[3]) fs.mkdirSync('../qa', { recursive: true })
if (process.argv[3]) fs.writeFileSync('../qa/' + process.argv[3] + '.json', JSON.stringify(out, null, 2))
