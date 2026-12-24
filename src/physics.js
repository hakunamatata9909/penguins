import { clamp, mix, roundDist, vLerp } from './math.js'

import { accomplished } from './objectives.js'
export const RINK = { w: 5.5, h: 7.72, r: 1.97 }
export const MAX = 13.8,
  STEP = 1 / 120,
  EXTRA = 0.47,
  PULL = 0.035,
  BODY = 0.54
export const CATCH = 1.03,
  NEST = 1.175,
  FISH = 0.794,
  GATE = 0.819,
  CURRENT = 0.81
export const ICE_RADIUS = 0.68
export const frozen = (rule, s) => Number(s[rule.need]) < rule.count
export const startState = (L) => ({
  x: L.start.x,
  z: L.start.z,
  kids: [],
  fish: false,
  awake: false,
  chain: 0,
  jets: 0,
  gates: 0,
  walls: 0,
  shortcut: false,
  roused: false,
  move: 0,
  done: false,
})
export const toAim = (s, target, extra = 0) => {
  let dx = target.x - s.x,
    dz = target.z - s.z
  return { angle: Math.atan2(dx, -dz), power: clamp((Math.hypot(dx, dz) - extra) / MAX, 0.015, 1) }
}
export const stars = (L, s) => (s.done ? 1 + Number(s.fish) + Number(accomplished(L, s)) : 0)
export const shotPoints = (L, s) =>
  s.kids.length * 100 + (s.fish ? 150 : 0) + (s.done ? 250 + (L.max - s.move) * 75 : 0)
