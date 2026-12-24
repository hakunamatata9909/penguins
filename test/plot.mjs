import { levels, solution } from '../src/levels.js'
import { trailPoint, MAX } from '../src/physics.js'

function describe(shots) {
  for (let s of shots) {
    let q = []
    for (let n = 0; n <= s.arc + 0.01; n += 1.5) {
      let p = trailPoint(s, n)
      q.push([+p.x.toFixed(2), +p.z.toFixed(2)])
    }
    let a = s.after
    console.log(
      ((s.aim.angle * 180) / Math.PI).toFixed(2),
      (s.aim.power * MAX * (1 + 0.035 * s.from.kids.length)).toFixed(2),
      s.events.map((e) => e.type + (e.i === -1 ? '' : e.i)).join('+'),
      a.x.toFixed(2),
      a.z.toFixed(2),
    )
    console.log(JSON.stringify(q))
  }
}
for (let n of process.argv.slice(2)) describe(solution(levels[Number(n) - 1]))
