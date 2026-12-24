import assert from 'node:assert/strict'
import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'

const mobile = process.argv.includes('mobile')
const label = process.env.LABEL || 'recover'
const { p, goto, finish, snap, click, stroke, startDrag, move, endDrag } = await setup({
  size: process.env.SIZE || (mobile ? '390x844' : '1280x720'),
  mobile,
})
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('penguins-together.v1')))
const lose = () =>
  p.evaluate(async () => {
    const c = document.querySelector('#world')
    const gl = c.getContext('webgl2')
    const ext = gl.getExtension('WEBGL_lose_context')
    if (!ext) throw new Error('Missing test extension')
    const lost = new Promise((resolve) =>
      c.addEventListener('webglcontextlost', () => resolve(), { once: true }),
    )
    const restored = new Promise((resolve) =>
      c.addEventListener('webglcontextrestored', () => resolve(), { once: true }),
    )
    ext.loseContext()
    await lost
    await new Promise((resolve) => setTimeout(resolve, 270))
    ext.restoreContext()
    await restored
  })
try {
  await goto()
  await click('start', 616)
  await startDrag(188, 294)
  await move(216, 194)
  await p.locator('#pips.aiming').waitFor()
  await lose()
  await p.locator('.pause-panel').waitFor()
  await endDrag(true)
  assert.equal((await save()).resume.moves.length, 0)
  await click('resume', 620)
  await snap(label + '-restored')
  const a = solution(levels[0])[0]
  await stroke(a)
  await p.locator('.success').waitFor()
  assert.equal((await save()).clears[0], 7)
  await click('next', 760)
  const b = solution(levels[1])[0]
  await stroke(b)
  await p.waitForTimeout(128)
  await lose()
  await p.locator('.pause-panel').waitFor()
  await click('resume', 750)
  await p.locator('[data-act="undo"]:enabled').waitFor()
  assert.equal((await save()).resume.moves.length, 1)
  assert.equal(await p.locator('#kids').innerText(), '2/3')
  await snap(label + '-after-slide')
  console.log(
    'OK WebGL resources restored both while aiming and during a glide. Neither shot is committed twice.',
  )
} finally {
  await finish()
}
