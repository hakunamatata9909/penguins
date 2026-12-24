import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, solution } from '../src/levels.js'
import { sampleShot, trailFrom, outside, launch, startState, EXTRA, MAX, PULL } from '../src/physics.js'
import { followers, trainTrace } from '../src/train.js'
import { dist } from '../src/math.js'

test('the mint extension measures only the usable extra distance on the same track', () => {
  const L = levels[0]
  const state = startState(L)
  const short = launch(L, state, { angle: 0, power: 0.24 })
  assert.ok(Math.abs(short.soloArc - 0.24 * MAX) < 1e-7)
  assert.ok(Math.abs(short.arc - short.soloArc - EXTRA) < 1e-7)
  const carried = launch(L, short.after, { angle: Math.PI / 2, power: 0.12 })
  assert.ok(Math.abs(carried.arc - carried.soloArc * (1 + PULL)) < 1e-7)
  const full = launch(L, state, { angle: 0, power: 1 })
  assert.equal(full.arc, full.soloArc)
  for (let board of levels)
    for (let shot of solution(board)) {
      assert.ok(shot.soloArc > 0 && shot.soloArc <= shot.arc + 1e-6)
      const joined = shot.events.filter((e) => e.type === 'kid')
      joined.forEach((e, i) => assert.equal(e.joined, shot.from.kids.length + i + 1))
    }
})

for (const hz of [30, 60, 120]) {
  test('the train stays on the floe and clears its turns at ' + hz + ' Hz', () => {
    const dt = 1 / hz
    for (const L of levels) {
      const path = solution(L),
        touches = []
      let last = [],
        time = 0
      for (const [j, shot] of path.entries()) {
        const history = path.slice(0, j),
          order = shot.from.kids.slice()
        const route = trainTrace(L, history, shot),
          line = trailFrom(history, shot)
        const lead = line.at(-1).arc - shot.arc
        let event = 0
        for (let k = 1; k < (shot.t / 1.135 + 0.52) / dt; k++) {
          time += dt
          const t = k * 1.135 * dt,
            head = sampleShot(shot, t)
          while (shot.events[event]?.t <= t) {
            const e = shot.events[event++]
            if (e.type === 'kid') {
              order.push(e.i)
              touches[e.i] = time
            }
          }
          const positions = followers(
            L,
            head,
            order,
            line,
            lead + head.arc,
            route,
            last,
            (i) => time - touches[i],
            dt,
            true,
          )
          const seen = []
          for (const i of order) {
            const p = positions[i]
            const where = L.name + ' / ' + (j + 1) + ' / ' + k + ' / ' + i
            assert.ok(outside(p.x, p.z, 0.38) <= 0, where)
            assert.ok(dist(p, head) > 0.62, where)
            for (const other of seen) assert.ok(dist(p, other) > 0.46, where)
            for (const hazard of [...L.rocks, ...L.holes]) assert.ok(dist(p, hazard) > hazard.r, where)
            if (last[i] && last[i].gate === p.gate) assert.ok(dist(p, last[i]) < 49 * dt, where)
            assert.ok(p.arc >= route.joins[i].floor, where)
            seen.push(p)
          }
          last = positions
        }
      }
    }
  })
}
