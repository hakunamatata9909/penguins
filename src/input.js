import { clamp, ease, wrap } from './math.js'
import { launch } from './physics.js'

// Use the fixed fork centre even when the cradle and bird slide backward.
// Pointer-down only arms the shot. It must never choose the launch axis.
export const SLING_HEIGHT = 0.65
export const pivot = (world, s) => world.sample(s.x, s.z, SLING_HEIGHT)
export const aimLength = (world) => clamp(Math.min(world.width * 0.46, world.height * 0.34), 104, 264)

// A penguin against a wall still needs room to reach full tension. Compress
// only the distance scale; the bearing is always the opposite screen ray.
function pullScale(world, s, ux, uy) {
  const o = pivot(world, s)
  const reach = (pos, dir, size, gutter) => {
    if (!dir) return Infinity
    const gap = dir < 0 ? pos : size - pos
    return Math.max(1, gap - Math.min(gap * 0.71, gutter)) / Math.abs(dir)
  }
  const span = Math.min(
    aimLength(world),
    reach(o.x, ux, world.width, 20),
    reach(o.y, uy, world.height, clamp(world.height * 0.19, 70, 110)),
  )
  const start = Math.min(6, 0.12 * span)
  return { span, start, dead: Math.min(12, start + (span - start) * 0.06) }
}
export function deltaAim(world, s, dx, dy) {
  const d = Math.hypot(dx, dy)
  if (!d) return { angle: 0, power: 0 }
  const ux = dx / d,
    uy = dy / d
  const { span, start, dead } = pullScale(world, s, ux, uy)
  const { x, y } = world.sample(s.x, s.z)
  // A short ray avoids unprojecting across the horizon on a captured drag.
  const hit = world.ground(x - 8 * ux, y - 8 * uy)
  return {
    angle: Math.atan2(hit.x - s.x, s.z - hit.z),
    power: d < dead ? 0 : clamp((d - start) / (span - start)),
  }
}
export function hintDelta(world, s, aim) {
  const a = world.sample(s.x, s.z)
  const b = world.sample(s.x + Math.sin(aim.angle), s.z - Math.cos(aim.angle))
  const len = Math.hypot(a.x - b.x, a.y - b.y) || 1
  const ux = (a.x - b.x) / len,
    uy = (a.y - b.y) / len
  const { span, start } = pullScale(world, s, ux, uy)
  const distance = start + aim.power * (span - start)
  return { x: ux * distance, y: uy * distance }
}

const headingClose = (target, value) => Math.abs(wrap(target.angle - value.angle)) < 0.103
export const matchesHint = (target, value) =>
  headingClose(target, value) && Math.abs(target.power - value.power) < 0.077
