import test from 'node:test'
import assert from 'node:assert/strict'
import {
  levels,
  chapters,
  PER_CHAPTER,
  MAIN,
  solution,
  dateKey,
  dailyCourse,
  guideFor,
} from '../src/levels.js'
import { launch, startState, stars, shotPoints, trailFrom, sampleShot, outside } from '../src/physics.js'
import { credit, accomplished, task } from '../src/objectives.js'
import {
  load,
  checkpoint,
  restore,
  finished,
  unlocked,
  total,
  allDone,
  rescued,
  award,
  bestNext,
  scarves,
  scarfStars,
} from '../src/store.js'
import { assist } from '../src/input.js'
import { vector } from './projection.mjs'
import { dist } from '../src/math.js'
import { lens } from '../src/camera.js'
const clear = (L) => solution(L).at(-1).after
test('25 different courses in 5 chapters, main ending at 15', () => {
  assert.equal(levels.length, 25)
  assert.equal(PER_CHAPTER, 5)
  assert.equal(MAIN, 15)
  assert.equal(chapters.length * PER_CHAPTER, levels.length)
  assert.deepEqual(
    levels.map((l) => l.id),
    levels.map((_, i) => i),
  )
  assert.deepEqual(
    levels.map((l) => l.key),
    [1, 2, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 17, 18, 19, 20, 22, 23, 24, 25, 27, 28, 29, 30],
  )
  assert.deepEqual(
    scarves.map((s) => s.unlock),
    [0, 6, 15, 30, 45, 75],
  )
  assert.equal(new Set(levels.map((l) => l.name)).size, levels.length)
  assert.equal(new Set(levels.map((l) => JSON.stringify(l.route))).size, levels.length)
  assert.equal(levels.filter((l) => l.sleep >= 0).length, 5)
  assert.equal(
    levels.slice(0, MAIN).reduce((n, l) => n + l.kids.length, 0),
    66,
  )
  assert.equal(
    levels.reduce((n, l) => n + l.kids.length, 0),
    116,
  )
})
test('spawn, children, fish, ice, jets and goals have room on each board', () => {
  for (let L of levels) {
    const all = [L.start, L.home, L.fish, ...L.kids, ...L.jets, ...L.gates, ...L.rocks, ...L.holes]
    assert.ok([0, 2].includes(L.gates.length))
    assert.ok(L.sleep < L.kids.length)
    const rad = (a) =>
      a.r ??
      (L.home === a ? 1.09 : L.fish === a ? 0.35 : L.gates.includes(a) || L.jets.includes(a) ? 0.84 : 0.54)
    for (let i = 0; i < all.length; i++) {
      const q = all[i]
      assert.ok(outside(q.x, q.z, rad(q)) < 0.12, L.name + ' close to edge at ' + i)
      for (let j = 0; j < i; j++)
        assert.ok(dist(q, all[j]) >= rad(q) + rad(all[j]) + 0.1, L.name + ' ' + i + ' and ' + j)
    }
  }
})
test('every route earns all stars in at most three slides and matches playback', () => {
  for (let L of levels) {
    const path = solution(L)
    let state = startState(L)
    assert.ok(task(L).length > 0)
    assert.ok(path.length <= L.max && L.max === 3)
    for (let shot of path) {
      const before = structuredClone(state)
      let q = launch(L, state, shot.aim)
      assert.deepEqual(state, before)
      assert.deepEqual(q.events, shot.events)
      assert.deepEqual(q.after, shot.after)
      assert.ok(q.t > 0 && q.t < 5.24 && !q.fail)
      assert.ok(
        q.frames.every((f) => isFinite(f.x + f.z + f.yaw + f.speed) && outside(f.x, f.z) < 0.004),
        L.name,
      )
      assert.ok(dist(sampleShot(q, q.t), q.after) < 1e-5)
      assert.equal(new Set(q.after.kids).size, q.after.kids.length)
      assert.ok(q.events.filter((e) => e.type === 'in').length <= 1)
      assert.equal(
        q.events.filter((e) => e.type === 'in').length,
        q.events.filter((e) => e.type === 'out').length,
      )
      const winds = q.events.filter((e) => e.type === 'jet').map((e) => e.i)
      assert.equal(winds.length, new Set(winds).size)
      state = q.after
    }
    assert.equal(stars(L, state), 3, L.name)
    assert.equal(credit(L, state), 7)
    assert.equal(state.kids.length, L.kids.length)
    assert.ok(state.fish && state.done)
    assert.ok(trailFrom(path).length > 1)
  }
})
test('guided play works at the start and from every intermediate landing', () => {
  for (let L of levels) {
    for (let shot of solution(L)) {
      let g = guideFor(L, shot.from)
      assert.ok(g && g.length <= 3 - shot.from.move, L.name)
      assert.deepEqual(g[0].from, shot.from)
      assert.ok(g.at(-1).after.done)
    }
  }
})
test('sleeping chick must be woken before rescue, also valid on one rebound', () => {
  for (let L of levels.filter((l) => l.sleep >= 0)) {
    const events = solution(L)
      .flatMap((p) => p.events)
      .filter((e) => ['wake', 'kid'].includes(e.type) && e.i === L.sleep)
    assert.deepEqual(
      events.map((e) => e.type),
      ['wake', 'kid'],
    )
  }
  const L = levels.find((l) => l.key === 25),
    awake = solution(L)[0].after
  assert.ok(awake.awake && !awake.kids.includes(L.sleep))
  const rebound = levels.find((l) => l.key === 27)
  const w = solution(rebound)[0]
  assert.ok(w.after.roused && w.after.kids.includes(rebound.sleep))
  assert.equal(startState(L).awake, false)
})
test('a splash costs an attempt and restores all previous progress', () => {
  const L = structuredClone(levels[0])
  L.holes = [{ x: 0, z: -4.81, r: 0.61 }]
  const before = startState(L)
  const lost = launch(L, before, { angle: 0, power: 1 })
  assert.equal(lost.fail, 'splash')
  assert.ok(lost.events.some((e) => e.type === 'kid') && lost.events.some((e) => e.type === 'fish'))
  assert.deepEqual(lost.after, { ...before, move: 1 })
  assert.equal(credit(L, lost.after), 0)
  assert.equal(trailFrom([lost]).length, 0)
})
test('save and resume use the same fixed-step launch, including portals and wakes', () => {
  for (let L of levels) {
    const d = load()
    const steps = solution(L).slice(0, -1)
    checkpoint(d, L, steps)
    const loaded = load(JSON.parse(JSON.stringify(d)))
    assert.deepEqual(
      restore(loaded, L).map((p) => p.after),
      steps.map((p) => p.after),
    )
    assert.deepEqual(restore(loaded, levels[(L.id + 1) % levels.length]), [])
  }
})
test('progression preserves stars across separate runs, first completion and wardrobe thresholds', () => {
  let d = load()
  const L = levels[0],
    state = clear(L)
  assert.throws(() => award(d, L, startState(L)))
  assert.equal(bestNext(d), 0)
  assert.ok(!unlocked(d, 1) && !unlocked(d, MAIN))
  award(d, L, { ...state, move: 2 })
  assert.equal(total(d), 2)
  award(d, L, { ...state, fish: false })
  assert.equal(total(d), 3)
  award(d, L, { ...state, fish: false, move: 3 })
  assert.equal(total(d), 3)
  let prizes = []
  for (let l of levels.slice(1)) {
    assert.equal(bestNext(d), l.id)
    assert.ok(unlocked(d, l.id))
    d.playtime += 8
    prizes.push(...award(d, l, clear(l)).prizes)
    assert.equal(finished(d), l.id >= MAIN - 1)
    assert.equal(unlocked(d, levels.length - 1), l.id >= MAIN - 1)
    assert.equal(total(d), 3 * (l.id + 1))
    d = load(structuredClone(d))
  }
  assert.equal(d.firstTime, (MAIN - 1) * 8)
  assert.equal(d.fullTime, (levels.length - 1) * 8)
  assert.deepEqual(
    prizes,
    scarves.slice(1).map((x) => x.name),
  )
  assert.ok(allDone(d))
  assert.equal(rescued(d), 116)
  assert.equal(total(d), 75)
})
test('v1 saves retain the right course, awards and daily records; only unchanged layouts replay attempts', () => {
  const src = {
    v: 1,
    clears: Array.from({ length: 30 }, (_, i) => [1, 3, 5, 7][i % 4]),
    best: Array.from({ length: 30 }, (_, i) => (i % 3) + 1),
    daily: { '2026-12-12': 1850 },
    ending: true,
    firstTime: 502,
    music: false,
  }
  for (let i = 0; i < 30; i++) {
    const L = levels.find((l) => l.key === i + 1)
    const moves = [[0.08, 0.11]]
    const d = load({ ...src, continueId: i, resume: { id: i, moves } })
    assert.equal(d.v, 2)
    assert.deepEqual(
      d.clears,
      levels.map((l) => src.clears[l.key - 1]),
    )
    assert.deepEqual(
      d.best,
      levels.map((l) => src.best[l.key - 1]),
    )
    assert.deepEqual(d.daily, src.daily)
    assert.ok(d.ending && d.firstTime === 502 && !d.music)
    if (L) {
      assert.equal(d.continueId, L.id)
      assert.deepEqual(d.resume, L.ice.length ? { id: L.id, board: 2, moves: [] } : { id: L.id, moves })
      assert.equal(restore(d, L).length, L.ice.length ? 0 : 1)
    } else {
      assert.equal(d.resume, null)
      assert.equal(d.continueId, bestNext(d))
    }
    assert.deepEqual(load(JSON.parse(JSON.stringify(d))), d)
  }
})
test('retired stars preserve outfits, without inflating chapter stars or awarding twice', () => {
  const d = load({ v: 1, clears: [1, 3, 7], scarf: 1, continueId: 2, resume: { id: 2, moves: [] } })
  assert.equal(total(d), 3)
  assert.equal(scarfStars(d), 6)
  assert.equal(d.scarf, 1)
  assert.equal(d.resume, null)
  assert.equal(d.continueId, 2)
  d.scarf = 0
  const reloaded = load(structuredClone(d))
  assert.equal(scarfStars(reloaded), 6)
  assert.deepEqual(award(reloaded, levels[2], clear(levels[2])).prizes, [])
  assert.equal(total(reloaded), 6)
  const full = load({ v: 1, clears: Array(30).fill(7), scarf: 5, mastered: true, fullTime: 1720 })
  assert.ok(allDone(full) && full.mastered && full.scarf === 5 && full.fullTime === 1720)
  assert.equal(total(full), 75)
})
test('invalid save data cannot inject commands, a locked outfit or a broken resume', () => {
  const corrupt = load({
    v: 1,
    scarf: 5,
    best: ['bad'],
    resume: { id: 0, moves: [[Infinity, 0.7]] },
    daily: { x: 77 },
    quality: 'x',
  })
  assert.equal(corrupt.scarf, 0)
  assert.equal(corrupt.resume, null)
  assert.equal(corrupt.quality, 'auto')
  assert.deepEqual(corrupt.daily, {})
  assert.equal(total(corrupt), 0)
})
test('calendar switches at midnight in Seoul; each set of 12 has distinct playable levels', () => {
  assert.equal(dateKey(Date.UTC(2026, 11, 11, 14, 59, 59, 999)), '2026-12-11')
  assert.equal(dateKey(Date.UTC(2026, 11, 11, 15, 0, 0)), '2026-12-12')
  assert.deepEqual(
    Array.from({ length: 12 }, (_, i) => dailyCourse('2026-12-12', i).key),
    [11, 2, 7, 14, 3, 9, 10, 13, 8, 4, 5, 15],
  )
  const mixes = new Set()
  for (let day = 0; day < 365; day++) {
    const key = dateKey(Date.UTC(2026, 11, 12 + day, 2))
    const ids = new Set()
    for (let i = 0; i < 12; i++) {
      const L = dailyCourse(key, i)
      ids.add(L.id)
      let result = clear(L)
      assert.equal(stars(L, result), 3, key + ' ' + L.name)
      assert.equal(shotPoints(L, result), 100 * L.kids.length + 400 + 75 * (3 - result.move))
    }
    mixes.add([...ids].join(','))
    assert.equal(ids.size, 12)
    assert.deepEqual(dailyCourse(key, 13), dailyCourse(key, 13))
  }
  assert.ok(mixes.size > 355)
})
test('small and large displays allow the authored drag gestures, with keyboard assistance', () => {
  for (let [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1280, 720],
    [1920, 1080],
  ]) {
    assert.ok(isFinite(lens(width / height).tilt))
    for (let L of levels) {
      let s = startState(L)
      for (let shot of solution(L)) {
        let { x, y } = vector({ width, height }, shot.from, shot.aim)
        assert.ok(12 < Math.hypot(x, y) && Math.hypot(x, y) < Math.min(width, height) * 0.72, L.name)
        s = assist(L, s, shot.aim).after
      }
      assert.ok(s.done && accomplished(L, s) && s.fish)
    }
  }
})
