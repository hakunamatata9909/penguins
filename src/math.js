export const TAU = Math.PI * 2
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, k) => a + (b - a) * k
export const ease = (a, b, t) => {
  const x = clamp((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}
export const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v))
export const mod = (a, b) => ((a % b) + b) % b
export function random(seed = 123) {
  let i = seed | 0
  return () => {
    i = (Math.imul(i, 1664525) + 1013904223) >>> 0
    return i / 4294967296
  }
}
export const hash = (str) =>
  [...str].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
export const pad = (n) => ('0' + n).slice(-2)
export const clockString = (s) => pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60))
export const roundDist = (x, z, w, h, r) => {
  const dx = Math.abs(x) - (w - r),
    dz = Math.abs(z) - (h - r)
  return Math.min(0, Math.max(dx, dz)) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) - r
}
export const v = (x, z) => ({ x, z })
export const dist = (a, b) => Math.hypot(b.x - a.x, b.z - a.z)
export const vLerp = (a, b, t) => v(mix(a.x, b.x, t), mix(a.z, b.z, t))
