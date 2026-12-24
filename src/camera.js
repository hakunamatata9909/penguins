import { clamp } from './math.js'
// Keep the same ice sheet, collision coordinates and save data in both layouts.
// The camera walks 90 degrees around the course in a wide window.
export function lens(aspect, height = 800) {
  const wide = aspect >= 1.037
  // Preserve the HUD gutters when the game is embedded in a short or
  // nearly square viewport. A short window needs more room at the top.
  const short = wide ? clamp((435 - height) / 123) : clamp((634 - height) / 276)
  const half = wide ? Math.max(6.374, 8.87 / aspect) : Math.max(9.19, 6.157 / aspect)
  return {
    wide,
    yaw: wide ? Math.PI / 2 : 0,
    half: half * (1 + short * (wide ? 0.111 : 0.15)),
    tilt: wide
      ? clamp(0.895 + (1.5 - aspect) * 0.37, 0.866, 1.115)
      : clamp(0.977 + (0.657 - aspect) * 0.852, 0.936, 1.19),
    dist: 36,
    base: (wide ? 0.393 : 0.628) - short * (wide ? 0.326 : 0.319),
    centerY: 0.36,
  }
}
