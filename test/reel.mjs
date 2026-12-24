// Local gameplay montage. The camera, graphics, sound and HUD are from the
// game. We script the swipes, arrange the save state between cuts, and step
// animations at a fixed 60 Hz. This is not a real-time player benchmark.
import { setup } from './session.mjs'
import { renderSound } from './synthesis.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const label = process.env.LABEL || 'reel'
const dir = '../visuals/' + label
const full = process.argv.includes('full')
const rate = 60
const shots = [
  { tag: 'morning', duration: 2.4, scarf: 0 },
  { tag: 'first', stage: 1, start: 0, releases: [1.04], duration: 3.1, scarf: 0 },
  { tag: 'picnic', stage: 4, start: 1, releases: [0.86, 3.52], duration: 6.9, scarf: 0 },
  { tag: 'breeze', stage: 8, start: 1, releases: [0.85], duration: 2.8, scarf: 1 },
  { tag: 'lights', stage: 15, start: 0, releases: [0.92], duration: 3.7, scarf: 3 },
  { tag: 'dream', stage: 25, start: 1, releases: [0.96], duration: 3.7, scarf: 4 },
  { tag: 'scarf', duration: 2.7, scarf: 0 },
  { tag: 'stamp', duration: 2.2, scarf: 4 },
  { tag: 'night', duration: 2.5, scarf: 4 },
]
const total = shots.reduce((n, s) => n + Math.round(s.duration * rate), 0)
assert.equal(total, rate * 30)
const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const run = (args, pipe = false) =>
  spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: [pipe ? 'pipe' : 'ignore', 'ignore', 'inherit'],
    windowsHide: true,
  })
