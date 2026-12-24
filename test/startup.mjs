import { setup, base } from './session.mjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const label = process.env.LABEL || 'startup'
const { p, snap, click, goto, finish } = await setup({ size: '390x844', mobile: true, dpr: 2 })
try {
  // Inspect the static, pre-script portion in isolation, without slowing the actual game.
  const source = await fs.readFile(new URL(base), 'utf8')
  await p.setContent(source.slice(0, source.indexOf('<script>')) + '</body></html>')
  const loader = p.locator('.loader img')
  await loader.evaluate((el) => el.decode())
  assert.ok(await loader.evaluate((el) => el.src === document.querySelector('[rel=icon]').href))
  await snap(label + '-load')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await loader.evaluate((el) => el.getAnimations().length), 0)
  await goto()
  const memory = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
  assert.equal((await memory()).motion, false)
  await click('options', 310)
  assert.equal(await p.locator('[data-act=toggle-motion] .on').count(), 0)
  await click('toggle-motion', 320)
  assert.equal((await memory()).motion, true)
  await goto()
  assert.equal((await memory()).motion, true)
  await click('options', 260)
  await click('toggle-motion', 260)
  await click('back', 250)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await goto()
  assert.equal((await memory()).motion, false)
  await click('start', 480)
  await snap(label + '-calm')
  await p.keyboard.press('Space')
  await p.waitForTimeout(185)
  assert.equal(await p.locator('#note .won').count(), 3)
  await p.keyboard.press('Space')
  await p.locator('.success').waitFor()
  await snap(label + '-clear')
  console.log(
    'OK preboot emblem, system reduced motion on a new profile, settings survive OS preference changes, Space clear',
  )
} finally {
  await finish()
}
