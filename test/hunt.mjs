import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'
import { remaining } from '../src/objectives.js'

const label = process.env.LABEL || 'hunt'
const { p, snap, goto, click, stroke, finish } = await setup({
  size: process.env.SIZE || '360x740',
  mobile: true,
  dpr: Number(process.env.DPR) || 1,
})
try {
  await goto()
  const masks = levels.map((L) => (L.id === 7 ? 3 : L.id === 6 ? 5 : L.id < 5 ? 7 : 1))
  await p.evaluate((clears) => {
    const k = 'penguins-together.v1'
    const d = JSON.parse(localStorage.getItem(k))
    Object.assign(d, {
      clears,
      best: clears.map(() => 3),
      ending: true,
      mastered: false,
      scarf: 1,
      resume: null,
    })
    localStorage.setItem(k, JSON.stringify(d))
  }, masks)
  await goto()
  await click('map', 410)
  for (let ch = 0; ch < 5; ch++) {
    await click('tab-' + ch, 350)
    for (const L of levels.slice(5 * ch, 5 * ch + 5)) {
      const row = p.locator('[data-act="choose-' + L.id + '"]')
      const small = row.locator('small')
      assert.equal(await small.textContent(), remaining(L, masks[L.id]) || '최단 3회')
      const width = await row.evaluate((node) => {
        const a = node.querySelector('small'),
          b = node.querySelector('.stars')
        const r = document.createRange()
        r.selectNodeContents(a)
        const text = r.getBoundingClientRect()
        return {
          gap: b.getBoundingClientRect().left - text.right,
          lines: r.getClientRects().length,
          over: node.scrollWidth - node.clientWidth,
        }
      })
      assert.ok(width.gap >= 1 && width.lines === 1 && width.over <= 1, L.name + ' ' + JSON.stringify(width))
    }
    await snap(label + '-ch' + ch)
  }
  await click('tab-1', 320)
  await click('choose-6', 760)
  assert.equal(
    await p.locator('.mission:nth-child(2) .mission-name .short-title').textContent(),
    '물고기와 도착',
  )
  assert.equal(await p.locator('#fishInfo').textContent(), '찾는 중')
  assert.equal(await p.locator('.mission.collected').count(), 2)
  await click('pause', 360)
  await click('map', 385)
  await click('choose-7', 630)
  const [a, b, c] = solution(levels[7])
  for (const [idx, shot] of [a, b, c].entries()) {
    await stroke(shot, {
      check: async () => {
        if (idx < 2) {
          const label = idx === 0 ? '바람 1회' : '달성 예상'
          await p.waitForFunction((s) => document.querySelector('#objective')?.innerText === s, label)
          assert.equal(await p.locator('.mission:nth-child(3)[data-mode="forecast"]').count(), idx)
        } else {
          await p.locator('#note.forecast').waitFor()
          assert.equal(await p.locator('#note .won').count(), 3)
        }
        await snap(label + '-aim' + idx)
      },
    })
    if (idx < 2)
      await p.waitForFunction(
        (n) =>
          document.querySelectorAll('#pips .used').length === n &&
          document.querySelector('[data-act=undo]')?.disabled === false,
        idx + 1,
      )
  }
  await p.locator('.success').waitFor()
  await click('next', 462)
  assert.equal(await p.locator('[data-act=choose-7] small').textContent(), '최단 3회')
  assert.ok((await p.locator('[data-act=choose-7] .won').count()) === 3)
  console.log(
    'OK 5 maps, 25 single-line records and goals, fish-only, wind 1/2 -> 2/2, earned star retained, map updated',
  )
} catch (e) {
  console.log((await p.locator('#ui').innerText()).slice(0, 630))
  await snap(label + '-error')
  throw e
} finally {
  await finish()
}
