import * as T from 'three'
import { Sculpt, mesh } from './sculpt.js'
import { solidMaterial } from './birds.js'
import { drawDistance, springTime, remainingDraw, MAX_DRAW } from './sling-motion.js'
import { SLING_HEIGHT, pivot, deltaAim } from './input.js'
import { ease } from './math.js'

const fork = 1.19,
  seat = 0.08,
  grip = 0.64,
  back = 0.78,
  wrapDepth = 0.41
const navy = 0x153260,
  ice = 0xd9ffff,
  mint = 0x10d6ca,
  red = 0xdb2047

// A fixed fork and a padded cradle which travels with the adult.
// Everything stays in the actor pass for shadows and reflections.
export class Sling {
  constructor(world) {
    this.root = new T.Group()
    world.actors.add(this.root)
    const mat = solidMaterial(world.shared, { side: T.DoubleSide })
    const frame = new Sculpt()
    const arch = [
      [-fork, 0.34, seat],
      [-0.94, 0.16, -0.47],
      [0, 0.11, -0.85],
      [0.94, 0.16, -0.47],
      [fork, 0.34, seat],
    ]
    frame.tube(arch, 0.119, navy, 4, 0, 10, 26)
    frame.tube(
      arch.map(([x, y, z]) => [x, y + 0.074, z]),
      0.055,
      mint,
      4,
      0,
      8,
      26,
    )
    for (const x of [-fork, fork]) {
      for (const [y, r, h, color] of [
        [0.09, 0.296, 0.095, navy],
        [0.19, 0.263, 0.083, mint],
        [0.42, 0.197, 0.344, navy],
        [0.61, 0.205, 0.124, red],
        [0.766, 0.218, 0.123, ice],
        [0.85, 0.133, 0.06, mint],
      ]) {
        frame.oval([x, y, seat], [r, h, r], color, 4, 0, 16, 9)
      }
    }
    mesh(frame.geo(), mat, this.root)
    // Keep this centre marker aligned with the pointer's cancellation zone.
    const pin = new Sculpt()
    pin.oval([0, -0.029, 0], [0.236, 0.034, 0.236], navy, 4, 0, 20, 6)
    pin.oval([0, 0, 0], [0.181, 0.023, 0.181], mint, 4, 0, 20, 6)
    pin.oval([0, 0.019, 0], [0.1, 0.016, 0.1], ice, 4, 0, 14, 6)
    this.pin = mesh(pin.geo(), mat, this.root, 0, SLING_HEIGHT, 0)
    const band = new Sculpt()
    band.tube(
      [
        [0, 0, 0],
        [0, 0, 1],
      ],
      0.084,
      red,
      4,
      0,
      12,
      2,
    )
    band.tube(
      [
        [0, 0.042, 0],
        [0, 0.042, 1],
      ],
      0.052,
      0xff664b,
      4,
      0,
      8,
      2,
    )
    const rubber = band.geo()
    this.bands = [-1, 1].map((side) => mesh(rubber, mat, this.root, side * fork, SLING_HEIGHT, seat))
    const tab = new Sculpt()
    const curve = [
      [-grip, 0, wrapDepth],
      [-0.49, 0, 0.15],
      [0, 0, 0],
      [0.49, 0, 0.15],
      [grip, 0, wrapDepth],
    ]
    tab.tube(curve, 0.137, navy, 4, 0, 12, 20)
    tab.tube(
      curve.map(([x, y, z]) => [x, y + 0.07, z - 0.04]),
      0.078,
      red,
      4,
      0,
      10,
      20,
    )
    for (const x of [-grip, grip]) {
      tab.oval([x, 0, wrapDepth], [0.118, 0.143, 0.14], red, 4, 0, 12, 8)
      tab.oval([x, 0, wrapDepth - 0.1], [0.124, 0.151, 0.06], ice, 4, 0, 12, 8)
    }
    tab.oval([0, 0, 0], [0.307, 0.165, 0.179], navy, 4)
    tab.oval([0, 0.135, -0.018], [0.129, 0.048, 0.102], ice, 4, 0, 12, 8)
    this.pouch = mesh(tab.geo(), mat, this.root)
    this.hide()
  }

  hide() {
    this.root.visible = false
    this.power = 0
    this.demo = false
    this.draw = 0
    this.duration = 0
    return 0
  }

  mount(L, s, yaw, power) {
    this.root.visible = true
    this.root.position.set(s.x, 0, s.z)
    this.root.rotation.y = yaw
    this.root.scale.setScalar(1)
    this.demo = false
    this.power = power
    this.draw = power ? drawDistance(L, s, yaw, power) : 0
  }

  release(L, path, motion) {
    if (!motion) return this.hide()
    // The last pointer event can arrive between rendered frames.
    const first = path.frames[0]
    this.mount(L, path.from, first.yaw, path.aim.power)
    this.duration = springTime(this.draw, first.speed)
    return this.duration
  }

  update(a, yaw) {
    const root = this.root
    let draw = 0,
      snap = 0
    if (a.shot) {
      const t = a.shotTime
      if (!root.visible || !a.data.motion || t >= 0.145) return this.hide()
      draw = remainingDraw(this.draw, a.shot.frames[0].speed, this.duration, t)
      if (t >= 0) {
        // The cradle clears the tail and rebounds once between the pegs.
        snap = ease(0, 0.053, t) * (0.76 + 0.19 * Math.sin(t * 42) * this.power)
        root.scale.setScalar(1 - ease(0.062, 0.145, t))
      }
    } else {
      const aim = a.preview ?? a.hints?.[0]
      const demo = !aim && !a.input.origin ? a.ui.demoPull() : null
      if (!aim && !a.input.origin && !demo) return this.hide()
      let power = aim?.aim.power ?? 0
      if (!aim && a.L.id === 0 && !a.state.move) yaw = Math.PI
      if (demo && a.data.motion) {
        const o = pivot(a.world, a.state)
        power = deltaAim(a.world, a.state, demo.x - o.x, demo.y - o.y).power
      }
      this.mount(a.L, a.state, yaw, power)
      this.demo = !!demo
      draw = this.draw
    }

    this.pin.visible = draw > 0.61
    if (this.pin.visible) this.pin.scale.setScalar(ease(0.61, 0.9, draw))
    const z = -back - draw + snap
    this.pouch.position.set(0, SLING_HEIGHT, z)
    const width = 1 - (0.21 * draw) / MAX_DRAW
    for (const b of this.bands) {
      const dx = Math.sign(b.position.x) * grip - b.position.x,
        dz = z + wrapDepth - seat
      b.rotation.y = Math.atan2(dx, dz)
      b.scale.set(width, width, Math.hypot(dx, dz))
    }
    return draw
  }
}
