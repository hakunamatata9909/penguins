import * as T from 'three'
import { Sculpt, mesh, spriteTex } from './sculpt.js'
import { TAU, ease, mix } from './math.js'

// From left to right, one enamel star for each chapter. The front inset and
// snowy rim are built separately so the edges catch the light as they turn.
const lamps = [
  [-2.773, 2.149, 0.44, 0.275, 0xff93aa],
  [-1.541, 2.712, 0.153, 0.316, 0x71edd9],
  [0, 3.077, -0.07, 0.411, 0xfff0b9],
  [1.541, 2.712, 0.153, 0.316, 0x7ce2ff],
  [2.773, 2.149, 0.44, 0.275, 0xd9adff],
]
function medal(tint) {
  const s = new Sculpt()
  const star = new T.Shape()
  for (let j = 0; j < 10; j++) {
    const angle = (TAU * j) / 10,
      r = j % 2 ? 0.555 : 1
    const x = r * Math.sin(angle),
      y = r * Math.cos(angle)
    if (j) star.lineTo(x, y)
    else star.moveTo(x, y)
  }
  star.closePath()
  const body = (c, d, r, z, b, kind) => {
    const g = new T.ExtrudeGeometry(star, {
      depth: d,
      bevelSegments: 4,
      bevelThickness: b,
      bevelSize: b,
      curveSegments: 10,
    })
    s.add(g.scale(r, r, 1).translate(0, 0, z), c, kind)
  }
  body(0xecfaff, 0.185, 1, -0.142, 0.089, 4)
  body(tint, 0.064, 0.818, 0.093, 0.067, 7)
  s.oval([-0.259, 0.167, 0.231], [0.101, 0.056, 0.048], 0xffffff, 7, 0, 9, 5, (x, y, z) => [
    x,
    0.95 * y + 0.8 * x,
    z,
  ])
  return s.geo()
}

function stage() {
  const s = new Sculpt(0.93)
  for (let side of [-1, 1]) {
    const mound = (x, y, z, w, h, d) =>
      s.oval([x * side, y, z], [w, h, d], 0xe9f6ff, 6, 0, 23, 13, (x, y, z) => [x, y * (1 - 0.178 * y), z])
    mound(1.213, 0.148, 1.112, 1.23, 0.758, 0.877)
    mound(2.364, 0.006, 1.148, 0.917, 0.515, 1.04)
    mound(3.793, -0.21, 0.697, 0.986, 0.524, 1.356)
    for (let [x, z, h, r, a, c] of [
      [3.5, 0.368, 1.19, 0.296, -0.205, 0x6bdced],
      [3.837, 0.405, 0.814, 0.223, -0.447, 0xcab4ff],
      [3.194, 0.637, 0.627, 0.189, 0.115, 0x89acff],
    ]) {
      const base = new T.CylinderGeometry(r * 0.903, r, h * 0.84, 6).translate(0, h * 0.42, 0)
      const tip = new T.CylinderGeometry(0.001, r * 0.914, h * 0.192, 6).translate(0, h * 0.933, 0)
      s.add(base.rotateZ(a * side).translate(x * side, 0, z), c, 4)
      s.add(tip.rotateZ(a * side).translate(x * side, 0, z), 0xe6fffe, 4)
    }
  }
  return s.geo()
}

function strings() {
  const s = new Sculpt()
  for (let i = 0; i < lamps.length - 1; i++) {
    const [x, y, z] = lamps[i],
      [toX, toY, toZ] = lamps[i + 1]
    const pts = []
    for (let k = 0; k <= 12; k++) {
      const p = k / 12,
        bend = Math.sin(Math.PI * p)
      const v = [mix(x, toX, p), mix(y, toY, p) - 0.134 * bend, mix(z, toZ, p) - 0.048]
      pts.push(v)
      if (k === 4 || k === 6 || k === 8) {
        const r = k === 6 ? 0.058 : 0.027
        s.oval(v, [r, r, r], 0xedffff, 7, 0, 9, 6)
      }
    }
    s.tube(pts, 0.012, 0xcefcff, 7, 0, 6, 16)
  }
  return s.geo()
}