await fs.mkdir(dir, { recursive: true })
const scale = Number(process.env.DPR) || (full ? 1.5 : 1)
const { p, goto, finish, ctx } = await setup({ size: '1280x720', dpr: scale })
const cdp = await ctx.newCDPSession(p)
let writer, done
try {
  await goto()
  await p.evaluate(() => {
    if (!window.a) throw Error('The capture requires a development build')
    window.requestAnimationFrame = () => 0
  })
  await p.waitForTimeout(178)
  await p.evaluate(() => {
    const movie = (window.movie = { clock: 0, events: [], silent: false, animations: new Map(), last: -1 })
    const push = (...args) => {
      if (!movie.silent) movie.events.push([movie.clock, ...args])
    }
    a.sound.unlock = () => {}
    a.sound.play = (type, count = 0, pan = 0) => push(type, count, pan)
    a.sound.setTheme = (i) => push('track', i)
    a.sound.glide = (speed = 0) => push('glide', speed)
    a.data.quality = 'high'
    a.resize(true)
    let seed = 9129651
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    movie.advance = (dt) => {
      if (a.page === 'play' && !a.popup) a.flow(dt, dt)
      else if (a.popup === 'result') a.wait += dt
      a.view.tick(dt)
    }
    movie.enter = (s, offset) => {
      movie.clock = offset / 60
      movie.offset = offset
      movie.last = -1
      movie.s = s
      movie.next = 0
      movie.animations.clear()
      document.getAnimations().forEach((x) => x.cancel())
      a.view.clock = s.tag === 'morning' ? 0.065 : Math.max(0.3, offset / 60)
      a.data.scarf = s.scarf
      a.data.clears.fill(0)
      a.data.clears.fill(7, 0, s.stage ? s.stage - 1 : s.tag === 'morning' ? 0 : 20)
      a.data.ending = !!a.data.clears[14]
      a.data.mastered = false
      if (s.stage) {
        a.load(s.stage - 1)
        a.hint()
        const run = (movie.route = a.hints.slice())
        a.hint()
        movie.silent = true
        for (let j = 0; j < s.start; j++) {
          a.fire(run[j])
          while (a.shot) movie.advance(1 / 60)
        }
        a.view.since = Math.max(a.view.since, 0.63)
        for (let j = 0; j < 50; j++) movie.advance(1 / 60)
        movie.silent = false
        if (s.tag === 'first') a.sound.play('go')
      } else {
        if (s.tag === 'morning' || s.tag === 'night') a.home()
        if (s.tag === 'scarf') a.handle('wardrobe')
        if (s.tag === 'stamp') a.handle('album-3')
      }
      a.view.tick(0)
      movie.animation(s.tag === 'morning')
    }
    movie.animation = (settle = false) => {
      for (const x of document.getAnimations()) {
        if (!movie.animations.has(x)) {
          movie.animations.set(x, movie.clock - (settle ? 2 : 0))
          x.pause()
        }
        x.currentTime = Math.max(0, 1000 * (movie.clock - movie.animations.get(x)))
      }
    }
    movie.tap = (i) => {
      const { position: o, scale } = a.view.birds[i].obj
      const b = w.sample(o.x, o.z, o.y + scale.y * (i ? 0.68 : 0.83))
      a.view.greeting.respond(a.view, b.x, b.y)
    }
    movie.step = (n) => {
      const s = movie.s,
        t = n / 60
      movie.clock = (movie.offset + n) / 60
      if (s.tag === 'morning' && n === 39) movie.tap(1)
      if (s.tag === 'night' && n === 49) movie.tap(0)
      if (s.tag === 'scarf') {
        if (n === 24) a.handle('dress-2')
        if (n === 94) a.handle('dress-4')
        if (n >= 38 && n <= 134) {
          const u = (n - 38) / 96
          a.view.swivel(-1.13 * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u))
        }
      }
      if (s.stage && movie.next < s.releases.length) {
        const release = s.releases[movie.next]
        const power = release - t
        if (power <= 0.799 && a.canAim()) {
          const planned = movie.route[s.start + movie.next]
          const f = Math.min(1, Math.max(0, (0.8 - power) / 0.433))
          const k = f * f * (3 - 2 * f)
          const target = s.tag === 'first' ? 0.66 : planned.aim.power
          a.aim({ angle: planned.aim.angle, power: 0.084 + (target - 0.084) * k })
          if (power <= 0.001) {
            if (
              a.preview.fail ||
              a.preview.done !== planned.done ||
              a.preview.after.kids.length !== planned.after.kids.length
            )
              throw Error(s.tag + ' missed a live release')
            a.fire(a.preview)
            movie.next++
          }
        }
      }
      movie.advance(1 / 60)
      movie.animation()
    }
  })
  if (full) {
    writer = run(
      [
        '-framerate',
        String(rate),
        '-f',
        'image2pipe',
        '-vcodec',
        'png',
        '-i',
        'pipe:0',
        '-an',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '16',
        '-preset',
        'fast',
        '-threads',
        '6',
        '-filter_threads',
        '2',
        '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,fade=t=out:st=29.60:d=0.4',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        dir + '/video.mp4',
      ],
      true,
    )
    done = once(writer, 'close')
  }
  let offset = 0
  const start = performance.now()
  const sheet = []
  for (const s of shots) {
    await p.evaluate(([s, offset]) => movie.enter(s, offset), [s, offset])
    const frames = Math.round(s.duration * rate)
    for (let n = 0; n < frames; n++) {
      const still = n % 24 === 11 || n === frames - 1
      if (!full && !still) continue
      const snap = await p.evaluate((n) => {
        for (let j = movie.last + 1; j <= n; j++) movie.step(j)
        movie.last = n
        a.view.draw()
        return {
          page: a.page,
          popup: a.popup,
          move: a.state?.move,
          kids: a.state?.kids.length,
          actions: movie.next,
        }
      }, n)
      if (n === frames - 1) {
        if (s.stage) assert.equal(snap.actions, s.releases.length)
        if (s.tag === 'picnic') assert.equal(snap.popup, 'result')
        console.log(
          s.tag,
          offset + n + 1,
          '/',
          total,
          snap,
          Math.round((performance.now() - start) / 1000) + 's',
        )
      }
      const raw = (
        await cdp.send('Page.captureScreenshot', {
          format: 'png',
          optimizeForSpeed: true,
          fromSurface: true,
          clip: { x: 0, y: 0, width: 1280, height: 720, scale },
        })
      ).data
      const frame = Buffer.from(raw, 'base64')
      if (offset === 0) {
        const meta = await sharp(frame).metadata()
        assert.deepEqual([meta.width, meta.height], [1280 * scale, 720 * scale])
      }
      if (full && !writer.stdin.write(frame)) await once(writer.stdin, 'drain')
      if (still) {
        const filename = s.tag + '-' + String(n).padStart(3, '0')
        if (!full || s.tag === 'picnic' || n === frames - 1)
          await fs.writeFile(dir + '/' + filename + '.png', frame)
        const i = sheet.length
        sheet.push({
          input: await sharp(frame).resize(256, 144).png().toBuffer(),
          left: (i % 5) * 256,
          top: Math.floor(i / 5) * 144,
        })
      }
    }
    offset += frames
  }
  if (full) writer.stdin.end()
  const events = await p.evaluate(() => movie.events)
  await fs.writeFile(dir + '/events.json', JSON.stringify(events))
  await sharp({
    create: { width: 1280, height: Math.ceil(sheet.length / 5) * 144, channels: 3, background: '#14315a' },
  })
    .composite(sheet)
    .png()
    .toFile(dir + '/story.png')
  const { db, peak } = await renderSound(p, dir + '/audio.wav', { duration: 30, events })
  console.log({ db, peak, events: events.length })
  if (full) {
    assert.equal((await done)[0], 0)
    const composer = run([
      '-i',
      dir + '/video.mp4',
      '-i',
      dir + '/audio.wav',
      '-c:v',
      'copy',
      '-af',
      'volume=11dB,afade=t=in:d=0.1,afade=t=out:st=29.02:d=0.98',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      '-t',
      '30',
      dir + '/penguins.mp4',
    ])
    assert.equal((await once(composer, 'close'))[0], 0)
  }
} finally {
  if (writer && writer.exitCode == null) writer.kill()
  await finish()
}
