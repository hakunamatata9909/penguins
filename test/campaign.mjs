import { setup } from './session.mjs'
import { levels, MAIN, solution } from '../src/levels.js'
import { scarves } from '../src/store.js'
import { pad } from '../src/math.js'
import sharp from 'sharp'

import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
// Replays genuine mouse and touch events. The release does not have a backdoor.
const mobile = process.argv.includes('mobile'),
  label = process.env.LABEL || (mobile ? 'touch' : 'mouse')
const { p, ctx, browser, goto, click, snap, finish, stroke } = await setup({
  mobile,
  size: process.env.SIZE || (mobile ? '390x844' : '1280x780'),
  dpr: Number(process.env.DPR) || 1,
})

const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
const waitFor = async (selector) => p.locator(selector).first().waitFor({ state: 'visible', timeout: 9300 })
const plain = async () => p.locator('#ui').innerText()
let elapsed = performance.now(),
  at = 0
const stamp = () => ((performance.now() - elapsed) / 1000).toFixed(2)
try {
  // Count one-shot chick buffers without replacing the game or its audio output.
  await p.addInitScript(() => {
    window.chickCalls = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this, args)
      if (this.buffer && !this.loop) window.chickCalls.push(Math.round(1000 * this.buffer.duration))
      return result
    }
  })
  const calls = () => p.evaluate(() => window.chickCalls.length)
  let expectedCalls = 0
  await goto()
  assert.equal(await p.evaluate(() => !!window.a), !process.env.FINAL)
  console.log(label, 'boot', stamp())
  await click('start', 742)
  for (let l of levels) {
    at = l.id + 1
    const record = await read()
    const L = record.resume?.id
    let k = stamp()
    if (L !== l.id) throw Error('Wrong selection at ' + at + ' ' + L + ' screen ' + (await plain()))
    let moves = solution(l)
    if ([1, 6, 10, 12, MAIN, 18, 21, levels.length].includes(at)) await snap(label + '-course-' + at)
    let j = 0
    for (let shot of moves) {
      await stroke(shot, {
        check: async () => {
          assert.equal(await calls(), expectedCalls, 'No chick calls during aim')
          if (at === 12 && j === 0) {
            await p.waitForTimeout(328)
            await snap(label + '-preview')
          }
        },
      })
      if (j === moves.length - 1) {
        if (at === 4) {
          await p.waitForTimeout(386)
          await snap(label + '-slide')
        }
        await waitFor('.success,.retry')
      } else {
        await p.waitForFunction(
          (n) => JSON.parse(localStorage['penguins-together.v1']).resume?.moves.length === n,
          j + 1,
          { timeout: 5200 },
        )
        await p.waitForTimeout(115)
      }
      expectedCalls += shot.events.filter((e) => e.type === 'kid').length
      assert.equal(await calls(), expectedCalls, 'Every pickup must trigger one chick call')
      j++
    }
    const post = await read()
    if (post.clears[l.id] !== 7)
      throw Error('Expected 3 stars for stage ' + at + ', got ' + post.clears[l.id] + ' ' + (await plain()))
    console.log(
      label,
      'stage',
      at,
      'ok',
      moves.length,
      'moves',
      stamp(),
      'delta',
      (Number(stamp()) - Number(k)).toFixed(2),
    )
    const scarf = scarves.findIndex((s) => s.unlock === at * 3)
    if (scarf > 0) {
      await click('wear-' + scarf, 462)
      assert.equal((await read()).scarf, scarf)
      assert.ok(await p.locator('[data-act="wear-' + scarf + '"]').isDisabled())
      console.log('equipped', scarves[scarf].name)
    }
    if ([1, 4, 8, MAIN, 20, 25].includes(at)) {
      await p.waitForTimeout(472)
      const game = await read()
      const download = p.waitForEvent('download')
      await click('card')
      const file = await download
      assert.equal(file.suggestedFilename(), 'penguins-rescue-' + pad(at) + '.png')
      const dest = '../visuals/' + label + '-moment-' + at + '.png'
      await file.saveAs(dest)
      const meta = await sharp(dest).metadata()
      assert.deepEqual([meta.width, meta.height], [1000, 1200])
      assert.deepEqual(await read(), game)
      await snap(label + '-success-' + at)
    }
    await click('next', 723)
    if (at === MAIN || at === levels.length) {
      await waitFor('[data-page=ending]')
      await snap(label + '-ending-' + at)
      const download = p.waitForEvent('download')
      await click('card')
      const file = await download
      await file.saveAs('../visuals/' + label + '-card-' + at + '.png')
      if (at === MAIN) {
        await click('bonus', 400)
        await snap(label + '-bonus')
        await click('choose-' + MAIN, 723)
      }
    }
  }
  assert.equal(
    expectedCalls,
    levels.reduce((n, l) => n + l.kids.length, 0),
  )
  const distinct = await p.evaluate(() => new Set(window.chickCalls).size)
  assert.equal(distinct, 6)
  console.log('Chick pickups', expectedCalls, 'voice starts', await calls(), 'variations', distinct)
  const save = await read()
  assert.ok(save.ending && save.mastered)
  await goto()
  await waitFor('[data-page=home]')
  await snap(label + '-completed')
  assert.ok((await read()).clears.every((n) => n === 7))
  console.log('ALL', JSON.stringify(save), stamp())
  await fs.writeFile('../qa/' + label + '-progress.json', JSON.stringify(save, null, 2))
} catch (e) {
  await snap(label + '-problem-' + at)
  console.log('FAILED', at, e, await plain())
  throw e
} finally {
  await finish()
}
