import { ease } from './math.js'

// The first three are the foreground family. Their tiny eyelid movements are
// offset even on the first visit. Each bird gets its own sequence, including
// an occasional quick second blink. Time is in seconds, independent of FPS.
export function eyelids(t, i) {
  const first = [1.48, 0.72, 2.43][i] ?? 0.5 + ((i * 1.317) % 2.9)
  if (t < first) return 1
  const cycle = [12.37, 10.83, 11.69][i] ?? 10.61 + Math.sin(i * 2.41)
  const phase = (t - first) % cycle
  const local =
    phase < cycle * 0.331 ? phase : phase < cycle * 0.719 ? phase - cycle * 0.331 : phase - cycle * 0.719
  const d =
    local > 0.31 && ((i % 3 === 1 && phase < cycle * 0.331) || (i % 3 === 2 && phase > cycle * 0.719))
      ? local - 0.328
      : local
  const u = d / (i === 0 ? 1.055 : 0.96 + 0.08 * Math.sin(i))
  if (u < 0 || u > 0.254) return 1
  const shut = 0.119
  return shut + (1 - shut) * (1 - ease(0, 0.078, u) + ease(0.134, 0.254, u))
}
