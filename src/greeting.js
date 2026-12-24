import { clamp, ease } from './math.js'

// Work from the actual projected body sizes. A tap on a small bird in the
// back row still belongs to that bird, even as the camera moves.
export function nearestBird(w, birds, x, y) {
  let index = -1,
    distance = Infinity
  for (const b of birds) {
    const { position: p, scale } = b.obj
    const h = scale.y * (b.chick ? 1.302 : 1.586)
    const base = w.sample(p.x, p.z, p.y)
    const center = w.sample(p.x, p.z, p.y + h * 0.53)
    const half = Math.max(16, base.y - center.y)
    const d = Math.hypot((center.x - x) / Math.max(17, half * 0.88), (center.y - y) / (1.16 * half))
    if (d < 1.068 && d < distance) {
      index = b.index
      distance = d
    }
  }
  return index
}

export class Greeting {
  constructor() {
    this.start = -10
    this.point = 0
    this.look = 0
    this.trackUntil = -1
  }
  follow(x, t) {
    this.point = clamp(x, -1, 1)
    this.trackUntil = t + 1.23
  }
  respond(view, x, y) {
    const { birds, w, clock } = view
    this.start = clock
    const who = nearestBird(w, birds, x, y)
    this.index = Math.max(0, who)
    this.reply = false
    this.side = Math.sign(birds[this.index].obj.position.x)
    this.follow(this.side, clock)
    view.a.sound.play('chirp', 1 + (this.index % 5), this.side * 0.66)
    if (who < 0 || !view.a.data.motion) return
    const target = birds[who]
    const { position: p, scale } = target.obj
    const s = target.chick ? Math.min(1, scale.y * 1.22) : 1
    const height = scale.y * (target.chick ? 1.302 : 1.586)
    const sign = this.side || 1
    const xx = p.x + (target.chick ? 0.03 : 0.58) * sign
    const yy = p.y + height + (target.chick ? 0.279 : 0)
    view.fx.particles.emit(xx, yy, p.z, 0.148 * sign, 1.66 * s, -0.072, 0.889, 0.55 * s, 3, 0xff4872, 1.132)
    for (let j = 0; j < 3; j++) {
      view.fx.particles.emit(
        xx + (0.23 * j - 0.22),
        yy,
        p.z,
        0.578 * (j - 1),
        1.11 + 0.37 * j,
        0,
        0.741,
        0.153 * s,
        2,
        0xffffff,
        1.486,
      )
    }
  }
  tick(view, dt) {
    const v = view.clock
    const target = v < this.trackUntil && !view.a.popup ? this.point : 0
    this.look += (target - this.look) * (1 - Math.exp(-6.827 * dt))
    if (!this.reply && v - this.start >= 0.213 && v - this.start < 0.41) {
      this.reply = true
      if (!view.a.popup) view.a.sound.play('answer', this.index === 0 ? 3 : 1)
    }
  }
  hop(now, i) {
    let wait = i === this.index ? 0 : i === 0 ? 0.176 : i === 1 ? 0.173 : i === 2 ? 0.277 : 0.176 + 0.052 * i
    const u = clamp((now - this.start - wait) / (i === 0 ? 0.712 : 0.512))
    return 4 * u * (1 - u) * (i === this.index ? 1 : i === 0 ? 0.329 : this.index === 0 ? 0.752 : 0.413)
  }
  glance(now) {
    const t = now - this.start
    return (this.side || 0) * ease(0, 0.155, t) * (1 - ease(0.55, 0.971, t))
  }
}
