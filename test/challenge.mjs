import { setup } from './session.mjs'
import { dailyCourse, solution, dateKey } from '../src/levels.js'
import { shotPoints } from '../src/physics.js'
import assert from 'node:assert/strict'

// Two real 150-second timers in the same fresh local browser. No changes
// to the game clock, save records, solution data or frame scheduler.
const label = process.env.LABEL || 'challenge'
const { p, click, goto, snap, finish, stroke } = await setup({
  size: process.env.SIZE || '412x892',
  mobile: true,
  dpr: Number(process.env.DPR) || 1,
})
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
const seconds = async () => {
  const clock = await p.locator('#time').textContent()
  const [m, s] = clock.split(':').map(Number)
  return m * 60 + s
}
try {
  await goto()
  assert.ok(!(await p.evaluate(() => !!window.a)), 'Release only')
  await click('daily', 390)
  const key = dateKey()
  let first = 0,
    best = 0
  for (const attempt of [1, 2]) {
    await click('race', 716)
    let score = 0,
      count = 0,
      babies = 0,
      start
    assert.equal(await seconds(), 150)
    const stop = attempt === 1 ? 1 : 24
    for (let i = 0; i < stop; i++) {
      if ((await seconds()) <= 14) break
      const L = dailyCourse(key, i)
      const moves = solution(L)
      for (const [j, shot] of moves.entries()) {
        await p.locator('[data-act=skip]:enabled').waitFor({ timeout: 7800 })
        let was = await p.locator('#score').textContent()
        assert.equal(Number(was.replaceAll(',', '')), score)
        await stroke(shot, {
          check: async () => {
            // The first 40% move may have painted a separate frame. Read
            // the forecast once the HUD actually shows the final stroke.
            const target = Math.round(shot.aim.power * 100)
            await p.waitForFunction(
              (pct) => {
                const bar = document.querySelector('#pips.aiming')
                return bar && Math.abs(parseFloat(bar.style.getPropertyValue('--power')) - pct) <= 1
              },
              target,
              { timeout: 2200 },
            )
            if (i === 2 && j === 0) await snap(label + '-aim')
            if (j === moves.length - 1) {
              const pts = shotPoints(L, shot.after)
              const onScreen = (await p.locator('#note').textContent()).replaceAll(',', '')
              assert.ok(
                onScreen.includes('+' + pts + '점'),
                i + ' predicted ' + onScreen + ' expected ' + pts,
              )
            }
            start ??= performance.now()
          },
        })
        if (j === moves.length - 1) {
          score += shotPoints(L, shot.after)
          count++
          babies += shot.after.kids.length
          await p.waitForFunction(
            (n) => Number(document.getElementById('score')?.textContent.replaceAll(',', '')) === n,
            score,
            { timeout: 7600 },
          )
        } else {
          await p.waitForFunction(
            (n) =>
              document.querySelectorAll('#pips .used').length === n &&
              document.querySelector('[data-act=skip]')?.disabled === false,
            j + 1,
            { timeout: 7000 },
          )
        }
      }
      await p.locator('[data-act=skip]:enabled').waitFor({ timeout: 7500 })
      console.log(
        'attempt',
        attempt,
        'course',
        i + 1,
        'key',
        L.key,
        'time left',
        await seconds(),
        'score',
        score,
      )
      if (i === 4 || i === 12) await snap(label + '-board-' + i)
    }
    if (attempt === 2) assert.ok(count >= 12)
    await p.locator('.scoreboard').waitFor({ timeout: 161000 })
    const elapsed = (performance.now() - start) / 1000
    assert.ok(elapsed > 148 && elapsed < 153)
    await p.waitForTimeout(518)
    const d = await save()
    if (attempt === 1) first = score
    best = Math.max(best, score)
    assert.equal(d.firstDaily[key], first)
    assert.equal(d.daily[key], best)
    assert.equal(
      d.clears.reduce((a, b) => a + b, 0),
      0,
    )
    assert.equal(d.playtime, 0)
    const recap = await p.locator('.scoreboard .recap').textContent()
    assert.ok(recap.includes(babies + '마리') && recap.includes(count + '코스'))
    console.log(
      key,
      'elapsed',
      elapsed.toFixed(3),
      'courses',
      count,
      'chicks',
      babies,
      'first',
      first,
      'best',
      best,
    )
    await snap(label + '-result-' + attempt)
  }
  const download = p.waitForEvent('download', { timeout: 13000 })
  await click('card')
  const f = await download
  assert.equal(f.suggestedFilename(), 'penguins-' + key + '-' + best + '.png')
  await f.saveAs('../visuals/' + label + '-card.png')
  await click('home', 515)
  await goto()
  await click('daily', 416)
  const pair = await p.locator('.daily-records').innerText()
  assert.ok(pair.includes(first.toLocaleString('ko-KR')) && pair.includes(best.toLocaleString('ko-KR')))
  console.log('OK both daily scores survived reload and did not change the story.')
} catch (error) {
  console.log((await p.locator('#ui').innerText()).slice(0, 420))
  await snap(label + '-failure')
  throw error
} finally {
  await finish()
}
