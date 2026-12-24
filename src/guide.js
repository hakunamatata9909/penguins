import { BODY, RINK, EXTRA, PULL, MAX, launch, stars, frozen } from './physics.js'
import { clamp, dist } from './math.js'
import { accomplished } from './objectives.js'

const bearing = (s, t) => Math.atan2(t.x - s.x, s.z - t.z)
function targets(L, s) {
  return [
    L.home,
    ...L.kids.filter((_, i) => !s.kids.includes(i)),
    ...L.gates,
    ...L.jets,
    ...(s.fish ? [] : [L.fish]),
  ]
}
function banks(t) {
  const x = 2 * (RINK.w - BODY),
    z = 2 * (RINK.h - BODY)
  return [
    { x: x - t.x, z: t.z },
    { x: -x - t.x, z: t.z },
    { x: t.x, z: z - t.z },
    { x: t.x, z: -z - t.z },
  ]
}

// A small deterministic two-stroke search for players who ask for a hint
// partway through. Try a direct, assisted-by-current or banked finish;
// otherwise retain a few distinct landings for the last stroke. Simulations
// without frame capture run the very same collision loop as the playback.
export function recoverRoute(L, state, previous) {
  if (state.done || state.move >= L.max) return null
  let best = previous?.list,
    score = previous?.score || 0,
    budget = 1200
  const landings = []
  function consider(s, aim, first) {
    if (!budget) return
    budget--
    const trial = launch(L, s, aim, false)
    if (trial.fail) return
    const after = trial.after
    if (after.done) {
      const value = stars(L, after)
      if (value > score || (value === score && after.move < best.at(-1).after.move)) {
        score = value
        if (first) {
          const shot = launch(L, state, first)
          best = [shot, launch(L, shot.after, aim)]
        } else best = [launch(L, state, aim)]
      }
    } else if (after.move < L.max && !first) {
      const left = L.kids.filter((_, i) => !after.kids.includes(i))
      const close = left.length ? Math.min(...left.map((t) => dist(after, t))) : dist(after, L.home)
      const rating =
        after.kids.length * 4 +
        (L.ice || []).filter((rule) => !frozen(rule, after)).length * 1.6 +
        Number(after.fish) * 1.7 +
        Number(after.awake) * 2 +
        Number(accomplished(L, after)) -
        0.196 * close
      const old = landings.findIndex((p) => dist(p.after, after) < 0.69)
      if (old < 0) landings.push({ after, aim, rating })
      else if (landings[old].rating < rating) landings[old] = { after, aim, rating }
    }
    return after
  }
  function finish(s, first, wide) {
    const goals = targets(L, s)
    const bearings = [...goals, ...banks(L.home)].map((t) => bearing(s, t))
    // Aim through the paired exit at home in addition to aiming at the entry.
    for (const [i, entry] of L.gates.entries()) {
      const exit = L.gates[1 - i]
      bearings.push(bearing(exit, L.home))
      bearings.push(bearing(s, { x: entry.x + L.home.x - exit.x, z: entry.z + L.home.z - exit.z }))
    }
    for (const [i, k] of L.kids.entries()) {
      if (s.kids.includes(i)) continue
      const a = bearing(s, k),
        b = bearing(s, L.home)
      bearings.push(Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b)))
    }
    for (const delta of wide ? [0, 0.076, -0.076, 0.164, -0.164] : [0, 0.085, -0.085]) {
      for (let angle of bearings) {
        consider(s, { angle: angle + delta, power: 1 }, first)
        if (score === 3 || !budget) return
      }
    }
  }
  finish(state, null, state.move === L.max - 1)
  // A glancing collision may be the only way back from a bad landing.
  // Fill gaps between named targets only if this is the last available shot.
  if (state.move === L.max - 1 && !best) {
    for (let i = 0; i < 256 && !best; i++) consider(state, { angle: (i * Math.PI) / 128, power: 1 })
  }
  if (score === 3 || state.move === L.max - 1) return best || null
  const norm = MAX * (1 + state.kids.length * PULL)
  // Rejoin the designed line from a slightly displaced first landing.
  const [x, z, len] = L.route[state.move] || []
  if (x != null) {
    const angle = bearing(state, { x, z })
    const d = len ?? dist(state, { x, z })
    for (const da of [0, 0.055, -0.055, 0.11, -0.11]) {
      const probe = consider(state, { angle: angle + da, power: clamp(d / norm) })
      if (!probe || score === 3) continue
      const adjust = len ? 0 : (probe.kids.length - state.kids.length) * EXTRA
      for (const delta of [0, -0.58, 0.58]) {
        consider(state, { angle: angle + da, power: clamp((d - adjust + delta) / norm, 0.065, 1) })
      }
    }
    if (score === 3) return best
  }
  // Aim just across each object from either side, varying the landing
  // distance as well as the initial heading when two strokes remain.
  for (let t of targets(L, state)) {
    const angle = bearing(state, t)
    const d = dist(state, t)
    const check = consider(state, { angle, power: clamp(d / norm, 0.1, 1) })
    const extra = check ? (check.kids.length - state.kids.length) * EXTRA : 0
    for (let offset of [-extra, -0.93, 1.25, 3.62]) {
      if (offset === 0) continue
      consider(state, { angle, power: clamp((d + offset) / norm, 0.1, 1) })
    }
    for (const side of [-0.09, 0.09]) {
      for (const extra of [0, 2.2, 5.3, 10]) {
        consider(state, { angle: angle + side, power: clamp((d + extra) / norm, 0.08, 1) })
      }
    }
    if (score === 3) return best
  }
  landings.sort((a, b) => b.rating - a.rating)
  // Try the obvious finish from each promising landing before testing
  // additional angles from just the top few positions.
  for (const option of landings.slice(0, 24)) {
    for (const target of targets(L, option.after)) {
      consider(option.after, { angle: bearing(option.after, target), power: 1 }, option.aim)
      if (score === 3 || !budget) return best || null
    }
  }
  for (let option of landings) {
    finish(option.after, option.aim, false)
    if (score === 3 || !budget) break
  }
  if (!best) {
    // Bank into a new approach when the straight route is blocked. For
    // this fallback only, look for a simple finish from a broad fan.
    budget = 960
    for (let j = 0; j < 256 && budget > 0 && !best; j++) {
      const aim = { angle: j * 2.39996323, power: [1, 0.51, 0.73, 0.34][j % 4] }
      const mid = launch(L, state, aim, false)
      if (mid.fail) continue
      if (mid.done) {
        consider(state, aim)
        break
      }
      const left = L.kids.filter((k, i) => !mid.after.kids.includes(i))
      const dest = [L.home, ...left, ...L.jets, ...L.gates]
      for (const target of dest) {
        consider(mid.after, { angle: bearing(mid.after, target), power: 1 }, aim)
        if (best || !budget) break
      }
    }
  }
  return best || null
}
