// The first two stars are always for getting home and bringing the fish.
// A third objective changes how the same course plays on a second visit.
const special = {
  5: 'clean',
  6: 'bank',
  7: 'clean',
  9: 'gust2',
  10: 'crew3',
  11: 'gust2',
  12: 'gust3',
  17: 'relay',
  18: 'crew4',
  20: 'crew3',
  22: 'crew4',
  23: 'relay',
  24: 'bank2',
  25: 'clean',
  27: 'asleep',
  28: 'shortcut',
  29: 'warp2',
  30: 'crew3',
}
const iceGoal = { 8: 'clean', 13: 'clean', 14: 'clean', 15: 'bank' }
const goal = (L) => (L.ice?.length && iceGoal[L.key]) || special[L.key]
const names = {
  clean: '한 번도 안 튕기기',
  bank: '한 번 이상 튕기기',
  bank2: '두 번 이상 튕기기',
  crew3: '한 번에 3마리 구조',
  crew4: '한 번에 4마리 구조',
  gust2: '바람 2번 타기',
  gust3: '바람 3번 타기',
  relay: '바람과 문 모두 타기',
  warp2: '빛의 문 2번 타기',
  shortcut: '한 번에 바람과 문 타기',
  asleep: '한 번에 깨우고 구조',
}
// The full wording stays in the pause and result panels. Use compact
// equivalents in the three-column live display on smaller phones.
const compactGoals = {
  clean: '반사 없이 도착',
  bank: '1번 튕기기',
  bank2: '2번 튕기기',
  crew3: '한 번에 3마리',
  crew4: '한 번에 4마리',
  gust2: '바람 2번 타기',
  gust3: '바람 3번 타기',
  relay: '바람과 문 타기',
  warp2: '빛의 문 2번',
  shortcut: '한 수에 바람과 문',
  asleep: '한 수에 깨워 구조',
}
export const shortTask = (L) => compactGoals[goal(L)] || L.par + '번 안에 도착'
export const task = (L) => names[goal(L)] || L.par + '번 안에 도착'
export function accomplished(L, s) {
  switch (goal(L)) {
    case 'clean':
      return !s.walls
    case 'bank':
      return s.walls >= 1
    case 'bank2':
      return s.walls >= 2
    case 'crew3':
      return s.chain >= 3
    case 'crew4':
      return s.chain >= 4
    case 'gust2':
      return s.jets >= 2
    case 'gust3':
      return s.jets >= 3
    case 'relay':
      return s.jets > 0 && s.gates > 0
    case 'warp2':
      return s.gates >= 2
    case 'shortcut':
      return s.shortcut
    case 'asleep':
      return s.roused
    default:
      return s.move <= L.par
  }
}
export const credit = (L, s) => (s.done ? 1 + (s.fish ? 2 : 0) + (accomplished(L, s) ? 4 : 0) : 0)

// Star credit is only awarded at home. Track what is already secured on
// the way there, and warn if a planned rebound would spoil a clean run.
export function liveTask(L, s) {
  const kind = goal(L)
  const met = accomplished(L, s)
  const missed =
    (kind === 'asleep' && s.awake && !s.roused && !s.inFlight) ||
    (s.done && !met) ||
    (kind === 'clean' && s.walls > 0) ||
    (!kind && (s.move > L.par || (!s.done && !s.inFlight && s.move === L.par)))
  const ready = met && (s.done || (!!kind && kind !== 'clean'))
  let detail
  switch (kind) {
    case 'clean':
    case 'bank':
    case 'bank2':
      detail = '반사 ' + s.walls + '회'
      break
    case 'crew3':
    case 'crew4':
      detail = '최대 ' + s.chain + ' / ' + (kind === 'crew3' ? 3 : 4)
      break
    case 'gust2':
    case 'gust3':
      detail = '바람 ' + s.jets + '회'
      break
    case 'warp2':
      detail = '통과 ' + s.gates + '회'
      break
    case 'relay':
      detail = s.gates && s.jets ? '둘 다 통과' : s.jets ? '문 남음' : s.gates ? '바람 남음' : '0 / 2'
      break
    case 'asleep':
      detail = s.awake ? '깨어남' : '잠자는 중'
      break
    case 'shortcut':
      detail = '한 번에 연결'
      break
    default:
      detail = '발사 ' + s.move + '회'
  }
  return { detail, ready, missed, avoidBounce: kind === 'clean' }
}

// Map rows point to the reason to revisit. Previous stars stay valid even
// when the next attempt only earns the missing one.
export function remaining(L, mask) {
  if (!mask || mask === 7) return ''
  if (mask & 4) return '물고기 데려가기'
  return (mask & 2 ? '' : '물고기 · ') + task(L)
}

// While aiming, count the predicted state with the exact same rules as the
// award. For streaks, count only the best single glide, never the rescue total.
export function taskStatus(L, s, mask = 0) {
  const kind = goal(L)
  if (mask === 5) return { label: '물고기 데려가기', met: s.fish }
  let label = task(L)
  let met = !!(mask & 4) || accomplished(L, s)
  if (!kind || kind === 'clean') met = !!(mask & 4) || (s.done && met)
  const progress = (title, v, max) => title + ' ' + Math.min(v, max) + ' / ' + max
  if (!(mask & 4)) {
    switch (kind) {
      case 'bank2':
        label = progress('튕기기', s.walls, 2)
        break
      case 'gust2':
      case 'gust3':
        label = progress('바람 타기', s.jets, kind === 'gust2' ? 2 : 3)
        break
      case 'warp2':
        label = progress('빛의 문', s.gates, 2)
        break
      case 'crew3':
      case 'crew4':
        label = progress('한 번에 구조', s.chain, kind === 'crew3' ? 3 : 4)
        break
      case 'relay':
        if (!met && (s.jets || s.gates)) label = s.jets ? '이제 빛의 문 타기' : '이제 바람 타기'
        break
    }
    if (mask === 1 && met && !s.fish) return { label: '물고기 데려가기', met: false }
  }
  return { label, met }
}
