import { setup } from './session.mjs'
import { pathToFileURL } from 'node:url'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { levels, solution } from '../src/levels.js'

const entry = path.resolve(process.argv[2] || 'dist/index.html')
const html = await readFile(entry, 'utf8')
const bytes = Buffer.byteLength(html)
assert.ok(bytes < 4000000)
assert.equal(html.includes('window.guide='), false)

for (const embed of [false, true]) {
  const { p, snap, finish, stroke } = await setup({
    size: embed ? '380x704' : '1320x825',
    mobile: embed,
    dpr: embed ? Number(process.env.DPR) || 2 : 1,
  })
  try {
    let frame = p
    if (embed) {
      // A local, opaque iframe. This deliberately denies localStorage.
      const wrapper = path.resolve('../visuals/frame-' + (process.env.LABEL || 'local') + '.html')
      await writeFile(
        wrapper,
        '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0}iframe{border:0;width:100%;height:100%;position:fixed;inset:0}</style><iframe id="test" sandbox="allow-scripts" src="' +
          pathToFileURL(entry).href +
          '"></iframe>',
      )
      await p.goto(pathToFileURL(wrapper).href)
      frame = p.frameLocator('#test')
    } else await p.goto(pathToFileURL(entry).href)
    await frame.locator('[data-act=start]').waitFor({ state: 'visible', timeout: 12000 })
    if (embed) await frame.locator('.nosave').waitFor({ state: 'visible' })
    await p.waitForTimeout(530)
    await snap((process.env.LABEL || 'local') + (embed ? '-embedded-home' : '-file-home'))
    if (embed) await frame.locator('[data-act=start]').tap()
    else await frame.locator('[data-act=start]').click()
    await p.waitForTimeout(835)
    const s = solution(levels[0])[0]
    await stroke(s)
    await frame.locator('.success').waitFor({ state: 'visible', timeout: 8500 })
    await p.waitForTimeout(660)
    await snap((process.env.LABEL || 'local') + (embed ? '-embedded-win' : '-file-win'))
    assert.equal(await frame.locator('.success .won').count(), 3)
    if (embed) {
      for (const [width, height] of [
        [380, 704],
        [568, 320],
        [320, 568],
        [748, 477],
        [1180, 712],
      ]) {
        await p.setViewportSize({ width, height })
        await frame.locator('.success .souvenir').tap()
        const pop = frame.locator('.print-view[open]')
        await pop.waitFor()
        const pic = pop.locator('img')
        await pic.evaluate((img) => img.decode())
        assert.equal(await pic.evaluate((img) => img.naturalWidth), 1000)
        assert.equal(await pop.locator('a').getAttribute('download'), 'penguins-rescue-01.png')
        const shape = await pop.evaluate((el) => [
          el.scrollWidth - el.clientWidth,
          el.scrollHeight - el.clientHeight,
        ])
        // Capture in CSS pixels. Chrome's device-scale screenshot override can
        // leak into the coordinates of a just-resized out-of-process iframe.
        await p.screenshot({
          path: '../visuals/' + (process.env.LABEL || 'embed') + '-photo-' + width + '.png',
          scale: 'css',
        })
        console.log('embedded photo', width, height, 'scroll excess', shape)
        assert.ok(shape.every((n) => n <= 1))
        const center = await pop.locator('button').evaluate((b) => {
          const q = b.getBoundingClientRect()
          const x = q.left + q.width * 0.5,
            y = q.top + q.height * 0.5
          return { x, y, clear: document.elementFromPoint(x, y) === b }
        })
        assert.ok(center.clear)
        if (height === 320) await p.keyboard.press('Escape')
        else await p.touchscreen.tap(Math.round(center.x), Math.round(center.y))
        await pop.waitFor({ state: 'detached' })
        await frame.locator('.success').waitFor()
      }
      await frame.locator('[data-act=next]').tap()
      await frame.locator('.stage-plate').filter({ hasText: '02' }).waitFor()
    }
    console.log('OK', embed ? 'opaque frame' : 'standalone file', bytes, 'bytes. No network calls.')
  } finally {
    await finish()
  }
}
