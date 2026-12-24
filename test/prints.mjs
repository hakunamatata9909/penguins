import assert from 'node:assert/strict'
import sharp from 'sharp'
import { setup } from './session.mjs'

const label = process.env.LABEL || 'prints'
const { p, goto, click, finish } = await setup({ size: '390x844', mobile: true })
try {
  await goto()
  await p.evaluate(() => {
    if (!window.a) throw Error('Use dev build.')
    a.data.clears.fill(7)
    a.data.ending = a.data.mastered = true
    a.data.scarf = 5
    a.data.motion = false
  })
  const warnings = []
  p.on('console', (e) => {
    if (e.text().includes('Card portrait')) warnings.push(e.text())
  })
  for (const scene of [0, 1, 2, 3, 4, 5, 6, 7]) {
    let prev
    for (const [quality, width, height] of [
      ['high', 1272, 714],
      ['low', 320, 568],
    ]) {
      await p.setViewportSize({ width, height })
      const before = await p.evaluate(
        ([scene, quality]) => {
          a.data.quality = quality
          a.resize(true)
          if (scene < 7) a.gallery(scene)
          else {
            a.race()
            Object.assign(a.daily, { kids: 12, score: 2245, courses: 3 })
            a.finishDaily()
          }
          a.view.tick(0)
          a.view.draw()
          const w = a.world
          window.lastPicture = { mirror: w.mirror, light: w.shadowMap }
          return w.renderer.info.memory.textures
        },
        [scene, quality],
      )
      await p.waitForTimeout(311)
      const download = p.waitForEvent('download', { timeout: 10000 })
      await click('card', 97)
      const f = await download
      const file = '../visuals/' + label + '-' + scene + '-' + quality + '.png'
      await f.saveAs(file)
      const info = await p.evaluate(() => {
        const w = a.world
        return [
          w.renderer.info.memory.textures,
          w.shared.reflectionOn.value,
          w.mirror === lastPicture.mirror,
          w.shadowMap === lastPicture.light,
          w.shared.mirror.value === w.mirror.texture,
          w.shared.shadow.value === w.shadowMap.texture,
          w.aspect === w.width / w.height,
        ]
      })
      assert.deepEqual(info, [before, quality === 'high' ? 1 : 0, true, true, true, true, true])
      const pix = await sharp(file)
        .extract({ left: 32, top: 32, width: 936, height: scene === 7 ? 660 : 826 })
        .removeAlpha()
        .raw()
        .toBuffer()
      if (prev) {
        let delta = 0,
          changed = 0
        for (let i = 0; i < pix.length; i++) {
          const d = Math.abs(pix[i] - prev[i])
          if (d > 1) changed++
          delta += d
        }
        console.log(
          'scene',
          scene,
          'MAE',
          +(delta / pix.length).toFixed(4),
          'channels changed',
          changed,
          'retained textures',
          before,
        )
        assert.ok(delta / pix.length < 0.02, 'photo changed with viewport or quality')
      }
      prev = pix
    }
  }
  assert.deepEqual(warnings, [])
  console.log('OK eight high and eight economy prints, buffers restored.')
} finally {
  await finish()
}
