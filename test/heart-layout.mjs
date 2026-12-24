import { setup } from './session.mjs'
import assert from 'node:assert/strict'
const { p, finish, click, goto } = await setup({ size: '390x844' })
try {
  await p.addInitScript(() =>
    localStorage.setItem(
      'penguins-together.v1',
      JSON.stringify({
        v: 2,
        clears: Array(14).fill(7),
        continueId: 14,
        resume: { id: 14, board: 2, moves: [], lost: 2 },
      }),
    ),
  )
  await goto()
  await click('start', 660)
  const failed = []
  for (const [width, height] of [
    [390, 844],
    [360, 740],
    [320, 568],
    [344, 275],
    [360, 470],
    [528, 320],
    [568, 320],
    [375, 667],
    [412, 915],
    [844, 390],
    [768, 1024],
    [1440, 900],
    [1280, 800],
    [720, 1060],
    [640, 480],
    [720, 540],
    [375, 526],
    [812, 375],
    [800, 600],
    [820, 820],
    [1024, 768],
    [1600, 900],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(140)
    const gap = await p.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect()
      const pair = (x, y) => {
        const a = rect(x),
          b = rect(y)
        if (!a.width || !b.width) return 20
        return Math.floor(Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom))
      }
      const titleGap = Math.min(
        ...Array.from(document.querySelectorAll('.mission'), (m) => {
          const n = m.querySelector('.mission-name')
          return Math.floor(m.clientWidth - n.getBoundingClientRect().width)
        }),
      )
      return [
        pair('#attempts', '.stage-plate'),
        pair('.missions', '#note'),
        pair('#pips', '#note'),
        pair('.missions', '#attempts'),
        pair('.missions', '.stage-plate'),
        pair('#pips', '[data-act=undo]'),
        titleGap,
      ]
    })
    console.log(width, height, gap)
    if (Math.min(...gap) < 1) failed.push([width, height, gap])
  }
  assert.deepEqual(failed, [])
} finally {
  await finish()
}