// Co-ordinates of the six pairs in the photo, arranged near to far.
// A second tier of snow lifts the smallest children above the front row.
const seats = [
  [0.397, 4.284, 0, 0.636],
  [1.158, 3.607, 0, 0.814],
  [1.994, 3.077, 0, 0.761],
  [2.707, 1.433, 0.319, 0.653],
  [1.011, 1.18, 0.753, 0.647],
  [1.933, 1.071, 0.637, 0.668],
]
export class Constellation {
  constructor(w) {
    this.w = w
    this.group = new T.Group()
    this.halos = new T.Group()
    w.scenery.add(this.group)
    w.overlay.add(this.halos)
    mesh(stage(), w.snowMat, this.group)
    this.lights = new T.Group()
    this.group.add(this.lights)
    this.cord = mesh(strings(), w.snowMat, this.lights)
    const map = spriteTex(96, (ctx) => {
      const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(0.34, '#ffffff83')
      g.addColorStop(0.69, '#ffffff22')
      g.addColorStop(1, '#ffffff00')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 96, 96)
    })
    this.stars = lamps.map(([x, y, z, r, tint]) => {
      const body = mesh(medal(tint), w.snowMat, this.lights, x, y, z, r)
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map,
          color: tint,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
      this.halos.add(halo)
      return { body, halo }
    })
  }
  show(v) {
    this.group.visible = this.halos.visible = v
    if (v) this.w.shared.region.value = 6
  }
  frame(view, t, moving, photo) {
    const { birds, w } = view
    const still = photo || !moving
    const clock = still ? 0.28 : t
    const time = photo ? 0 : view.since
    const wide = !photo && w.aspect >= 1.25
    const reveal = still ? 1 : ease(0, 1.21, time)
    const halfWidth = photo
      ? 3.248
      : wide
        ? Math.max(5.919, 2.765 * w.aspect)
        : Math.max(3.196, 4.425 * w.aspect)
    const halfHeight = halfWidth / w.aspect
    const lens = (halfHeight / Math.tan((Math.PI * 17.5) / 180)) * (1.096 - 0.096 * reveal)
    const pivot = photo ? 1.625 : wide ? 1.77 : 1.824
    const angle = (photo ? 0.177 : 0.146) + 0.021 * (1 - reveal)
    w.look(
      view.toward.set(0, pivot, 2.9),
      view.from.set(
        still ? 0 : 0.167 * Math.sin(0.47 * t),
        pivot + lens * Math.sin(angle),
        2.9 + lens * Math.cos(angle),
      ),
      35,
      wide ? 0.306 : 0.5,
      photo ? 0.5 : wide ? 0.47 : 0.478,
    )

    const sway = 0.042 * Math.sin(clock * 1.486)
    this.lights.position.y = this.halos.position.y = sway
    this.cord.visible = still || time > 1.09
    for (let i = 0; i < this.stars.length; i++) {
      const { body, halo } = this.stars[i]
      const [x, y, z, r] = lamps[i]
      const inTime = still ? 1 : ease(0.125 + i * 0.165, 0.544 + i * 0.165, time)
      const pulse = 1 + 0.217 * Math.sin(inTime * Math.PI) + 0.019 * Math.cos(clock * 2.3 + i)
      body.position.set(x, y - 0.34 * (1 - inTime), z)
      body.visible = halo.visible = inTime > 0.022
      body.rotation.set(
        -0.126,
        0.286 * Math.sin(clock * 1.78 + i * 0.956) + x * 0.053,
        0.132 * Math.sin(clock * 1.124 + i) - x * 0.08,
      )
      body.scale.setScalar(r * inTime * pulse)
      halo.position.copy(body.position)
      halo.position.z -= 0.182
      halo.scale.setScalar(5.77 * r * inTime)
      halo.material.opacity = 0.563 + 0.165 * Math.cos(clock * 2.311 + i)
    }
    const jump = still ? 0 : 0.117 * Math.sin(Math.PI * ease(1.01, 1.63, time))
    birds[0].act(clock, 0, 2.858, 0.036 * Math.sin(clock * 0.97), 0, 0.507, jump, {
      size: 1.495,
      time,
      pitch: 0.148,
      look: 0.133 * Math.sin(clock * 1.39),
      wave: 0.365 + 0.349 * Math.cos(2.733 * clock),
      smile: 1,
    })
    for (let j = 1; j < birds.length; j++) {
      const b = birds[j]
      const idx = (j - 1) >> 1,
        side = j % 2 ? -1 : 1
      const [x, z, y, size] = seats[idx]
      const leap = still ? 0 : Math.max(0, Math.cos(time * 3.203 - 0.937 * j)) ** 6
      const cheer = 0.327 + 0.19 * Math.cos(2.43 * clock + 1.628 * j) + 0.375 * leap
      b.act(
        clock,
        side * x,
        z,
        -side * (0.09 + 0.119 * x) + 0.086 * Math.sin(clock * 0.981 + j),
        0,
        cheer,
        0.154 * leap,
        {
          time,
          size: size / Math.pow(b.factor, 0.72),
          high: y,
          pitch: 0.234,
          smile: 1,
          roll: 0.087 * Math.cos(clock * 1.557 + j * 2.37),
        },
      )
    }
  }
}
