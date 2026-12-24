import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import sharp from 'sharp'
import { setup } from './session.mjs'
import { albumFor } from '../src/album.js'
import { load } from '../src/store.js'

const mobile = process.argv.includes('mobile')
const label = process.env.LABEL || 'prints'
const { p, goto, click, snap, finish } = await setup({
  size: process.env.SIZE || (mobile ? '390x844' : '1366x768'),
  mobile,
  dpr: Number(process.env.DPR) || 1,
})
const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
const seed = async (n, mastered = false, perfect = false) => {
  await p.evaluate(
    ([n, mastered, perfect]) => {
      const clears = Array(25).fill(0)
      clears.fill(perfect ? 7 : 3, 0, n)
      const key = 'penguins-together.v1'
      const old = JSON.parse(localStorage.getItem(key))
      Object.assign(old, {
        v: 2,
        clears,
        ending: n >= 15,
        mastered,
        scarf: 1,
        playtime: 980.841,
        best: clears.map((x) => (x ? 2 : 0)),
        daily: { '2026-12-10': 875 },
        firstDaily: { '2026-12-10': 275 },
      })
      localStorage.setItem(key, JSON.stringify(old))
    },
    [n, mastered, perfect],
  )
  await goto()
}
try {
  await goto()
  await seed(5)
  await click('map', 360)
  await click('tab-0', 225)
  await click('album-0', 490)
  assert.equal(await p.locator('.book-nav').innerText(), '1 / 1')
  assert.equal(await p.locator('.book-nav .btn').count(), 0)
  await snap(label + '-single')
  await click('back', 371)
  assert.equal(await p.locator('.chapters .selected').getAttribute('data-act'), 'tab-0')
  await click('tab-2', 232)
  assert.ok(await p.locator('[data-act=album-2]').isDisabled())
  await seed(25, false, false)
  await click('map', 360)
  assert.match(await p.locator('.map-title').innerText(), /마지막 엔딩까지 별 25개/)
  await click('replay', 415)
  assert.equal(await p.locator('.book-nav').innerText(), '6 / 6')
  assert.equal(await p.locator('.final-title h2').innerText(), '이제, 우리 모두 함께')
  await seed(25, true, true)
  const prev = await saved(),
    pages = albumFor(load(prev))
  await click('map', 362)
  await click('replay', 433)
  assert.equal(await p.locator('.book-nav').innerText(), '7 / 7')
  await p.keyboard.press('ArrowRight')
  await p.waitForTimeout(439)
  for (let i = 0; i < pages.length; i++) {
    const item = pages[i]
    assert.equal(await p.locator('.final-title h2').textContent(), item.title)
    assert.equal(await p.locator('.book-nav').innerText(), 1 + i + ' / 7')
    const path = '../visuals/' + label + '-' + item.file
    await snap(label + '-album-' + i)
    const pending = p.waitForEvent('download', { timeout: 10000 })
    await click('card', 173)
    const file = await pending
    assert.equal(file.suggestedFilename(), item.file + '.png')
    await file.saveAs(path + '.png')
    const bytes = await fs.readFile(path + '.png')
    const photo = sharp(bytes)
    const { width, height } = await photo.metadata()
    assert.deepEqual([width, height], [1000, 1200])
    const rgba = await photo
      .extract({ left: 40, top: 42, width: 920, height: 798 })
      .resize(92, 80)
      .removeAlpha()
      .raw()
      .toBuffer()
    assert.ok(rgba.some((n) => n > 184) && rgba.some((n) => n < 90), 'missing rendered family')
    assert.deepEqual(await saved(), prev)
    await click('page-1', 443)
    console.log(i + 1, item.title, file.suggestedFilename(), width, height, bytes.length)
  }
  await click('page-0', 442)
  await p.keyboard.press('Escape')
  await p.locator('.map-panel').waitFor()
  await click('tab-2', 312)
  await click('album-2', 419)
  await click('page-1', 440)
  await click('back', 405)
  assert.equal(await p.locator('.chapters .selected').getAttribute('data-act'), 'tab-3')
  assert.deepEqual(await saved(), prev)
  await click('choose-15', 750)
  await snap(label + '-from-album')
  await click('pause', 337)
  await click('home', 467)
  await snap(label + '-from-board')
  console.log(
    'OK gallery, old entries, restrictions, next/previous, original and all-stars endings, resume from map',
  )
} finally {
  await finish()
}
