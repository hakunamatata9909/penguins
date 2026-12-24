import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { startState, launch } from '../src/physics.js'
import { levels } from '../src/levels.js'
const label = process.env.LABEL || 'heart-retry'
const { p, goto, click, stroke, snap, finish } = await setup({ size: '844x390', mobile: true })
const L = levels[10],
  key = 'penguins-together.v1'
const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
const wait = async (lost, n) => {
  await p.waitForFunction(
    ([k, lost, n]) => {
      const r = JSON.parse(localStorage.getItem(k)).resume
      return (r?.lost || 0) === lost && r.moves.length === n
    },
    [key, lost, n],
    { timeout: 9200 },
  )
}
try {
  await p.addInitScript((k) => {
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ v: 2, clears: Array(10).fill(7) }))
  }, key)
  await goto()
  await click('start', 710)
  await click('pause', 460)
  await snap(label + '-pause')
  await click('resume', 200)
  let s = startState(L)
  for (let i = 0; i < 3; i++) {
    const trial = launch(L, s, { angle: -Math.PI / 2, power: 0.13 })
    await stroke(trial)
    s = trial.after
    if (i < 2) await wait(0, i + 1)
  }
  await p.locator('.retry').waitFor()
  await wait(1, 0)
  await p.waitForTimeout(350)
  await snap(label + '-retry')
  await click('undo', 370)
  await wait(1, 2)
  await click('reset', 320)
  await wait(2, 0)
  const shot = launch(L, startState(L), { angle: -Math.PI / 2, power: 0.78 })
  await stroke(shot)
  await p.waitForTimeout(140)
  await p.reload()
  await p.locator('#load').waitFor({ state: 'hidden' })
  await click('start', 670)
  await wait(2, 1)
  await click('reset', 340)
  await click('forfeit', 400)
  await wait(3, 0)
  await p.locator('.exhausted').waitFor()
  await click('home', 380)
  await click('daily', 320)
  await click('race', 600)
  assert.equal(await p.locator('#attempts').count(), 0)
  assert.equal(await p.locator('#time').innerText(), '02:30')
  assert.equal((await read()).resume.lost, 3)
  console.log(
    'Landscape. One charge on miss and undo, in-flight reload, last attempt confirmation, exhaustion and independent daily clock passed.',
  )
} catch (err) {
  console.log((await p.locator('#ui').innerText()).slice(0, 320), (await read()).resume)
  await snap(label + '-issue')
  throw err
} finally {
  await finish()
}
