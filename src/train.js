import { clamp, ease, mix } from './math.js'
import { RINK, sampleFrames } from './physics.js'

// This is secondary motion only. The adult still follows the 120 Hz shot
// exactly, and the children's poses never affect a catch or a saved shot.
const spacing = 1.158
const gap = (i) => 1.684 + i * spacing

export function trainTrace(L, history, active = null) {
  const joins = [],
    gates = []
  let base = 0,
    floor = 0
  for (const s of active ? [...history, active] : history) {
    if (s.fail && s !== active) continue
    for (let e of s.events) {
      if (e.type === 'out') {
        floor = base + e.arc
        gates.push(floor)
      }
      if (e.type !== 'kid') continue
      const k = L.kids[e.i]
      const yaw = sampleFrames(s.frames, 'arc', e.arc).yaw
      const x = Math.cos(yaw),
        z = -Math.sin(yaw)
      const side = (k.x - e.x) * x + (k.z - e.z) * z
      const bias = Math.abs(side) > 0.18 ? side : -(k.x * x + k.z * z)
      const pick = Math.abs(bias) > 0.1 ? Math.sign(bias) : e.joined % 2 ? 1 : -1
      joins[e.i] = { floor, x: pick * x, z: pick * z }
    }
    base += s.arc
  }
  return { joins, gates }
}

// At a tight U-turn the same stretch of ice appears twice in the route.
// Fan the train sideways to pass the oncoming bird, keeping the side it
// picked on the last frame. Relax back to the trail as the gap opens.
function separate(p, earlier, L, last, dt) {
  const originalX = p.x,
    originalZ = p.z
  const u = Math.cos(p.yaw),
    v = -Math.sin(p.yaw)
  if (last && Math.abs(last.arc - p.arc) < 1.6 && last.gate === p.gate) {
    const retain = Math.exp(-dt * 17)
    p.x += last.dx * retain
    p.z += last.dz * retain
  }
  const avoid = (b, r) => {
    const x = p.x - b.x,
      z = p.z - b.z
    const len = Math.hypot(x, z)
    if (len >= r) return
    // Bias the correction across the trail instead of pushing a follower
    // backwards along it until it snaps through the lead bird.
    const side = x * u + z * v
    const sign = Math.abs(side) > 0.11 ? Math.sign(side) : p.side
    const weight = Math.max(0, 0.58 - Math.abs(side)) * sign
    const ax = x + u * weight,
      az = z + v * weight
    const scale = r / (Math.hypot(ax, az) || 1)
    p.x = b.x + ax * scale
    p.z = b.z + az * scale
  }
  const clear = (b, r) => {
    const x = p.x - b.x,
      z = p.z - b.z,
      d = Math.hypot(x, z)
    if (d >= r || d < 0.001) return
    p.x = b.x + (x * r) / d
    p.z = b.z + (z * r) / d
  }
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < earlier.length; j++) avoid(earlier[j], j === 0 ? 1.18 : 0.855)
    for (let o of L.rocks) clear(o, o.r + 0.36)
    for (let o of L.holes) clear(o, o.r + 0.184)
    const x = clamp(p.x, -RINK.w + RINK.r, RINK.w - RINK.r)
    const z = clamp(p.z, -RINK.h + RINK.r, RINK.h - RINK.r)
    clearInside(p, x, z, RINK.r - 0.482)
  }
  // Keep a correction on the same side of a rock between frames. A gust
  // snaps the adult to the centre of its pad, but the line glides into it.
  if (last && last.gate === p.gate) {
    clearInside(p, last.x, last.z, dt * (p.f < 1 ? 24 : 18.5))
  }
  for (let iteration = 0; iteration < 4; iteration++) {
    for (let j = 0; j < earlier.length; j++) clear(earlier[j], j === 0 ? 1.014 : 0.711)
    for (let o of L.rocks) clear(o, o.r + 0.234)
    for (let o of L.holes) clear(o, o.r + 0.107)
    const x = clamp(p.x, -RINK.w + RINK.r, RINK.w - RINK.r)
    const z = clamp(p.z, -RINK.h + RINK.r, RINK.h - RINK.r)
    clearInside(p, x, z, RINK.r - 0.409)
  }
  p.dx = p.x - originalX
  p.dz = p.z - originalZ
}
function clearInside(p, x, z, r) {
  const d = Math.hypot(p.x - x, p.z - z)
  if (d <= r) return
  p.x = x + ((p.x - x) * r) / d
  p.z = z + ((p.z - z) * r) / d
}

export function followers(L, head, order, line, trail, route, last, elapsed, dt, motion) {
  const placed = [head],
    targets = []
  for (let index = 0; index < order.length; index++) {
    const id = order[index],
      k = L.kids[id],
      join = route.joins[id]
    // A newly collected bird lives on the exit side of its last gate.
    // Never tow it backwards through open space to the entrance.
    const arc = Math.max(join.floor, trail - gap(index))
    const anchor = sampleFrames(line, 'arc', arc)
    const f = ease(0, 0.306 + 0.032 * index, elapsed(id))
    const leap = Math.sin(f * Math.PI)
    const arcOut = leap * (0.94 + 0.064 * index)
    const yaw = anchor.yaw
    let fade = 1,
      gate = 0
    for (let at of route.gates) {
      if (at <= arc) gate++
      if (at > join.floor && motion) fade = Math.min(fade, ease(0.04, 0.73, Math.abs(at - arc)))
    }
    const p = {
      x: mix(k.x, anchor.x, f) + join.x * arcOut,
      z: mix(k.z, anchor.z, f) + join.z * arcOut,
      side: join.x * Math.cos(yaw) - join.z * Math.sin(yaw) >= 0 ? 1 : -1,
      yaw,
      arc,
      gate,
      f,
      leap,
      fade,
    }
    separate(p, placed, L, last[id], dt)
    targets[id] = p
    placed.push(p)
  }
  return targets
}
