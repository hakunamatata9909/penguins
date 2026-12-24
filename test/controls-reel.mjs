// Tutorial footage only. The cursor, touch marker and captions are
// overlaid on the actual game to illustrate the input events.
import { setup } from './session.mjs'
import { renderSound } from './synthesis.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import sharp from 'sharp'
import { camera } from './projection.mjs'
import { pivot } from '../src/input.js'
import { levels } from '../src/levels.js'
const mouse = process.argv.includes('mouse')
const dir = mouse ? '../visuals/pull-mouse' : '../visuals/pull-touch'
const [width, height, scale] = mouse ? [1280, 720, 1] : [390, 844, 2]
const { x: bx, y: by } = pivot(camera({ width, height }), levels[0].start)
const [sw, sh] = mouse ? [256, 144] : [195, 422]
const { p, ctx, goto, startDrag, move, endDrag, finish } = await setup({
  size: width + 'x' + height,
  mobile: !mouse,
  dpr: scale,
})
const cdp = await ctx.newCDPSession(p)
const full = process.argv.includes('full')
const frames = 720
const ff = (args, stream = false) =>
  spawn(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-y', ...args], {
    stdio: [stream ? 'pipe' : 'ignore', 'ignore', 'inherit'],
    windowsHide: true,
  })
let writer, done
try {
  await fs.mkdir(dir, { recursive: true })
  await goto()
  await p.evaluate(() => {
    if (!window.a) throw Error('Use npm run dev and unset FINAL.')
    window.requestAnimationFrame = () => 0
  })
  await p.waitForTimeout(140)
  await p.evaluate((mouse) => {
    const scene = (window.scene = { t: 0, ev: [], anim: new Map() })
    a.sound.unlock = () => {}
    a.sound.play = (type, c = 0, pan = 0) => scene.ev.push([scene.t, type, c, pan])
    a.sound.setTheme = (n) => scene.ev.push([scene.t, 'track', n])
    a.sound.glide = (speed = 0) => scene.ev.push([scene.t, 'glide', speed])
    a.data.quality = 'high'
    a.resize(true)
    a.handle('start')
    a.view.clock = 0.4
    a.view.since = 0.68
    const tip = document.createElement('div')
    const spot = document.createElement('div')
    document.body.append(tip, spot)
    spot.style.cssText =
      'position:fixed;z-index:300;pointer-events:none;transform:translate(-50%,-50%);width:31px;height:31px;border-radius:100%;border:2.5px solid white;box-shadow:0 1px 4px #042848a6,0 0 0 2.5px #193e72be;background:radial-gradient(circle,#ffffffde 24%,#08b8c981 27%);opacity:0'
    tip.style.cssText =
      'position:fixed;z-index:301;pointer-events:none;transform:translate(-50%,-50%);left:50%;top:85.3%;max-width:96vw;box-sizing:border-box;border:1px solid #99ece6ad;border-radius:24px;color:white;box-shadow:0 2px 7px #0f213d44;background:#0a2b53e8;padding:8px 16px;font:17px/1.22 Jua,sans-serif;text-align:center;white-space:nowrap'
    if (mouse) {
      tip.style.top = '84%'
      tip.style.fontSize = '22px'
      spot.style.cssText =
        'position:fixed;z-index:300;pointer-events:none;transform:translate(-4px,-4px);width:32px;height:36px;filter:drop-shadow(0 2px 2px #153562a8);opacity:0'
      spot.innerHTML =
        '<svg viewBox="0 0 32 36"><path d="M4 4L26 19L16 20L22 31L16 34L10 23L4 30Z" stroke="#112946" stroke-linejoin="round" stroke-width="2.5" fill="currentColor"/></svg>'
    }
    for (const e of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'])
      document.addEventListener(
        e,
        (ev) => {
          if (e === 'pointerdown') scene.hold = true
          if (mouse || e !== 'pointermove' || scene.hold) {
            if (mouse && e === 'pointermove') scene.off = Infinity
            spot.style.left = ev.clientX + 'px'
            spot.style.top = ev.clientY + 'px'
          }
          if (e === 'pointerup' || e === 'pointercancel') {
            scene.hold = false
            scene.off = scene.t
          }
        },
        true,
      )
    scene.paint = (n) => {
      const t = (scene.t = n / 60)
      if (!a.popup) a.flow(1 / 60, 1 / 60)
      else if (a.popup === 'result') a.wait += 1 / 60
      a.view.tick(1 / 60)
      a.view.draw()
      a.input.present()
      const caption =
        t < 2.6
          ? mouse
            ? '위로 당기면 아래로 출발!'
            : '왼쪽으로 당기면 오른쪽으로 출발!'
          : t < 4.9
            ? '한 수 되돌리고 다시 해 볼까요?'
            : t < 7.27
              ? mouse
                ? '이번엔 왼쪽으로 당겨 봐요'
                : '이번엔 아래로 당겨 봐요'
              : '손을 놓으면 온 가족이 집으로!'
      const op = (value) => Math.min(1, Math.max(0, value))
      const mark = t < 2.6 ? [0, 2.6] : t < 4.9 ? [2.6, 4.9] : t < 7.27 ? [4.9, 7.27] : [7.27, 9.35]
      tip.textContent = caption
      tip.style.opacity = op(Math.min(t - mark[0], mark[1] - t) / 0.18)
      if (mouse) spot.style.color = scene.hold ? '#52ffe4' : 'white'
      spot.style.opacity = scene.hold ? 1 : op(1 - (t - (scene.off ?? -2)) / 0.23)
      for (const x of document.getAnimations()) {
        if (!scene.anim.has(x)) {
          scene.anim.set(x, t)
          x.pause()
        }
        x.currentTime = 1000 * (t - scene.anim.get(x))
      }
      return [
        a.page,
        a.popup,
        a.state.move,
        a.state.kids.length,
        a.state.done,
        a.preview?.aim.power,
        a.data.clears[0],
      ]
    }
  }, mouse)
  const ease = (x) => x * x * (3 - 2 * x)
  let slide
  if (full) {
    writer = ff(
      [
        '-framerate',
        '60',
        '-f',
        'image2pipe',
        '-vcodec',
        'png',
        '-i',
        'pipe:0',
        '-an',
        '-c:v',
        'libx264',
        '-crf',
        '16',
        '-pix_fmt',
        'yuv420p',
        '-preset',
        'fast',
        '-threads',
        '5',
        '-filter_threads',
        '2',
        '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,fade=t=out:st=11.72:d=0.28',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        dir + '/v.mp4',
      ],
      true,
    )
    done = once(writer, 'close')
  }
  const points = [25, 90, 127, 180, 242, 265, 326, 376, 414, 457, 510, 555, 632, 690]
  const sheet = []
  for (let n = 0; n < frames; n++) {
    if (mouse) {
      if (n === 34) await startDrag(bx, by)
      if (n >= 40 && n <= 102) await move(bx, by - 250 * ease((n - 40) / 62))
      if (n >= 218 && n < 248) {
        const b = await p.locator('[data-act=undo]').boundingBox()
        const r = ease((n - 218) / 29)
        await move(bx + (b.x + b.width / 2 - bx) * r, by - 250 + (b.y + b.height / 2 - by + 250) * r)
      }
    } else {
      if (n === 40) await startDrag(bx, by)
      if (n >= 44 && n <= 102) await move(bx - 184 * ease((n - 44) / 58), by)
    }
    if (n === 144) await endDrag()
    if (n === 248) {
      const b = await p.locator('[data-act=undo]').boundingBox()
      assert.equal(await p.locator('[data-act=undo]').isEnabled(), true, 'undo unavailable')
      await startDrag(b.x + b.width / 2, b.y + b.height / 2)
    }
    if (n === 258) await endDrag()
    if (mouse) {
      if (n === 306) await startDrag(bx, by)
      if (n >= 312 && n <= 387) {
        const r = ease((n - 312) / 75)
        await move(bx - 164 * r, by)
      }
    } else {
      if (n === 308) await startDrag(bx, by)
      if (n >= 312 && n <= 382) await move(bx, by + 118 * ease((n - 312) / 70))
    }
    if (n === 435) await endDrag()
    slide = await p.evaluate((n) => scene.paint(n), n)
    if (n === 129) assert.equal(Math.round(slide[5] * 100), 100)
    if (n === 289) assert.equal(slide[2], 0)
    if (n === 409) assert.equal(Math.round(slide[5] * 100), 66)
    if (n === 690) assert.ok(slide[6] === 7 && slide[1] === 'result')
    if (!full && !points.includes(n)) continue
    const raw = Buffer.from(
      (
        await cdp.send('Page.captureScreenshot', {
          format: 'png',
          optimizeForSpeed: true,
          fromSurface: true,
          clip: { x: 0, y: 0, width, height, scale },
        })
      ).data,
      'base64',
    )
    if (full && !writer.stdin.write(raw)) await once(writer.stdin, 'drain')
    if (points.includes(n)) {
      const meta = await sharp(raw).metadata()
      assert.deepEqual([meta.width, meta.height], [width * scale, height * scale])
      console.log(n, JSON.stringify(slide))
      const k = sheet.length
      sheet.push({
        input: await sharp(raw).resize(sw, sh).png().toBuffer(),
        left: (k % 7) * sw,
        top: Math.floor(k / 7) * sh,
      })
    }
  }
  if (full) writer.stdin.end()
  await sharp({ create: { width: sw * 7, height: sh * 2, channels: 3, background: 'white' } })
    .composite(sheet)
    .png()
    .toFile(dir + '/overview.png')
  const events = await p.evaluate(() => scene.ev)
  assert.equal(events.filter((e) => e[1] === 'charged').length, 1)
  assert.equal(events.filter((e) => e[1] === 'shoot').length, 2)
  const audio = await renderSound(p, dir + '/sound.wav', { duration: 12, events })
  console.log('Sound', audio.db, audio.peak)
  if (full) {
    assert.equal((await done)[0], 0)
    const mix = ff([
      '-i',
      dir + '/v.mp4',
      '-i',
      dir + '/sound.wav',
      '-c:v',
      'copy',
      '-af',
      'volume=10dB,afade=t=in:st=0:d=0.08,afade=t=out:st=11.4:d=0.6',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      '-t',
      '12',
      dir + '/final.mp4',
    ])
    assert.equal((await once(mix, 'close'))[0], 0)
  }
} finally {
  if (writer && !writer.stdin.writableEnded) writer.stdin.end()
  await finish()
}
