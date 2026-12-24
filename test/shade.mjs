import assert from 'node:assert/strict'
import { setup } from './session.mjs'

const { p, goto, click, finish, snap } = await setup({ size: '950x1025' })
const label = process.env.LABEL || 'shade'
try {
  await p.addInitScript(() =>
    localStorage.setItem('penguins-together.v1', JSON.stringify({ v: 2, clears: Array(11).fill(7) })),
  )
  await goto()
  await click('start', 900)
  assert.equal(await p.locator('.stage-plate b').innerText(), 'STAGE 12')
  for (const [width, height] of [
    [950, 1025],
    [390, 844],
    [320, 568],
    [360, 470],
    [844, 390],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(300)
    const stats = await p.evaluate(() => {
      const bar = document.querySelector('.missions')
      const container = getComputedStyle(bar).position === 'static' ? bar.offsetParent : bar
      const rect = container.getBoundingClientRect()
      const css = getComputedStyle(bar, '::before')
      const top = document.querySelector('.game-top').getBoundingClientRect()
      return {
        from: Math.round(rect.top + parseFloat(css.top)),
        to: Math.round(rect.bottom - parseFloat(css.bottom)),
        left: Math.round(rect.left + parseFloat(css.left)),
        right: Math.round(rect.right - parseFloat(css.right)),
        rowEnd: Math.round(Math.max(top.bottom, bar.getBoundingClientRect().bottom)),
        shaded:
          css.backgroundImage.includes('gradient') && css.zIndex === '-1' && css.pointerEvents === 'none',
      }
    })
    console.log(width, height, stats)
    assert.ok(stats.shaded && stats.from <= 0 && stats.left === 0 && stats.right === width)
    assert.ok(stats.to >= stats.rowEnd && stats.to <= stats.rowEnd + 18)
    await snap(label + '-' + width)
    if (width === 950) {
      await p.screenshot({
        path: '../visuals/' + label + '-detail.png',
        clip: { x: 0, y: 0, width, height: stats.to + 65 },
      })
    }
  }
  await click('pause', 300)
  assert.ok(await p.locator('.pause-panel').isVisible())
} finally {
  await finish()
}
