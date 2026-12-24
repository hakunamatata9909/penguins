import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'
import { toAim } from '../src/physics.js'
import assert from 'node:assert/strict'

const mobile = process.argv.includes('mobile')
const label = process.env.LABEL || (mobile ? 'retry-touch' : 'retry-desktop')
const {
  p,
  goto,
  click,
  stroke: perform,
  finish,
  snap,
} = await setup({
  mobile,
  size: process.env.SIZE || (mobile ? '390x844' : '1366x768'),
})
const L = levels[5],
  path = solution(L)
const saveKey = 'penguins-together.v1'
const atMove = async (n) =>
  p.waitForFunction(
    ([key, n]) => JSON.parse(localStorage.getItem(key)).resume?.moves.length === n,
    [saveKey, n],
  )
const stroke = async (shot, aim = shot.aim, check) => {
  await perform({ ...shot, aim }, { check })
}
const note = () => p.locator('#note').innerText()
try {
  // A fresh, isolated browser profile only. Unlock chapter two.
  await p.addInitScript((key) => {
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify({ v: 2, clears: [7, 7, 7, 7, 7] }))
  }, saveKey)
  await goto()
  await click('start', 710)
  await atMove(0)
  assert.match(await p.locator('.stage-plate').innerText(), /06/)
  await stroke(path[0], toAim(L.start, L.holes[1]))
  await atMove(1)
  await p.locator('#note.danger').waitFor()
  assert.match(await note(), /풍덩/)
  await snap(label + '-splash')
  await click('undo', 301)
  await atMove(0)
  await stroke(path[0])
  await atMove(1)
  await stroke(path[1])
  await atMove(2)
  await stroke(path[2], { ...path[2].aim, power: 0.32 })
  await p.locator('.retry').waitFor()
  await p.waitForTimeout(400)
  await snap(label + '-help')
  assert.equal(await p.locator('.retry .coral').getAttribute('data-act'), 'undo')
  await click('undo', 359)
  await atMove(2)
  const advice = await note()
  console.log(label, advice)
  const m = advice.match(/(\d+)%로/)
  assert.ok(m, 'Expected actionable strength feedback')
  await snap(label + '-previous')
  await stroke(path[2], { ...path[2].aim, power: Number(m[1]) / 100 }, async () => {
    await p.locator('#pips.comparing.aiming').waitFor()
    await p.waitForTimeout(243)
    await snap(label + '-apply')
  })
  await p.locator('.success').waitFor({ timeout: 8800 })
  assert.equal(await p.evaluate((key) => JSON.parse(localStorage.getItem(key)).clears[5], saveKey), 7)
  console.log('Previous power, water retry, undo and visible correction reached all objectives.')
} catch (e) {
  console.error((await p.locator('#ui').innerText()).slice(0, 450))
  await snap(label + '-error')
  throw e
} finally {
  await finish()
}
