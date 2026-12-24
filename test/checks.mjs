import assert from 'node:assert/strict'
import { camera } from './projection.mjs'
import { restore } from '../src/store.js'
import { levels, PER_CHAPTER, solution } from '../src/levels.js'
import { setup } from './session.mjs'
// End-to-end checks use an isolated browser profile and a local file. No gameplay code injection.
const mobile = process.argv.includes('mobile'),
  prefix = mobile ? 'tap' : 'mouse'
const { p, ctx, goto, click, drag, finish, snap, stroke, startDrag, move, endDrag } = await setup({
  size: mobile ? '390x844' : '1280x756',
  mobile,
})
const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
const wait = (ms) => p.waitForTimeout(ms)
const waitFor = (selector) => p.locator(selector).first().waitFor({ state: 'visible', timeout: 11000 })
const afterMove = (n) =>
  p.waitForFunction(
    (n) => JSON.parse(localStorage.getItem('penguins-together.v1')).resume?.moves.length === n,
    n,
    { timeout: 6900 },
  )
const shot = async (s, scale = 1, extra) => {
  await stroke({ ...s, aim: { ...s.aim, power: s.aim.power * scale } }, extra)
}
const press = (k) => p.keyboard.press(k)
const has = (selector) => p.locator(selector).count()
try {
  await goto()
  assert.equal(!!(await p.evaluate(() => window.a)), !process.env.FINAL)
  await click('stats', 335)
  await waitFor('.stats')
  await click('map', 335)
  assert.equal(await has('.stage-row:disabled'), PER_CHAPTER - 1)
  await click('tab-4', 345)
  assert.equal(await has('.stage-row:disabled'), PER_CHAPTER)
  await snap(prefix + '-locked')
  await press('Escape')
  await waitFor('.stats')
  await click('back', 280)
  await click('options', 301)
  for (let k of ['music', 'sound', 'motion']) {
    await click('toggle-' + k, 312)
    assert.equal((await read())[k], false)
    await click('toggle-' + k, 312)
    assert.equal((await read())[k], true)
  }
  for (let k of ['low', 'high', 'auto']) {
    await click('quality-' + k, 311)
    assert.equal((await read()).quality, k)
  }
  await click('guide', 326)
  await waitFor('.how')
  await click('back', 326)
  await click('credits', 322)
  await click('back', 326)
  await click('back', 227)
  await click('wardrobe', 432)
  assert.equal(await has('.swatch.locked'), 5)
  await click('dress-5', 110)
  assert.match(await p.locator('.fitting').textContent(), /한밤의 별 미리 보기.*75개 더/)
  assert.equal((await read()).scarf, 0)
  await drag(132, 9, { x: mobile ? 109 : 320, y: mobile ? 313 : 388 })
  await snap(prefix + '-spin')
  await press('ArrowLeft')
  assert.equal(await has('.swatch.wearing.locked'), 1)
  await click('home', 500)
  await click('start', 760)
  const start = p.viewportSize()
  let x = start.width * 0.42,
    y = start.height * 0.58
  await startDrag(x, y)
  await move(x + 53, y - 106)
  await waitFor('#pips.aiming')
  if (mobile) await endDrag(true)
  else {
    await press('Escape')
    await endDrag()
  }
  assert.equal((await read()).resume.moves.length, 0)
  if (mobile) await drag(2, 1)
  else {
    const s = levels[0].start
    const pos = camera(p.viewportSize()).sample(s.x, s.z)
    await p.mouse.click(pos.x, pos.y)
  }
  await wait(120)
  assert.equal((await read()).resume.moves.length, 0)
  await startDrag(x, y)
  await move(x - 32, y - 71)
  await p.setViewportSize({ width: start.height, height: start.width })
  await wait(314)
  await endDrag()
  await wait(271)
  assert.equal((await read()).resume.moves.length, 0)
  await p.setViewportSize(start)
  await wait(540)
  await click('pause', 349)
  await click('options', 333)
  await click('back', 343)
  await waitFor('.pause-panel')
  await click('resume', 359)
  await click('hint', 738)
  await waitFor('#helper')
  await snap(prefix + '-guide')
  await press('h')
  await wait(223)
  assert.ok(await p.locator('#helper').isHidden())
  for (let i = 1; i <= 3; i++) {
    const s = (await read()).resume
    const from = restore({ resume: s }, levels[0]).at(-1)?.after || levels[0].start
    await stroke({ from, aim: { angle: Math.PI / 2, power: 0.1 } })
    if (i !== 3) await afterMove(i)
    await wait(125)
  }
  await waitFor('.retry')
  await wait(400)
  await snap(prefix + '-retry')
  await click('undo', 249)
  assert.equal((await read()).resume.moves.length, 2)
  await click('reset', 534)
  await afterMove(0)
  await click('hint', 473)
  const matched = async () => {
    await waitFor('#helper.matched')
    await snap(prefix + '-match')
  }
  await shot(solution(levels[0])[0], 0.967, { check: matched })
  await waitFor('.success')
  await wait(829)
  await snap(prefix + '-won')
  assert.equal((await read()).clears[0], 7)
  await click('next', 792)
  let path = solution(levels[1])
  await shot(path[0])
  await afterMove(1)
  assert.equal(await p.locator('button[data-act=undo]').isEnabled(), true)
  await click('undo', 236)
  await afterMove(0)
  assert.equal(await p.locator('button[data-act=undo]').isEnabled(), false)
  await shot(path[0])
  await afterMove(1)
  const checkpoint = (await read()).resume
  await goto()
  await click('start', 732)
  assert.deepEqual((await read()).resume, checkpoint)
  assert.equal(await p.locator('#kids').textContent(), '2/3')
  await click('hint', 369)
  await waitFor('#helper')
  await shot(path[1])
  await waitFor('.success')
  assert.equal((await read()).clears[1], 7)
  await click('map', 357)
  await click('back', 300)
  await click('wardrobe', 439)
  assert.equal(await has('.swatch.locked'), 4)
  await click('dress-1', 320)
  assert.equal((await read()).scarf, 1)
  await click('dress-3', 125)
  assert.match(await p.locator('.fitting').textContent(), /24개 더/)
  assert.equal((await read()).scarf, 1)
  await click('home', 464)
  await goto()
  assert.equal((await read()).scarf, 1)
  await click('stats', 414)
  await snap(prefix + '-stats')
  const portrait = { width: 404, height: 830 }
  await p.setViewportSize(portrait)
  await wait(380)
  await click('back', 250)
  await click('map', 348)
  await click('choose-0', 799)
  await press('ArrowUp')
  await wait(123)
  await press('Space')
  await waitFor('.success')
  console.log(
    'OK',
    prefix,
    'map, settings, touch/pointer cancel, pause, hint, failure+undo, saved continuation, wardrobe and keyboard',
  )
  // A sandbox that denies storage should remain playable. Only the test page is affected.
  await ctx.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage not available', 'SecurityError')
      },
    }),
  )
  await goto()
  await waitFor('.nosave')
  await click('start', 758)
  await shot(solution(levels[0])[0])
  await waitFor('.success')
  await click('next', 683)
  assert.match(await p.locator('.stage-plate').innerText(), /STAGE 02/)
  console.log('OK', prefix, 'no-storage play')
} catch (err) {
  await snap(prefix + '-error')
  console.log((await p.locator('#ui').innerText()).slice(0, 560))
  throw err
} finally {
  await finish()
}
