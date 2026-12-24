import { levels, solution } from '../src/levels.js'
import { startState, stars } from '../src/physics.js'
import { dist } from '../src/math.js'
import { assist } from '../src/input.js'
function next(l, ps, precise) {
  let from = startState(l),
    arr = []
  for (let i = 0; i < ps.length && !from.done; i++) {
    let shot = ps[i]
    let aim = { ...shot.aim }
    if (!precise) aim.angle = Math.round(aim.angle * 150) / 150
    if (!precise) aim.power = Math.round(aim.power * 120) / 120
    let p = assist(l, from, aim)
    arr.push(p)
    from = p.after
  }
  return arr
}
for (let L of levels) {
  let p = solution(L)
  const a = next(L, p, true),
    b = next(L, p, false)
  console.log(
    L.id + 1,
    [p, a, b].map((path) => stars(L, path.at(-1).after)),
    'deviations',
    a.map((s, i) => dist(s.after, p[i].after).toFixed(2)).join(),
    b.map((s, i) => dist(s.after, p[i].after).toFixed(2)).join(),
  )
}
