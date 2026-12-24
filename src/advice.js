import { clamp, wrap } from './math.js'
import { assist, hintDelta } from './input.js'

// A new attempt can use one tactical clue before the player decides to
// ask for a route. Keep it valid after a 90-degree camera turn.
const nudges = {
  5: '첫 미끄럼에 둘만 데려가 봐.',
  6: '먼저 둘, 다시 둘을 한 줄로 모아 봐.',
  7: '짧게 당겨 가까운 두 마리부터 모아 봐.',
  8: '첫 바람을 탄 뒤 어디서 멈출까?',
  9: '첫 바람을 타고 둘을 모아 봐.',
  10: '먼저 한 마리, 그다음엔 세 마리!',
  12: '첫 바람으로 세 마리를 모아 봐.',
  13: '가까운 문보다 물고기를 먼저 찾아 봐.',
  14: '같은 문을 반대쪽에서도 타 봐.',
  15: '마지막엔 문 밖에서 한 번 튕겨 봐.',
  17: '문 너머 두 번째 바람까지 이어 가 봐.',
  18: '한 번에 넷을 모으고 끝에선 튕겨 봐.',
  19: '둘을 데리고 튕겨서 셋째를 만나 봐.',
  22: '한 번에 바람을 세 번 타 봐.',
  23: '문을 지나고 나서 바람을 타 봐.',
  24: '바람, 빛의 문, 마지막에 한 번 튕기기!',
  25: '잠을 깨운 뒤 돌아올 때 데려가 봐.',
  27: '바람 두 개를 타고 아기에게 돌아와!',
  28: '잠든 아기는 두 번째에 깨워 봐.',
  29: '첫 미끄럼에 문을 지나 바람을 타 봐.',
  30: '먼저 둘, 그다음엔 셋을 모아 봐.',
}
export function openingTip(L, tries) {
  return (tries > 0 && nudges[L.key]) || L.tip || ''
}

// Review a single stroke only on a miss or rewind. All suggested corrections
// are tried with exactly the controls and physics that the player will use.
// Never offer a "better" shot that drops a chick or loses a collected fish.
function improvement(L, old, next) {
  if (next.fail) return 0
  const a = old.after,
    b = next.after
  if ((a.fish && !b.fish) || (a.awake && !b.awake) || a.kids.some((i) => !b.kids.includes(i))) return 0
  if (b.done) return 5
  if (b.move >= L.max) return 0
  if (b.kids.length > a.kids.length) return 4
  if (b.awake && !a.awake) return 3
  if (b.fish && !a.fish) return 2
  return old.fail ? 1 : 0
}
export function reviewShot(L, path, simulate = assist) {
  if (!path || path.done) return null
  const { angle, power } = path.aim
  let score = 0,
    tryAim = null
  // Check the neighbouring gestures too, so small rounding or finger drift
  // doesn't immediately turn a recommended shot back into a miss.
  function consider(aim, cost, angular) {
    const next = simulate(L, path.from, aim)
    const value = improvement(L, path, next)
    if (!value || value - cost <= score) return
    const margin = angular ? 0.018 : 0.011
    const prop = angular ? 'angle' : 'power'
    for (const side of [-1, 1]) {
      const near = { ...aim, [prop]: aim[prop] + side * margin }
      near.power = clamp(near.power, 0.04, 1)
      if (improvement(L, path, simulate(L, path.from, near)) < value) return
    }
    score = value - cost
    tryAim = aim
  }
  for (const k of [1, -1]) {
    for (const n of [5, 9, 14, 20, 27, 35]) {
      const test = Math.round(100 * power) + k * n
      if (test >= 7 && test <= 100) consider({ angle, power: test / 100 }, n / 70, false)
    }
    for (const n of [4, 7, 11, 16, 22, 30]) {
      consider({ angle: angle + (k * n * Math.PI) / 180, power }, n / 54 + 0.06, true)
    }
  }
  return { path, tryAim }
}

export function adviceText(world, review) {
  const { path, tryAim } = review
  const old = Math.round(path.aim.power * 100)
  const before = path.fail ? '풍덩! ' : '방금 ' + old + '% · '
  if (!tryAim) return path.fail ? '풍덩! 빠지기 전 위치에서 다시 출발해.' : '직전 경로 · 세기 ' + old + '%'
  const power = Math.round(tryAim.power * 100)
  if (power !== old) return before + (power > old ? '더 길게, ' : '더 짧게, ') + power + '%로 당겨 봐.'
  const a = hintDelta(world, path.from, path.aim),
    b = hintDelta(world, path.from, tryAim)
  const dx = b.x - a.x,
    dy = b.y - a.y
  const side = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? '왼쪽으로' : '오른쪽으로') : dy < 0 ? '위로' : '아래로'
  const turn = Math.abs(wrap(tryAim.angle - path.aim.angle)) < 0.2 ? '살짝 ' : ''
  return before + side + ' ' + turn + '당겨 봐.'
}
