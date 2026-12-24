// A small, deliberately imperfect on-device pathfinder for level tuning.
// It considers targets it can currently see and a handful of extra bank shots.
// It knows nothing of level.route unless the simulated player requests the hint.
// The timing assumptions are scenarios, never a human playtest result.
import { credit, accomplished } from '../src/objectives.js'
import { levels, MAIN, solution } from '../src/levels.js'
import { random, clamp, dist } from '../src/math.js'
import { launch, startState, toAim, MAX } from '../src/physics.js'
import { drawDistance, springTime } from '../src/sling-motion.js'
import fs from 'node:fs'
const list = levels
const repeat = +process.argv[2] || 12
let roll = random(16397)
function choose(L, s, hard, previous = 0) {
  const fish = hard && !(previous & 2)
  const extra = hard && !(previous & 4)
  let kids = L.kids.filter((_, i) => !s.kids.includes(i))
  const goals = [...kids, ...L.jets, ...L.gates, L.home]
  if (fish && !s.fish) goals.push(L.fish)
  let list = [],
    curBest = -999,
    cur = null
  // Try direct coasts, a little extra follow-through, and one bank.
  for (let t of goals) {
    let a = toAim(s, t)
    list.push({ ...a, power: clamp((dist(s, t) - 0.44) / (MAX * (1 + s.kids.length * 0.035)), 0.05, 1) })
    list.push({ ...a, power: clamp(a.power + 0.07 + roll() * 0.52) })
    if (roll() < 0.5) list.push(toAim(s, { x: (t.x > 0 ? 9.92 : -9.92) - t.x, z: t.z }))
  }
  for (let aim of list) {
    const trial = launch(L, s, aim, false)
    let q = trial.after
    if (!trial.fail) {
      let left = L.kids.filter((_, i) => !q.kids.includes(i))
      if (fish && !q.fish) left.push(L.fish)
      let nav = left.length ? Math.min(...left.map((o) => dist(o, q))) : dist(q, L.home)
      let score =
        q.kids.length * 4 +
        (q.fish ? (fish ? 4.1 : 0.523) : 0) -
        0.135 * nav +
        Number(q.awake) * 2 +
        roll() * 0.94
      if (extra && accomplished(L, q)) score += 1.36
      if (q.done) score += 23
      if (!cur || score > curBest) {
        curBest = score
        cur = aim
      }
    }
  }
  cur ??= { angle: roll() * Math.PI * 2, power: 0.6 }
  return launch(L, s, {
    angle: cur.angle + (roll() - 0.5) * 0.043,
    power: clamp(cur.power + (roll() - 0.5) * 0.052, 0.05, 1),
  })
}
const route = (L) => solution(L)
function visit(L, hard, previous = 0) {
  const tryHint = hard ? 5 : 3
  let attempts = 0,
    shots = 0,
    duration = 0,
    last = 0
  while (attempts <= tryHint) {
    let s = startState(L)
    const hints = attempts === tryHint ? route(L) : null
    for (let i = 0; i < L.max && !s.done; i++) {
      const shot = hints ? hints[i] : choose(L, s, hard, previous)
      s = shot.after
      shots++
      const first = shot.frames[0]
      const windup = springTime(drawDistance(L, shot.from, first.yaw, shot.aim.power), first.speed)
      duration += (shot.t + windup) / 1.135 + (shot.fail ? 0.4 : 0)
    }
    attempts++
    previous |= credit(L, s)
    if ((s.done && !hard) || previous === 7)
      return { shots, duration, attempts, hint: !!hints, perfect: previous === 7, earned: previous }
  }
  throw Error('broken path ' + L.id)
}
let table = [],
  first = [],
  full = []
for (let run = 0; run < repeat; run++) {
  let a = [],
    b = []
  for (let L of list) {
    const main = L.id < MAIN
    let stage = visit(L, !main)
    if (main) a.push(stage)
    b.push(stage)
    let redo = !stage.perfect && main
    if (redo) b.push(visit(L, true, stage.earned))
    let i = (table[L.id] ??= { id: L.id + 1, name: L.name, attempts: 0, hints: 0, misses: 0, shots: 0 })
    i.attempts += stage.attempts / repeat
    i.hints += Number(stage.hint) / repeat
    i.misses += Number(redo) / repeat
    i.shots += stage.shots / repeat
  }
  function sum(rows) {
    return rows.reduce(
      (t, s) => ({
        inputs: t.inputs + s.shots,
        animation: t.animation + s.duration,
        attempts: t.attempts + s.attempts,
        transitions: t.transitions + 1.53 + 0.7,
        failures: t.failures + s.attempts - 1,
        hints: t.hints + Number(s.hint),
      }),
      { inputs: 0, animation: 0, attempts: 0, transitions: 0, failures: 0, hints: 0 },
    )
  }
  first.push(sum(a))
  full.push(sum(b))
}
const output = {}
for (let [name, group] of [
  ['main', first],
  ['full', full],
]) {
  const values = Object.fromEntries(
    Object.keys(group[0]).map((k) => [k, group.reduce((v, x) => v + x[k], 0) / repeat]),
  )
  output[name] = { ...values, timing: [] }
  console.log(name, values)
  for (let input of [3, 4, 5, 6, 7]) {
    const time = group.map(
      (x) =>
        x.inputs * input + x.animation + x.transitions + x.failures * 2.5 + x.attempts * 1.7 + x.hints * 5,
    )
    const mean = time.reduce((a, b) => a + b) / repeat
    time.sort((a, b) => a - b)
    output[name].timing.push({
      aim_s: input,
      mean_seconds: mean,
      median_seconds: time[Math.floor(repeat / 2)],
      p10: time[Math.floor(0.1 * repeat)],
      p90: time[Math.floor(0.9 * repeat)],
    })
    console.log('Aim', input + 's', 'Avg', (mean / 60).toFixed(2) + 'min')
  }
}
console.table(
  table.map((r) =>
    Object.fromEntries(Object.entries(r).map(([k, x]) => [k, typeof x === 'number' ? +x.toFixed(2) : x])),
  ),
)
if (process.argv[3]) fs.mkdirSync('../qa', { recursive: true })
if (process.argv[3])
  fs.writeFileSync('../qa/' + process.argv[3] + '.json', JSON.stringify({ repeat, output, table }, null, 2))
