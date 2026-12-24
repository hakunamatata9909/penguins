import { clamp } from './math.js'
import { outside } from './physics.js'

// The fork stays at the logical start. Shorten only the visible draw near
// scenery. A cramped start still offers the full range of shot powers.
export const MAX_DRAW = 1.92
export function drawDistance(L, from, yaw, power) {
  const x = -Math.sin(yaw),
    z = -Math.cos(yaw)
  // A ray intersection pops from full draw to almost zero when it just
  // grazes an obstacle. Bound travel with a continuous clearance instead.
  let limit = MAX_DRAW
  for (let d = 0.36; d < limit; d += 0.12) {
    const px = from.x + x * d,
      pz = from.z + z * d
    let gap = -outside(px, pz, 0.64)
    const avoid = (o, r) => {
      const dist = Math.hypot(px - o.x, pz - o.z)
      if (dist - r >= gap) return
      // Allow a bird already touching an object to draw away from it.
      gap = Math.min(gap, dist - Math.min(r, Math.hypot(from.x - o.x, from.z - o.z) - 0.09))
    }
    for (const o of L.rocks) avoid(o, o.r + 0.66)
    for (const o of L.holes) avoid(o, o.r + 0.52)
    for (let i = 0; i < L.kids.length; i++) if (!from.kids.includes(i)) avoid(L.kids[i], 1.16)
    avoid(L.home, 1.35)
    limit = Math.min(limit, d + gap + 2.5 * Math.max(0, gap))
  }
  return Math.max(0.18, limit) * clamp(power)
}

// Negative shot time is the acceleration from rest to the fork. Match the
// velocity of the first glide sample at t=0. No collisions during this arc.
export const springTime = (draw, speed) => Math.min(0.148, (1.4 * draw) / speed)
export function remainingDraw(draw, speed, duration, t) {
  if (t >= 0 || !duration) return 0
  const u = clamp(1 + t / duration)
  return (1 - u) * (draw * (1 + u - 2 * u * u) + speed * duration * u * u)
}