export function outside(x, z, pad = BODY) {
  return roundDist(x, z, RINK.w, RINK.h, RINK.r) + pad
}
// The preview and the replay share the very same samples, in world units.
// We integrate distance under constant sliding friction. Boundary restitution
// and chick mass affect the remaining kinetic energy, rather than frame delta.
export function launch(L, from, aim, capture = true) {
  let { x, z, fish, awake } = from
  let justWoke = false
  const kids = from.kids.slice(),
    events = [],
    frames = [],
    visited = new Set()
  let gate = 0,
    turn = 0,
    angle = aim.angle,
    dx = Math.sin(angle),
    dz = -Math.cos(angle)
  // The lock state is derived from pickups, so an undo or a splash also
  // restores the ice. Fast hint searches run these same collisions.
  const ice = L.ice?.filter((rule) => frozen(rule, from)) || []
  const thaw = (need, value) => {
    for (let n = ice.length - 1; n >= 0; n--) {
      const rule = ice[n]
      if (rule.need !== need || value < rule.count) continue
      ice.splice(n, 1)
      if (capture) events.push({ type: 'thaw', i: rule.i, ...L.kids[rule.i], t, arc, joined: kids.length })
    }
  }
  // Spend a second distance budget along the exact same route, without the
  // chicks' push. It is for feedback only and never feeds back into motion.
  // A current can erase a lead, and a gate's jump is never sliding distance.
  let solo = clamp(aim.power) * MAX,
    soloArc = 0,
    e = solo * (1 + PULL * kids.length),
    arc = 0,
    t = 0,
    fail = '',
    done = false
  const send = (type, i = -1) => capture && events.push({ type, i, x, z, t, arc, joined: kids.length })
  const mark = (jump = 0) =>
    capture && frames.push({ x, z, t, arc, yaw: Math.atan2(dx, dz), jump, speed: Math.sqrt(e * 16) })
  function bounce(nx, nz, overlap, elastic, iceId = -1) {
    x += nx * (overlap + 0.0001)
    z += nz * (overlap + 0.0001)
    const dot = dx * nx + dz * nz
    if (dot < -0.00001) {
      dx -= 2 * dot * nx
      dz -= 2 * dot * nz
      e *= elastic
      solo *= elastic
      if (dot < -0.09) {
        turn++
        send('bounce', iceId)
      }
    }
  }
  mark()
  let steps = 0
  while (e > 0.000001 && !done && !fail && steps++ < 600) {
    let d = Math.min(e, Math.max(0.0015, (Math.sqrt(16 * e) - 4 * STEP) * STEP))
    x += d * dx
    z += d * dz
    if (solo > 0) {
      soloArc = arc + Math.min(d, solo)
      solo = Math.max(0, solo - d)
    }
    arc += d
    t += STEP
    e -= d
    let over = outside(x, z)
    if (over > 0) {
      let cx = clamp(x, -RINK.w + RINK.r, RINK.w - RINK.r)
      let cz = clamp(z, -RINK.h + RINK.r, RINK.h - RINK.r)
      let len = Math.hypot(x - cx, z - cz) || 1
      bounce((cx - x) / len, (cz - z) / len, over, 0.835)
    }
    for (const o of L.rocks) {
      let len = Math.hypot(o.x - x, o.z - z)
      if (len < o.r + BODY) bounce((x - o.x) / (len || 1), (z - o.z) / (len || 1), o.r + BODY - len, 0.867)
    }
    for (const { i } of ice) {
      const k = L.kids[i],
        vx = x - k.x,
        vz = z - k.z
      const len = Math.hypot(vx, vz)
      if (len < ICE_RADIUS + BODY) bounce(vx / (len || 1), vz / (len || 1), ICE_RADIUS + BODY - len, 0.867, i)
    }
    for (const o of L.holes) {
      if (Math.hypot(x - o.x, z - o.z) < o.r + 0.037) {
        fail = 'splash'
        send(fail)
        break
      }
    }
    if (!fail) {
      for (let i = 0; i < L.jets.length; i++) {
        const jet = L.jets[i]
        if (!visited.has(i) && Math.hypot(x - jet.x, z - jet.z) < CURRENT) {
          visited.add(i)
          x = jet.x
          z = jet.z
          dx = Math.sin(jet.dir)
          dz = -Math.cos(jet.dir)
          e = clamp(e + 3.48, 4.95, MAX)
          if (solo > 0) solo = clamp(solo + 3.48, 4.95, MAX)
          send('jet', i)
          thaw('jets', from.jets + visited.size)
        }
      }
      if (L.gates.length && gate < 1) {
        const slot = L.gates.findIndex((o) => Math.hypot(x - o.x, z - o.z) < GATE)
        if (slot >= 0) {
          const dest = L.gates[1 - slot]
          gate++
          mark()
          send('in', slot)
          t += 0.213
          x = dest.x
          z = dest.z
          e = Math.max(e, 1.5)
          if (solo > 0) solo = Math.max(solo, 1.5)
          send('out', 1 - slot)
          thaw('gates', from.gates + gate)
          mark(1)
        }
      }
      for (let j = 0; j < L.kids.length; j++) {
        const k = L.kids[j]
        let d = Math.hypot(x - k.x, z - k.z)
        if (L.sleep === j) {
          if (justWoke && d > CATCH + 0.093) justWoke = false
          if (!awake && d <= CATCH) {
            awake = true
            justWoke = true
            send('wake', j)
          }
          if (justWoke) continue
        }
        if (d <= CATCH && !kids.includes(j) && !ice.some((r) => r.i === j)) {
          kids.push(j)
          send('kid', j)
          e += EXTRA
        }
      }
      if (!fish && Math.hypot(L.fish.x - x, L.fish.z - z) < FISH) {
        fish = true
        send('fish')
        thaw('fish', 1)
      }
      if (kids.length === L.kids.length && Math.hypot(x - L.home.x, z - L.home.z) < NEST) {
        done = true
        send('home')
      }
    }
    mark()
  }
  const after = fail
    ? { ...from, move: from.move + 1 }
    : {
        x,
        z,
        kids,
        fish,
        awake,
        done,
        move: from.move + 1,
        chain: Math.max(from.chain, kids.length - from.kids.length),
        jets: from.jets + visited.size,
        gates: from.gates + gate,
        walls: from.walls + turn,
        shortcut: from.shortcut || !!(gate && visited.size),
        roused: from.roused || (!from.awake && awake && kids.includes(L.sleep)),
      }
  return { from, aim, after, events, frames, t, arc, fail, done, turn, soloArc }
}
export function sampleFrames(frames, key, n) {
  const last = frames.length - 1
  if (n <= frames[0][key]) return frames[0]
  if (n >= frames[last][key]) return frames[last]
  let lo = 0,
    hi = last
  while (hi - lo > 1) {
    let m = (lo + hi) >> 1
    if (frames[m][key] <= n) lo = m
    else hi = m
  }
  const a = frames[lo],
    b = frames[hi]
  if (b.jump === 1) return a
  const f = (n - a[key]) / (b[key] - a[key] || 1)
  return {
    ...vLerp(a, b, f),
    arc: mix(a.arc, b.arc, f),
    // Direction changes are instantaneous at a collision or current.
    // Never interpolate a reversal into the frame before impact.
    yaw: f < 1 ? a.yaw : b.yaw,
    speed: mix(a.speed, b.speed, f),
    t: mix(a.t, b.t, f),
  }
}
export const sampleShot = (path, t) => sampleFrames(path.frames, 't', t)
export const trailPoint = (path, d) => sampleFrames(path.frames, 'arc', d)
export function trailFrom(history, current = null) {
  let frames = [],
    total = 0
  for (const s of current ? [...history, current] : history) {
    if (s.fail && s !== current) continue
    for (const p of s.frames) frames.push({ ...p, arc: p.arc + total })
    total += s.arc
  }
  return frames
}
