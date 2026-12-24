import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'
import { startState, launch } from '../src/physics.js'
const label = process.env.LABEL || 'hearts'
const mobile = process.argv.includes('mobile')
const { p, goto, click, snap, finish, stroke } = await setup({
  mobile,
  size: process.env.SIZE || (mobile ? '390x844' : '1280x800'),
})
const key = 'penguins-together.v1',
  L = levels[14]
const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
const at = async (n, m) => {
  await p.waitForFunction(
    ([k, n, m]) => {
      const r = JSON.parse(localStorage.getItem(k)).resume
      return (
        r?.id === 14 &&
        (r.lost || 0) === 3 - n &&
        r.moves.length === m &&
        document.querySelector('#attempts')?.dataset.left === String(n)
      )
    },
    [key, n, m],
    { timeout: 9600 },
  )
  assert.equal(await p.locator('#attempts b').textContent(), n + ' / 3')
  if (n > 0) assert.equal(await p.locator('#shots').textContent(), 3 - m + ' / 3')
  assert.equal(await p.locator('.mission:visible').count(), 3)
}
async function fire(from) {
  const aim = { angle: Math.PI / 2, power: 0.14 }
  const shot = launch(L, from, aim)
  assert.ok(!shot.done)
  await stroke(shot)
  return shot.after
}
const waitPanel = async (cls) => {
  await p.locator('.panel.' + cls).waitFor({ timeout: 8800 })
  await p.waitForTimeout(380)
}
try {
  await p.addInitScript((k) => {
    if (!localStorage.getItem(k))
      localStorage.setItem(
        k,
        JSON.stringify({ v: 2, clears: Array(14).fill(7), scarf: 1, daily: { '2026-12-12': 1234 } }),
      )
  }, key)
  await goto()
  await click('start', 740)
  await at(3, 0)
  await snap(label + '-full')
  await click('reset', 250)
  await at(3, 0)
  await click('hint', 100)
  await click('hint', 100)
  await at(3, 0)
  await stroke(solution(L)[0])
  await at(3, 1)
  assert.equal(await p.locator('.costs .try-cost:visible').count(), 2)
  await click('undo', 320)
  await at(2, 0)
  await stroke(solution(L)[0])
  await at(2, 1)
  await p.waitForTimeout(520)
  await snap(label + '-cost')
  await click('pause', 380)
  await snap(label + '-pause')
  await click('map', 300)
  await click('choose-13', 700)
  assert.equal(await p.locator('#attempts').getAttribute('data-left'), '3')
  await click('pause', 270)
  await click('map', 350)
  await click('choose-14', 680)
  await at(2, 1)
  await click('reset', 420)
  await at(1, 0)
  await goto()
  await click('start', 720)
  await at(1, 0)
  let s = await fire(startState(L))
  await at(1, 1)
  await p.waitForTimeout(350)
  await snap(label + '-last')
  assert.ok(await p.locator('[data-act=undo]').isDisabled())
  await p.keyboard.press('z')
  await at(1, 1)
  await click('reset')
  await waitPanel('retry')
  await click('resume', 180)
  await at(1, 1)
  s = await fire(s)
  await at(1, 2)
  await fire(s)
  await waitPanel('exhausted')
  await at(0, 0)
  assert.equal(await p.locator('.exhausted [data-act=undo],.exhausted [data-act=showhint]').count(), 0)
  await p.keyboard.press('Escape')
  await snap(label + '-exhausted')
  await goto()
  await click('start', 710)
  await waitPanel('exhausted')
  await at(0, 0)
  await click('newrun', 650)
  await at(3, 0)
  const save = await read()
  assert.ok(save.clears.slice(0, 14).every((x) => x === 7))
  assert.equal(save.daily['2026-12-12'], 1234)
  assert.equal(save.scarf, 1)
  for (let i = 0; i < 3; i++) {
    await stroke(solution(L)[i])
    if (i < 2) await at(3, i + 1)
  }
  await waitPanel('success')
  assert.equal((await read()).clears[14], 7)
  console.log(
    'Stage 15 passed. 3 → 2 → 1 → 0, no double charges, map and reload, protected last attempt, full restart, all rewards preserved, then three stars.',
  )
} catch (err) {
  await snap(label + '-issue')
  console.log((await p.locator('#ui').innerText()).slice(0, 320), (await read())?.resume)
  throw err
} finally {
  await finish()
}
