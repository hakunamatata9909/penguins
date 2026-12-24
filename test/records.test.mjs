import test from 'node:test'
import assert from 'node:assert/strict'
import { award, load, local, dailyRecord, mergeRecords } from '../src/store.js'
import { levels, solution } from '../src/levels.js'
const today = '2026-12-12'
const tomorrow = '2026-12-13'

test('a short first daily attempt stays distinct from the best and the two dates never mix', () => {
  const d = load(null)
  assert.equal(dailyRecord(d, today, 0).first, 0)
  assert.equal(dailyRecord(d, today, 800).newRecord, true)
  assert.equal(dailyRecord(d, today, 600).best, 800)
  assert.equal(dailyRecord(d, today, 800).newRecord, false)
  dailyRecord(d, tomorrow, 1100)
  const reloaded = load(JSON.parse(JSON.stringify(d)))
  assert.deepEqual(reloaded.firstDaily, { [today]: 0, [tomorrow]: 1100 })
  assert.deepEqual(reloaded.daily, { [today]: 800, [tomorrow]: 1100 })
})
test('migration does not invent first attempts, even after a replay', () => {
  for (const v of [1, 2]) {
    const d = load({ v, daily: { [today]: 900 }, firstDaily: { [today]: 1234, [tomorrow]: 24 } })
    assert.deepEqual(d.firstDaily, {})
    const r = dailyRecord(d, today, 1100)
    assert.equal(r.first, undefined)
    assert.equal(r.best, 1100)
  }
})
test('a replay of an old clear does not fabricate historical completion times', () => {
  for (const v of [1, 2]) {
    const d = load({ v, clears: Array(30).fill(7), playtime: 1200 })
    const L = levels[0]
    award(d, L, solution(L).at(-1).after)
    assert.equal(d.firstTime, null)
    assert.equal(d.fullTime, null)
  }
})
test('a shorter run is called out once, independent of earned stars', () => {
  const d = load(null),
    L = levels[0],
    last = solution(L).at(-1).after
  assert.equal(award(d, L, { ...last, move: 2 }).improved, false)
  const better = award(d, L, last)
  assert.ok(better.improved && better.previousBest === 2)
  assert.equal(award(d, L, last).improved, false)
  assert.equal(d.best[0], 1)
})
test('a local file left open in another tab cannot roll back awards or daily records', () => {
  let saved = null
  globalThis.localStorage = { getItem: () => saved, setItem: (key, val) => (saved = val) }
  try {
    const old = local(),
      fresh = local()
    const L = levels[0],
      clear = solution(L).at(-1).after
    award(fresh.data, L, clear)
    dailyRecord(fresh.data, today, 700)
    fresh.data.music = false
    fresh.data.continueId = 1
    fresh.data.resume = { id: 1, moves: [[0.2, 0.4]] }
    fresh.save()
    old.save()
    assert.equal(local().data.daily[today], 700)
    old.data.quality = 'low'
    dailyRecord(old.data, today, 1100)
    old.save()
    const d = local().data
    assert.equal(d.music, false)
    assert.equal(d.quality, 'low')
    assert.equal(d.clears[0], 7)
    assert.equal(d.best[0], 1)
    assert.equal(d.daily[today], 1100)
    assert.equal(d.firstDaily[today], 700)
    assert.equal(d.resume.id, 1)
  } finally {
    delete globalThis.localStorage
  }
})
