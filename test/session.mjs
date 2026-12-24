import { chromium } from 'playwright'
import { camera } from './projection.mjs'
import { hintDelta, pivot } from '../src/input.js'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

export const filename = process.env.FINAL ? 'index.html' : 'dev.html'
export const base = pathToFileURL(path.resolve('dist/' + filename)).href
export async function setup(opts = {}) {
  await fs.mkdir('../visuals', { recursive: true })
  await fs.mkdir('../qa', { recursive: true })
  let channel = opts.channel || process.env.CHANNEL || 'chrome'
  const browser = await chromium.launch({
    channel,
    headless: true,
    args: ['--enable-gpu', '--force-color-profile=srgb', '--disable-background-timer-throttling'],
  })
  const dims = (opts.size || '428x846').split('x').map(Number)
  const ctx = await browser.newContext({
    viewport: { width: dims[0], height: dims[1] },
    deviceScaleFactor: opts.dpr || 1,
    hasTouch: !!opts.mobile,
    isMobile: !!opts.mobile,
    offline: true,
    acceptDownloads: true,
  })
  const p = await ctx.newPage(),
    errors = [],
    external = []
  p.setDefaultTimeout(6500)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log('Browser error:', e.stack)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 640))
    }
  })
  p.on('request', (req) => {
    if (/^https?:/i.test(req.url())) external.push(req.url())
  })
  let cdp = await ctx.newCDPSession(p)
  let goto = async (suffix = '') => {
    await p.goto(base + suffix)
    await p.locator('#load').waitFor({ state: 'hidden' })
  }
  const snap = async (n) => p.screenshot({ path: '../visuals/' + n + '.png', timeout: 10000 })
  const check = () => {
    assert.deepEqual(external, [])
    assert.deepEqual(errors, [])
  }
  const click = async (cmd, t = 60) => {
    let b = p.locator('[data-act="' + cmd + '"]:visible').last()
    if (opts.mobile) await b.tap()
    else await b.click()
    if (t) await p.waitForTimeout(t)
  }
  const startDrag = async (x, y) => {
    if (opts.mobile)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 42 }] })
    else {
      await p.mouse.move(x, y)
      await p.mouse.down()
    }
  }
  const move = async (x, y) => {
    if (opts.mobile)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 42 }] })
    else await p.mouse.move(x, y)
  }
  const endDrag = async (cancel = false) => {
    if (opts.mobile)
      await cdp.send('Input.dispatchTouchEvent', {
        type: cancel ? 'touchCancel' : 'touchEnd',
        touchPoints: [],
      })
    else await p.mouse.up()
  }
  const drag = async (dx, dy, options = {}) => {
    let vp = p.viewportSize()
    const x = options.x ?? vp.width * 0.504 - dx * 0.48,
      y = options.y ?? vp.height * 0.521 - dy * 0.44
    await startDrag(x, y)
    await move(x + dx * 0.4, y + dy * 0.4)
    await move(x + dx, y + dy)
    if (options.check) await options.check()
    await endDrag()
  }
  // Pull from the projected center of the penguin on either device.
  const stroke = async ({ from, aim }, options = {}) => {
    const w = camera(p.viewportSize())
    const v = hintDelta(w, from, aim)
    await drag(v.x, v.y, { ...pivot(w, from), ...options })
  }
  const finish = async () => {
    await browser.close()
    check()
  }
  return {
    browser,
    ctx,
    p,
    errors,
    external,
    goto,
    snap,
    click,
    startDrag,
    move,
    endDrag,
    drag,
    stroke,
    check,
    finish,
  }
}
