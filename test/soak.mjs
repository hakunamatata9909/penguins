import { setup } from './session.mjs'
import assert from 'node:assert/strict'
const label = process.env.LABEL || 'soak'
const { p, goto, snap, finish } = await setup({
  size: process.env.SIZE || '1100x710',
  dpr: Number(process.env.DPR) || 1,
})

// Render every type of scene repeatedly in a separate offline browser. Compare
// like-for-like after all the lazy-loaded rooms have been shown once.
try {
  await goto()
  await p.evaluate(() => {
    a.data.clears.fill(7)
    a.data.mastered = a.data.ending = true
    a.data.quality = 'high'
    a.data.sound = a.data.music = false
    a.resize()
    a.home()
    a.save.save()
  })
  const rounds = Number(process.argv[2]) || 5
  const info = []
  for (let loop = 0; loop < rounds; loop++) {
    info.push(
      await p.evaluate(async () => {
        const r = w.renderer
        const run = async () => {
          a.view.since = 1.8
          a.view.tick(1 / 30)
          a.view.draw()
          await new Promise(requestAnimationFrame)
        }
        for (let j = 0; j < 25; j++) {
          a.load(j)
          a.hint()
          a.aim(a.hints[0].aim)
          await run()
        }
        for (let j = 0; j < 7; j++) {
          a.gallery(j)
          await run()
        }
        a.handle('wardrobe')
        await run()
        a.home()
        await run()
        return {
          geometries: r.info.memory.geometries,
          textures: r.info.memory.textures,
          programs: r.info.programs.length,
          calls: r.info.render.calls,
          actualBirds: w.actors.children.length,
          children: w.overlay.children.length,
          buttons: document.querySelectorAll('button').length,
        }
      }),
    )
  }
  console.table(info)
  const first = info[0]
  for (const item of info.slice(1)) {
    assert.equal(item.actualBirds, 13)
    for (const key of ['geometries', 'textures', 'programs', 'children', 'buttons'])
      assert.equal(item[key], first[key], key + ' grew after re-entering')
  }
  console.log('OK', 34 * info.length, 'scene entries. Stable object and renderer counts.')
  await snap(label + '-village')
} finally {
  await finish()
}
