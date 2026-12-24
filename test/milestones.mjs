// Find the last star by revisiting the first course. Also cover players
// who open the map before watching a newly earned ending.
import { setup } from './session.mjs'
import assert from 'node:assert/strict'

const { p, goto, finish, click, snap } = await setup({
  size: process.env.SIZE || '390x844',
  mobile: true,
  dpr: 2,
})
const label = process.env.LABEL || 'milestones'
const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
try {
  await goto()
  for (const which of ['star', 'main-map', 'star-map']) {
    const star = which !== 'main-map'
    await p.evaluate((star) => {
      const k = 'penguins-together.v1'
      const old = JSON.parse(localStorage.getItem(k))
      const clears = Array(25).fill(7)
      if (star) clears[0] = 5
      else clears.fill(0, 14)
      Object.assign(old, {
        clears,
        ending: star,
        mastered: false,
        scarf: 0,
        playtime: 790,
        firstTime: star ? 534 : null,
        fullTime: null,
        resume: null,
        continueId: star ? 0 : 14,
        best: clears.map((v) => (v ? 2 : 0)),
      })
      localStorage.setItem(k, JSON.stringify(old))
    }, star)
    await goto()
    await click('start', 265)
    const id = star ? 0 : 14
    assert.equal((await saved()).resume.id, id)
    await p.keyboard.press('h')
    for (let n = 1; n <= 3; n++) {
      await p.locator('[data-act=hint][aria-pressed=true]:enabled').waitFor()
      await p.keyboard.press('Space')
      await p.locator('#pips.aiming').waitFor()
      await p.keyboard.press('Space')
      await p.waitForFunction(
        ({ id, n }) => {
          const d = JSON.parse(localStorage.getItem('penguins-together.v1'))
          return d.clears[id] === 7 || d.resume?.moves.length === n
        },
        { id, n },
      )
      if ((await saved()).clears[id] === 7) break
    }
    await p.locator('.success').waitFor()
    assert.match(await p.locator('[data-act=next]').innerText(), /엔딩 보기/)
    if (star) {
      await click('wear-5')
      assert.equal((await saved()).scarf, 5)
    }
    if (which.endsWith('map')) {
      await click('map', 390)
      await p.locator('.map-panel').waitFor()
      await snap(label + '-' + which)
      assert.ok(
        await p.locator('.map-panel [data-act=replay]').isVisible(),
        'Newly earned ending is reachable from map',
      )
      await click('replay', 270)
    } else await click('next', 270)
    await p.locator('[data-page=ending]').waitFor()
    const d = await saved()
    assert.ok(d.ending)
    assert.equal(d.mastered, star)
    assert.ok(star ? d.fullTime > 790 && d.firstTime === 534 : d.firstTime > 790 && d.fullTime === null)
    assert.match(
      await p.locator('.final-title h2').innerText(),
      star ? /별빛을 모은 가족/ : /이제, 우리 모두 함께/,
    )
    await goto()
    await p.locator('[data-page=home]').waitFor()
    await click('map')
    await click('replay')
    await p.locator('[data-page=album]').waitFor()
    assert.equal(await p.locator('.book-nav').innerText(), star ? '7 / 7' : '4 / 4')
    assert.deepEqual(await saved(), d)
    console.log('OK', which, 'ending acknowledged, completion times retained, gallery replay on reload.')
  }
} finally {
  await finish()
}
