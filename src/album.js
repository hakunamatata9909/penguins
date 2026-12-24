import { chapters, levels, MAIN, PER_CHAPTER } from './levels.js'
import { countStars } from './store.js'

const lines = [
  '빨간 등대 아래서 첫발을 내디뎠어.',
  '바람이 등을 밀어 주니 더 멀리 갈 수 있었어.',
  '오로라가 뜨면 다 같이 고개를 들어 봐.',
  '얼음 아치 너머에도 친구들이 기다리고 있었어.',
  '가장 늦게 일어난 아기도 별을 봤대.',
]
const scenes = [0, 1, 2, 0, 2]
export const FIRST_PHOTO = chapters.length
export const LAST_PHOTO = FIRST_PHOTO + 1

// Gallery entries are derived from saved accomplishments. V1 players also
// receive all earned postcards without an extra visit or storage migration.
export function photoFor(data, id) {
  if (!Number.isInteger(id) || id < 0 || id > LAST_PHOTO) return null
  const chapter = id < FIRST_PHOTO,
    full = id === LAST_PHOTO
  const begin = chapter ? id * PER_CHAPTER : 0
  const count = chapter ? PER_CHAPTER : full ? levels.length : MAIN
  let stars = 0,
    kids = 0,
    cleared = 0
  for (const L of levels.slice(begin, begin + count)) {
    if (!data.clears[L.id]) continue
    cleared++
    stars += countStars(data.clears[L.id])
    kids += L.kids.length
  }
  return {
    id,
    chapter,
    full,
    stars,
    kids,
    count,
    cleared,
    open: cleared === count && (!full || stars === 3 * count),
    spot: chapter ? 'souvenir' : full ? 'complete' : 'ending',
    theme: chapter ? scenes[id] : 2,
    label: chapter ? '기념 엽서 0' + (id + 1) : full ? '모든 별을 모았어요' : '첫 번째 여행의 끝',
    title: chapter ? chapters[id].name : full ? '별빛을 모은 가족' : '이제, 우리 모두 함께',
    line: chapter
      ? lines[id]
      : full
        ? '이젠 밤이 와도 집으로 가는 길이 보여.'
        : '작은 발자국들이 이어져 집으로 가는 길이 됐어.',
    file: chapter ? 'penguins-postcard-0' + (id + 1) : full ? 'penguins-all-stars' : 'penguins-together',
  }
}
export function albumFor(data) {
  return Array.from({ length: LAST_PHOTO + 1 }, (_, i) => photoFor(data, i)).filter((p) => p.open)
}
