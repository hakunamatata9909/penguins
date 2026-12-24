import { levels, solution } from '../src/levels.js'
import { dist } from '../src/math.js'
import { stars } from '../src/physics.js'
const f = (n) => n.toFixed(2)
for (let l of levels) {
  let path = solution(l),
    s = path.at(-1).after
  if (
    process.argv[2] &&
    !process.argv
      .slice(2)
      .map(Number)
      .includes(l.id + 1)
  )
    continue
  console.log(l.id + 1, l.name, '★', stars(l, s), 'k' + s.kids.length + '/' + l.kids.length, 'fish', +s.fish)
  for (let p of path) {
    let { after: a } = p
    console.log(
      '  ',
      f((p.aim.angle * 180) / Math.PI),
      f(p.aim.power),
      '=>',
      f(a.x),
      f(a.z),
      p.events.map((e) => e.type + (e.i >= 0 ? e.i : '')).join(' '),
    )
  }
  const all = [l.start, l.home, l.fish, ...l.kids, ...l.jets, ...l.gates, ...l.rocks, ...l.holes]
  const rad = (a) =>
    a.r ??
    (l.home === a ? 1.09 : l.fish === a ? 0.35 : l.gates.includes(a) || l.jets.includes(a) ? 0.84 : 0.54)
  for (let i = 1; i < all.length; i++)
    for (let j = 0; j < i; j++)
      if (dist(all[i], all[j]) < rad(all[i]) + rad(all[j]) + 0.1) console.log('  OVERLAP', all[i], all[j])
}