export function hintFeedback(world, state, goal, current) {
  const a = hintDelta(world, state, goal),
    b = hintDelta(world, state, current)
  const angle = wrap(Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x))
  const target = '목표 ' + Math.round(goal.power * 100) + '%'
  if (headingClose(goal, current))
    return (goal.power > current.power ? '조금 더 길게' : '조금 더 짧게') + '  ·  ' + target
  if (Math.abs(angle) > 2.63) return '반대로 당겨 봐  ·  ' + target
  const x = a.x / Math.hypot(a.x, a.y) - b.x / Math.hypot(b.x, b.y)
  const y = a.y / Math.hypot(a.x, a.y) - b.y / Math.hypot(b.x, b.y)
  const side = Math.abs(x) > Math.abs(y) ? (x > 0 ? '오른쪽' : '왼쪽') : y > 0 ? '아래' : '위'
  return side + (side.endsWith('쪽') ? '으로' : '로') + ' 조금 당겨  ·  ' + target
}
// Small, predictable corrections make aiming on glass practical. Never accept
// an assist that crosses open water or drops a catch in the raw preview.
export function assist(L, s, aim) {
  const direct = launch(L, s, aim)
  const options = [...L.kids.filter((o, i) => !s.kids.includes(i)), ...L.jets, ...L.gates, L.home]
  if (!s.fish) options.push(L.fish)
  let best = direct,
    score = 0
  if (direct.done && direct.after.fish) return best
  for (const target of options) {
    const d = Math.hypot(target.x - s.x, target.z - s.z)
    const angle = Math.atan2(target.x - s.x, s.z - target.z)
    const diff = wrap(angle - aim.angle)
    const limit = clamp(0.45 / Math.max(1, d), 0.026, 0.072)
    if (d < 1.2 || Math.abs(diff) > limit) continue
    // Feather the edge of the assist cone. Never pull a viable line onto
    // another bearing just because the finger passed near a target.
    const pull = 1 - ease(0.22, 1, Math.abs(diff) / limit)
    const cur = launch(L, s, { ...aim, angle: aim.angle + diff * pull })
    if (
      cur.fail ||
      (direct.after.awake && !cur.after.awake) ||
      cur.after.kids.length < direct.after.kids.length ||
      (direct.done && !cur.done) ||
      (direct.after.fish && !cur.after.fish) ||
      direct.after.kids.some((i) => !cur.after.kids.includes(i)) ||
      (!direct.fail &&
        cur.done === direct.done &&
        cur.after.awake === direct.after.awake &&
        cur.after.kids.length === direct.after.kids.length &&
        cur.after.fish === direct.after.fish)
    )
      continue
    let w =
      1 - Math.abs(diff) / limit + 4 * Number(cur.done) + 1.5 * cur.after.kids.length + Number(cur.after.fish)
    if (w > score) {
      best = cur
      score = w
    }
  }
  return best
}
export class Input {
  constructor(app) {
    this.app = app
    this.id = null
    this.drag = null
    this.origin = null
    this.keys = new Set()
    const c = (this.canvas = app.world.canvas)
    c.addEventListener('contextmenu', (e) => e.preventDefault())
    c.addEventListener('pointerdown', (e) => this.down(e))
    c.addEventListener('pointermove', (e) => this.move(e))
    c.addEventListener('pointerup', (e) => this.up(e))
    c.addEventListener('lostpointercapture', (e) => {
      if (this.id === e.pointerId) this.cancel()
    })
    c.addEventListener('pointercancel', (e) => {
      if (this.id === e.pointerId) this.cancel()
    })
    window.addEventListener('keydown', (e) => this.key(e, true))
    window.addEventListener('keyup', (e) => this.key(e, false))
    window.addEventListener('blur', () => this.cancel())
  }
  cancel() {
    const id = this.id
    this.id = null
    this.drag = null
    this.shown = null
    this.origin = null
    this.keyboard = null
    this.swivel = null
    this.keys.clear()
    this.app.preview = null
    this.app.intent = null
    if (id !== null && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id)
  }
  // Save the pair the player actually saw, not the latest unpainted pointer
  // sample. A touch roll can arrive as either a final move or an up.
  present() {
    if (this.drag?.active && this.app.preview && this.shown?.drag !== this.drag) {
      this.shown = { drag: this.drag, path: this.app.preview }
    }
  }
  startingAim() {
    const a = this.app
    if (a.hints?.length) return { ...a.hints[0].aim }
    return { angle: a.L.id === 0 && !a.state.move ? 0 : -(a.world.bearing || 0), power: 0.7 }
  }
  down(e) {
    if (e.button === 2) {
      this.cancel()
      return
    }
    const dress = this.app.page === 'wardrobe' && !this.app.popup
    if (e.button !== 0 || !e.isPrimary || this.id !== null || (!dress && !this.app.canAim())) return
    e.preventDefault()
    this.app.sound.unlock()
    if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur()
    this.cancel()
    if (!dress) this.app.settleCamera()
    this.id = e.pointerId
    const center = dress ? { x: e.clientX, y: e.clientY } : pivot(this.app.world, this.app.state)
    this.origin = { ...center, pressX: e.clientX, pressY: e.clientY, charged: false }
    if (dress) this.swivel = { start: this.app.view.turn }
    this.canvas.setPointerCapture(e.pointerId)
  }
  move(e) {
    if (this.id !== e.pointerId || !this.origin) return
    // A second mouse button commonly arrives as a move during capture.
    if (e.buttons & 2) return this.cancel()
    const dx = e.clientX - this.origin.x,
      dy = e.clientY - this.origin.y
    if (this.swivel) {
      if (Math.abs(dx) > 3) this.swivel.moved = true
      if (this.swivel.moved)
        this.app.view.swivel(
          this.swivel.start + (dx * 6.283) / Math.min(this.app.world.width, this.app.world.height * 0.72),
        )
      return
    }
    if (!this.app.canAim()) return
    const press = this.origin
    const moved = Math.hypot(e.clientX - press.pressX, e.clientY - press.pressY)
    if (!this.drag?.active && moved < (e.pointerType === 'touch' ? 6 : 3)) return
    if (this.drag && dx === this.drag.dx && dy === this.drag.dy) return
    this.drag = { dx, dy, active: this.drag?.active ?? false }
    const aim = deltaAim(this.app.world, this.app.state, dx, dy)
    if (!aim.power) {
      this.app.preview = this.app.intent = null
      this.shown = null
      return
    }
    this.drag.active = true
    this.app.aim(aim, true)
    // One chime per pull, even if the pointer wobbles around the limit.
    if (!this.origin.charged && this.app.preview?.aim?.power >= 0.995) {
      this.origin.charged = true
      this.app.sound?.play('charged')
    }
  }
  up(e) {
    if (this.id !== e.pointerId) return
    if (e.button === 2) return this.cancel()
    if (this.swivel) {
      this.move(e)
      if (!this.swivel.moved) {
        this.app.view.swivel(0)
        this.app.view.happy = 0.79
        this.app.sound.play('chirp')
      }
      this.cancel()
      return
    }
    // A fingertip can roll slightly when lifting. Keep the preview that was
    // on screen, except when the release was a real movement or a cancel.
    const dx = e.clientX - this.origin.x,
      dy = e.clientY - this.origin.y
    const seen = this.shown?.drag
    // Touch lift can wobble. A mouse always uses the exact release point.
    const preserve =
      e.pointerType !== 'mouse' &&
      seen &&
      Math.hypot(dx - seen.dx, dy - seen.dy) <= (e.pointerType === 'touch' ? 5.25 : 3) &&
      deltaAim(this.app.world, this.app.state, dx, dy).power > 0
    if (!preserve) this.move(e)
    const p = preserve ? this.shown.path : this.app.preview
    const tapped = !this.drag || !this.drag.active
    this.cancel()
    if (p && this.app.canAim()) this.app.fire(p)
    else if (tapped && this.app.canAim()) this.app.tap()
  }
  key(e, down) {
    const k = e.code
    if (down && !e.repeat) this.app.sound.unlock()
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (!down) this.keys.delete(k)
    if (down && k === 'Escape') {
      if (this.app.preview || this.origin) this.cancel()
      else this.app.back()
      return
    }
    if (down && this.app.page === 'wardrobe' && !this.app.popup && ['ArrowLeft', 'ArrowRight'].includes(k)) {
      e.preventDefault()
      this.app.view.swivel(this.app.view.turn + (k === 'ArrowLeft' ? -0.314 : 0.314))
      return
    }
    if (
      down &&
      !e.repeat &&
      this.app.page === 'album' &&
      !this.app.popup &&
      ['ArrowLeft', 'ArrowRight'].includes(k)
    ) {
      e.preventDefault()
      this.app.handle(k === 'ArrowLeft' ? 'page-0' : 'page-1')
      return
    }
    if (e.target.tagName === 'BUTTON' && ['Space', 'Enter'].includes(k) && !this.app.preview) return
    if (!this.app.canAim() || this.id !== null || !down) return
    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'KeyR', 'KeyZ', 'KeyH'].includes(
        k,
      )
    )
      e.preventDefault()
    else return
    if (e.repeat) return
    if (k === 'KeyR') this.app.restart(this.app.guided)
    if (k === 'KeyZ') this.app.undo()
    if (k === 'KeyH') this.app.hint()
    if (k.startsWith('Arrow')) {
      this.app.settleCamera()
      this.keyboard ??= this.startingAim()
      this.keys.add(k)
      this.step(0.019)
    }
    if (k === 'Space' || k === 'Enter') {
      if (!this.app.preview) {
        this.app.settleCamera()
        this.keyboard = this.startingAim()
        this.app.aim(this.keyboard)
        return
      }
      const path = this.app.preview
      this.cancel()
      this.app.fire(path)
    }
  }
  step(dt) {
    if (!this.keyboard || !this.keys.size || !this.app.canAim()) return
    const has = (k) => Number(this.keys.has('Arrow' + k))
    this.keyboard = {
      angle: this.keyboard.angle + dt * 1.48 * (has('Right') - has('Left')),
      power: clamp(this.keyboard.power + dt * 0.52 * (has('Up') - has('Down')), 0.06, 1),
    }
    this.app.aim(this.keyboard)
  }
}
