import { setup } from './session.mjs'
import { levels, MAIN } from '../src/levels.js'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

// Tab and Enter navigate every menu. Use only the visible in-game guide
// for strokes, never import a solution or inject any game state.
const label = process.env.LABEL || 'keyboard'
const { p, goto, finish, snap } = await setup({ size: process.env.SIZE || '1280x720' })
const press = (k) => p.keyboard.press(k)
const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
const focus = () => p.evaluate(() => document.activeElement?.dataset.act)
const act = async (cmd) => {
  await p
    .locator('button[data-act="' + cmd + '"]:enabled')
    .last()
    .waitFor({ timeout: 9500 })
  const seen = []
  for (let i = 0; i < 24; i++) {
    const item = await focus()
    if (item === cmd) {
      await press('Enter')
      return
    }
    seen.push(item)
    await press('Tab')
  }
  assert.fail('Tab cannot reach ' + cmd + ' via ' + seen.join(' '))
}
try {
  if (process.argv[2]) await p.goto(pathToFileURL(path.resolve(process.argv[2])).href)
  else await goto()
  assert.equal(await p.evaluate(() => !!window.a), false)
  const start = performance.now()
  await act('options')
  await act('quality-low')
  await press('Escape')
  await act('start')
  for (const L of levels) {
    const n = L.id + 1
    const save = await read()
    assert.equal(save.resume.id, L.id)
    assert.equal(save.quality, 'low')
    if (n === 1) {
      await press('ArrowLeft')
      await p.locator('#pips.aiming').waitFor()
      await press('Escape')
      await p.locator('#pips.aiming').waitFor({ state: 'hidden' })
      assert.equal((await read()).resume.moves.length, 0)
    }
    if (n === 11) {
      await press('Escape')
      await act('map')
      await act('choose-' + L.id)
    }
    await press('h')
    if (n === 4) {
      await p.locator('[data-act=hint][aria-pressed=true]').waitFor()
      await press('r')
      assert.equal((await read()).resume.moves.length, 0)
    }
    let result
    for (let j = 1; j <= 3; j++) {
      await p.locator('[data-act=hint][aria-pressed=true]:enabled').waitFor()
      await press('Space')
      await p.locator('#pips.aiming').waitFor()
      assert.ok((await p.locator('#ui').innerText()).includes('딱 맞았어'))
      await press('Enter')
      await p.waitForFunction(
        ({ id, j }) => {
          const save = JSON.parse(localStorage.getItem('penguins-together.v1'))
          return save.clears[id] || save.resume?.moves.length === j
        },
        { id: L.id, j },
        { timeout: 6800 },
      )
      const post = await read()
      if (post.clears[L.id]) {
        result = post.clears[L.id]
        break
      }
      if (n === 8 && j === 1) {
        await press('z')
        assert.equal((await read()).resume.moves.length, 0)
        await p.locator('[data-act=hint][aria-pressed=true]:enabled').waitFor()
        await press('Space')
        await p.locator('#pips.aiming').waitFor()
        await press('Space')
        await p.waitForFunction(
          () => JSON.parse(localStorage.getItem('penguins-together.v1')).resume?.moves.length === 1,
        )
      }
    }
    assert.equal(result, 7, 'Expected all stars on course ' + n)
    await p.locator('.success').waitFor()
    console.log('Keyboard', n, L.name, '3 stars', ((performance.now() - start) / 1000).toFixed(2))
    await act('next')
    if (n === MAIN || n === levels.length) {
      await p.locator('[data-page=ending]').waitFor()
      if (n === MAIN) {
        await act('bonus')
        await act('choose-' + MAIN)
      }
    }
  }
  const d = await read()
  assert.ok(d.ending && d.mastered)
  await p.reload()
  await p.locator('[data-page=home]').waitFor()
  assert.ok((await read()).clears.every((mask) => mask === 7))
  console.log(
    'OK keyboard-only play, both endings, guide, cancel, pause, map, undo, 75 stars in low quality mode.',
  )
} catch (e) {
  console.log((await p.locator('#ui').innerText()).slice(0, 500))
  await snap(label + '-failure')
  throw e
} finally {
  await finish()
}
