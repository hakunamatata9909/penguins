import { setup } from './session.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { pad } from '../src/math.js'
const label = process.env.LABEL || 'moments'
const { p, snap, goto, click, finish } = await setup({
  size: '390x844',
  mobile: true,
  dpr: Number(process.env.DPR) || 1,
})

try {
  await goto()
  await p.evaluate(() => {
    if (!window.a) throw Error('Development build required.')
    window.requestAnimationFrame = () => 0
    a.data.clears.fill(7)
    a.data.ending = a.data.mastered = true
  })
  await p.waitForTimeout(155)
  const photos = []
  const sizes = ['390x844', '1280x720', '320x568', '568x320', '645x645', '852x393']
  for (let n = 1; n <= 25; n++) {
    const size = sizes[(n - 1) % sizes.length]
    const [width, height] = size.split('x').map(Number)
    await p.setViewportSize({ width, height })
    const before = await p.evaluate((n) => {
      a.data.scarf = (n - 1) % 6
      a.data.quality = n % 2 ? 'high' : 'low'
      a.data.motion = n % 4 !== 0
      a.resize()
      a.load(n - 1)
      a.hint()
      const plan = a.hints.slice()
      a.hint()
      for (const s of plan) {
        a.fire(s)
        a.shotTime = s.t + 0.01
        a.flow(0, 0)
        a.view.tick(0.1)
      }
      for (let i = 0; i < 122; i++) {
        if (!a.popup) a.flow(1 / 60, 1 / 60)
        else a.wait += 1 / 60
        a.view.tick(1 / 60)
      }
      if (a.popup !== 'result' || !a.state.done) throw Error('Failed setup')
      if (n === 8 || n === 13) {
        a.award.bits = n === 8 ? 1 : 5
        a.ui.result()
      }
      document.getAnimations().forEach((a) => {
        if (a.effect.getTiming().iterations === 1) a.finish()
      })
      a.view.draw()
      return {
        storage: JSON.stringify(a.data),
        textures: a.world.renderer.info.memory.textures,
        tiles: a.view.birds.length,
      }
    }, n)
    const layout = await p.evaluate(() => {
      const camera = document.querySelector('.souvenir')
      const r = camera.getBoundingClientRect(),
        s = document.querySelector('.success')
      const t = document.createRange()
      t.selectNodeContents(s.querySelector('h2'))
      const h = t.getBoundingClientRect()
      return [
        r.left - h.right,
        s.scrollHeight - s.clientHeight,
        r.width,
        document.elementFromPoint(r.x + 5, r.y + r.height / 2)?.closest('button') === camera,
      ]
    })
    if (n <= 12 || n === 25) await snap(label + '-ui' + n)
    assert.ok(
      layout[0] > 1 && layout[1] <= 2 && layout[2] >= 31 && layout[3],
      n + ' ' + size + ' ' + JSON.stringify(layout),
    )
    const pending = p.waitForEvent('download')
    await click('card', 39)
    const f = await pending
    assert.equal(f.suggestedFilename(), 'penguins-rescue-' + pad(n) + '.png')
    const file = '../visuals/' + label + '-' + pad(n) + '.png'
    await f.saveAs(file)
    const photo = sharp(file)
    const meta = await photo.metadata()
    assert.deepEqual([meta.width, meta.height], [1000, 1200])
    photos.push({
      input: await photo.resize(210, 252).png().toBuffer(),
      left: ((n - 1) % 5) * 210,
      top: Math.floor((n - 1) / 5) * 252,
    })
    const after = await p.evaluate(() => ({
      storage: JSON.stringify(a.data),
      textures: a.world.renderer.info.memory.textures,
      tiles: a.view.birds.length,
    }))
    assert.deepEqual(after, before)
    console.log(n, size, before.tiles + ' birds', layout.map((x) => Number(x).toFixed(1)).join(' '))
  }
  await sharp({ create: { width: 1050, height: 1260, channels: 3, background: '#132439' } })
    .composite(photos)
    .png()
    .toFile('../visuals/' + label + '-sheet.png')
} finally {
  await finish()
}
