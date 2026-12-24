import { credit } from './objectives.js'
import { clamp } from './math.js'
import { levels, MAIN, attemptLimit } from './levels.js'
import { launch, startState } from './physics.js'

const KEY = 'penguins-together.v1'
const oldThresholds = [0, 6, 18, 36, 54, 90]
export const scarves = [
  { name: '산딸기', unlock: 0 },
  { name: '바다 유리', unlock: 6 },
  { name: '수국', unlock: 15 },
  { name: '빙하', unlock: 30 },
  { name: '벚꽃', unlock: 45 },
  { name: '한밤의 별', unlock: levels.length * 3 },
]
const empty = () => ({
  v: 2,
  clears: levels.map(() => 0),
  best: levels.map(() => 0),
  daily: {},
  firstDaily: {},
  continueId: 0,
  resume: null,
  paused: {},
  scarf: 0,
  legacyWardrobe: 0,
  music: true,
  sound: true,
  // Respect the system preference on a new profile. A saved choice takes priority.
  motion: !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  quality: 'auto',
  firstTime: null,
  fullTime: null,
  playtime: 0,
  ending: false,
  mastered: false,
})
export function load(src) {
  const data = empty()
  if (!src || (src.v !== 1 && src.v !== 2)) return data
  const legacy = src.v === 1
  const index = (l) => (legacy ? l.key - 1 : l.id)
  const read = (k, i) => {
    const n = Array.isArray(src[k]) ? src[k][i] : 0
    return Number.isInteger(n) ? clamp(n, 0, k === 'clears' ? 7 : 3) : 0
  }
  for (let k of ['clears', 'best']) {
    data[k] = levels.map((l) => read(k, index(l)))
  }
  const entry = levels.find((l) => index(l) === src.continueId)
  data.continueId = entry?.id ?? bestNext(data)
  // Preserve earned outfits without counting retired courses towards the new 75 stars.
  if (legacy) {
    let earned = 0
    for (let i = 0; i < 30; i++) earned += countStars(read('clears', i))
    data.legacyWardrobe = oldThresholds.findLastIndex((n) => earned >= n)
  } else if (Number.isInteger(src.legacyWardrobe) && oldThresholds[src.legacyWardrobe] <= total(data) + 15)
    data.legacyWardrobe = src.legacyWardrobe
  if (Number.isInteger(src.scarf) && scarves[src.scarf]?.unlock <= scarfStars(data)) data.scarf = src.scarf
  for (let k of ['music', 'sound', 'motion', 'ending', 'mastered'])
    if (typeof src[k] === 'boolean') data[k] = src[k]
  if (['auto', 'high', 'low'].includes(src.quality)) data.quality = src.quality
  for (let k of ['firstTime', 'fullTime', 'playtime'])
    if (Number.isFinite(src[k]) && src[k] >= 0) data[k] = src[k]
  for (let [date, val] of Object.entries(src.daily || {})) {
    if (/^\d{4}-\d\d-\d\d$/.test(date) && Number.isSafeInteger(val) && val >= 0) data.daily[date] = val
    const first = src.firstDaily?.[date]
    if (Number.isSafeInteger(first) && first >= 0 && first <= data.daily[date]) data.firstDaily[date] = first
  }
  if (entry && src.resume?.id === src.continueId) data.resume = readRun(entry, src.resume)
  if (!legacy)
    for (const L of levels) {
      const raw = src.paused?.[L.id]
      if (raw?.id !== L.id || L.id === data.resume?.id) continue
      const run = readRun(L, raw)
      if (run && (run.lost || run.moves.length)) data.paused[L.id] = run
    }
  return data
}
function readRun(L, raw) {
  if (
    !Array.isArray(raw.moves) ||
    raw.moves.length >= L.max ||
    !raw.moves.every((m) => Array.isArray(m) && m.length === 2 && m.every(Number.isFinite))
  )
    return null
  const current = !L.ice.length || raw.board === 2
  const lost = current && Number.isInteger(raw.lost) ? clamp(raw.lost, 0, attemptLimit(L)) : 0
  return {
    id: L.id,
    ...(L.ice.length ? { board: 2 } : {}),
    ...(lost ? { lost } : {}),
    moves: current && lost < attemptLimit(L) ? raw.moves : [],
  }
}
export const runFor = (data, L) => (data.resume?.id === L.id ? data.resume : data.paused?.[L.id])
// Stored as three separate accomplishments. A later play can never remove one.
export const countStars = (n) => Number(!!(n & 1)) + Number(!!(n & 2)) + Number(!!(n & 4))
export const total = (data) => data.clears.reduce((a, c) => a + countStars(c), 0)
export const scarfStars = (data) => Math.max(total(data), scarves[data.legacyWardrobe]?.unlock ?? 0)
export const finished = (data) => data.clears.slice(0, MAIN).every(Boolean)
export const rescued = (data) => levels.reduce((n, l) => n + (data.clears[l.id] ? l.kids.length : 0), 0)
export const unlocked = (data, id) => id === 0 || (id >= MAIN ? finished(data) : !!data.clears[id - 1])
export const allDone = (data) => total(data) === levels.length * 3
export function dailyRecord(data, key, score) {
  // Earlier save versions kept only the maximum. Never present that as the
  // first run or assign a replay to a historical first attempt.
  const previous = data.daily[key]
  if (previous === undefined) data.firstDaily[key] = score
  data.daily[key] = Math.max(previous ?? 0, score)
  return {
    previous,
    first: data.firstDaily[key],
    best: data.daily[key],
    newRecord: previous != null && score > previous,
  }
}
export function next(data, id) {
  if (id < MAIN - 1) return id + 1
  if (!finished(data)) return data.clears.findIndex((n) => !n)
  if (id < levels.length - 1) return id + 1
  const next = data.clears.findIndex((n) => n !== 7)
  return next < 0 ? 0 : next
}
export function bestNext(data) {
  if (data.resume && unlocked(data, data.resume.id)) return data.resume.id
  const id = data.clears.findIndex((n) => !n)
  if (id >= 0) return id
  const left = data.clears.findIndex((n) => n !== 7)
  return Math.max(0, left)
}
export function award(data, L, s) {
  if (!s.done) throw Error('A course must be finished before credit can be awarded')
  const bits = credit(L, s)
  const prev = data.clears[L.id]
  const previousBest = data.best[L.id]
  const before = scarfStars(data)
  const hadEnding = finished(data),
    hadAll = allDone(data)
  data.clears[L.id] |= bits
  data.best[L.id] = Math.min(data.best[L.id] || L.max, s.move)
  const prizes = scarves.filter((k) => k.unlock > before && k.unlock <= scarfStars(data)).map((k) => k.name)
  delete data.paused[L.id]
  data.resume = null
  data.continueId = bestNext(data)
  // Do not date a legacy achievement with the time of an unrelated replay.
  if (!hadEnding && finished(data) && data.firstTime === null) data.firstTime = data.playtime
  if (!hadAll && allDone(data) && data.fullTime === null) data.fullTime = data.playtime
  return { prev, bits, prizes, previousBest, improved: previousBest > 0 && s.move < previousBest }
}
export function checkpoint(data, L, history, lost = 0) {
  // Switching courses parks the unfinished attempt. Neither a map visit
  // nor a reload buys more attempts.
  const prev = data.resume
  if (prev && prev.id !== L.id && (prev.lost || prev.moves.length)) data.paused[prev.id] = prev
  delete data.paused[L.id]
  data.continueId = L.id
  data.resume = {
    id: L.id,
    ...(L.ice.length ? { board: 2 } : {}),
    ...(lost ? { lost } : {}),
    // A finished miss already used an attempt. No partial shot to retry on reload.
    moves:
      history.length >= L.max || lost >= attemptLimit(L)
        ? []
        : history.map((p) => [p.aim.angle, p.aim.power]),
  }
}
export function restore(data, L) {
  const run = runFor(data, L)
  if (!run) return []
  let a = startState(L),
    result = []
  for (let [angle, power] of run.moves) {
    const p = launch(L, a, { angle, power })
    if (p.done) return []
    result.push(p)
    a = p.after
  }
  return result
}
export function mergeRecords(data, other, base) {
  // A second copy of the local file can stay open during testing. Keep
  // earned rewards from both, and respect newer changes to untouched fields.
  for (let i = 0; i < levels.length; i++) {
    data.clears[i] |= other.clears[i]
    if (other.best[i]) data.best[i] = Math.min(data.best[i] || Infinity, other.best[i])
  }
  for (const [date, score] of Object.entries(other.daily)) {
    data.daily[date] = Math.max(score, data.daily[date] ?? 0)
    if (other.firstDaily[date] != null) data.firstDaily[date] = other.firstDaily[date]
  }
  data.legacyWardrobe = Math.max(data.legacyWardrobe, other.legacyWardrobe)
  data.playtime = Math.max(data.playtime, other.playtime)
  for (const field of ['firstTime', 'fullTime']) data[field] ??= other[field]
  for (const field of ['ending', 'mastered']) data[field] ||= other[field]
  for (const field of ['music', 'sound', 'motion', 'scarf', 'quality'])
    if (data[field] === base[field]) data[field] = other[field]
  if (data.continueId === base.continueId && JSON.stringify(data.resume) === JSON.stringify(base.resume)) {
    data.continueId = other.continueId
    data.resume = other.resume
    data.paused = other.paused
  }
}
export function local() {
  let data,
    available = true
  try {
    const save = localStorage.getItem(KEY)
    if (save) data = load(JSON.parse(save))
  } catch {
    available = false
  }
  data ??= empty()
  let saved = JSON.stringify(data)
  if (available) {
    try {
      localStorage.setItem(KEY, saved)
    } catch {
      available = false
    }
  }
  return {
    data,
    get available() {
      return available
    },
    save() {
      try {
        let next = JSON.stringify(data)
        if (next === saved && available) return
        const current = localStorage.getItem(KEY)
        if (current && current !== saved) {
          let other
          try {
            other = load(JSON.parse(current))
          } catch {
            /* recover with this session's valid copy */
          }
          if (other) {
            mergeRecords(data, other, JSON.parse(saved))
            next = JSON.stringify(data)
          }
        }
        localStorage.setItem(KEY, next)
        saved = next
        available = true
      } catch {
        available = false
      }
    },
  }
}
