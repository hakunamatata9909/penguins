import * as T from 'three'
import { Sculpt, mesh } from './sculpt.js'
import { ease, TAU } from './math.js'
import { PER_CHAPTER } from './levels.js'

// Little outlying islands mark the five chapters. Model them at the origin
// with the waterline at y=0. All fixed parts share a single draw call.
const navy = 0x254374,
  snow = 0xe8f8ff,
  red = 0xef4556,
  blue = 0x578ccd,
  glass = 0x89ffef
const cyl = (s, color, x, y, z, rt, rb, height, kind = 4, n = 16) =>
  s.add(new T.CylinderGeometry(rt, rb, height, n).translate(x, y, z), color, kind)
const disc = (s, color, y, r, h, kind = 4) => cyl(s, color, 0, y, 0, r, r, h, kind)
const bead = (s, color, x, y, z, r, kind = 4) => s.oval([x, y, z], [r, r, r], color, kind, 0, 12, 8)
const box = (s, color, x, y, z, w, h, d, kind = 4) =>
  s.add(new T.BoxGeometry(w, h, d).translate(x, y, z), color, kind)
function band(s, color, y, r, thickness) {
  s.add(new T.TorusGeometry(r, thickness, 6, 24).rotateX(-Math.PI / 2).translate(0, y, 0), color, 4)
}
function island(s) {
  cyl(s, 0x2d83ac, 0, 0.131, 0, 1.48, 1.31, 0.25, 4, 10)
  cyl(s, 0x6bd9f9, 0, 0.311, 0, 1.39, 1.481, 0.13, 4, 10)
  s.oval([0, 0.398, 0], [1.51, 0.27, 1.451], snow, 6, 0, 20, 9, (x, y, z) => [
    x * (1 + 0.071 * z),
    y,
    z,
    0.92 + 0.08 * y,
  ])
  for (const [x, z, r] of [
    [-1, 0.29, 0.32],
    [0.22, -1, 0.366],
    [0.87, 0.68, 0.26],
    [-0.684, -0.733, 0.25],
    [-0.9, 0.85, 0.19],
  ]) {
    bead(s, snow, x, 0.521, z, r, 6)
  }
}
function beacon(s, m) {
  disc(s, navy, 0.664, 0.728, 0.163)
  disc(s, red, 0.789, 0.662, 0.156)
  for (let i = 0; i < 4; i++)
    cyl(s, i % 2 ? red : snow, 0, 1.061 + i * 0.391, 0, 0.589 - (i + 1) * 0.054, 0.589 - i * 0.054, 0.395)
  for (const y of [1.177, 1.957]) {
    const z = y > 1.5 ? 0.429 : 0.527
    box(s, navy, 0, y, z, 0.193, 0.28, 0.12)
    box(s, glass, 0, y + 0.031, z + 0.067, 0.116, 0.119, 0.02, 7)
  }
  disc(s, navy, 2.437, 0.619, 0.169)
  disc(s, red, 2.539, 0.568, 0.087)
  band(s, snow, 2.604, 0.562, 0.063)
  cyl(s, 0xb9ffff, 0, 2.869, 0, 0.301, 0.348, 0.559, 7)
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    cyl(s, navy, 0.326 * Math.cos(a), 2.862, 0.326 * Math.sin(a), 0.033, 0.033, 0.57)
  }
  disc(s, navy, 3.165, 0.477, 0.128)
  cyl(s, red, 0, 3.371, 0, 0.107, 0.515, 0.361)
  bead(s, red, 0, 3.55, 0, 0.116)
  bead(m, 0xffffff, 0.365, 0, 0, 0.107, 7)
  bead(m, 0xa1fcff, -0.365, 0, 0, 0.107, 7)
  // A small utility hut at the foot of the lantern.
  box(s, 0x6798ca, -0.734, 0.833, 0.156, 0.56, 0.536, 0.591)
  box(s, navy, -0.734, 0.805, 0.452, 0.192, 0.312, 0.03)
  box(s, red, -0.734, 1.112, 0.156, 0.711, 0.145, 0.733)
  box(s, snow, -0.734, 1.193, 0.156, 0.68, 0.086, 0.707, 6)
  return (o, t) => {
    o.position.y = 2.862
    o.rotation.y = t * 1.83
  }
}
function turbine(s, m) {
  disc(s, navy, 0.71, 0.522, 0.229)
  cyl(s, blue, 0, 0.963, 0, 0.261, 0.39, 0.392)
  cyl(s, snow, 0, 1.932, 0, 0.142, 0.256, 1.644)
  bead(s, navy, 0, 2.667, 0, 0.33)
  for (let i = 0; i < 3; i++) {
    let a = (i * TAU) / 3
    m.add(
      new T.CylinderGeometry(0.085, 0.184, 1.031, 7).scale(0.98, 1, 0.448).translate(0, 0.669, 0).rotateZ(a),
      snow,
      4,
    )
    m.add(
      new T.CylinderGeometry(0.052, 0.086, 0.309, 7).scale(0.98, 1, 0.45).translate(0, 1.337, 0).rotateZ(a),
      red,
      4,
    )
  }
  bead(m, 0x4586bc, 0, 0, 0.085, 0.252)
  bead(m, red, 0, 0, 0.235, 0.152)
  cyl(s, 0x3f6799, -0.894, 1.072, 0.236, 0.048, 0.05, 1.142)
  for (let i = 0; i < 4; i++) {
    const part = new T.CylinderGeometry(0.185 - i * 0.026, 0.211 - i * 0.026, 0.23, 9)
    s.add(part.rotateZ(1.47).translate(-0.95 - i * 0.218, 1.573 + i * 0.023, 0.236), i % 2 ? snow : red, 4)
  }
  return (o, t) => {
    o.position.set(0, 2.815, 0.327)
    o.rotation.order = 'YXZ'
    o.rotation.set(-0.49, 0.053, t * 1.34 + 0.163 * Math.sin(t * 0.68))
  }
}
function telescope(s, m) {
  disc(s, navy, 0.684, 1.13, 0.221)
  disc(s, snow, 1.138, 1.037, 0.763)
  for (let i = 0; i < 9; i++) {
    const a = (i * TAU) / 9
    const panel = (color, d, w, h, kind) =>
      s.add(new T.BoxGeometry(w, h, 0.071).translate(0, 1.134, d).rotateY(a), color, kind)
    panel(navy, 1.018, 0.344, 0.43, 4)
    panel(0x95f2ff, 1.031, 0.218, 0.258, 7)
  }
  disc(s, 0x5c70c6, 1.56, 1.111, 0.127)
  band(s, snow, 1.63, 1.035, 0.065)
  bead(s, 0x667ed9, 0, 1.497, 0, 1.015)
  s.add(new T.TorusGeometry(1.009, 0.05, 6, 32).rotateY(1.36).translate(0, 1.5, 0), 0xbccffa, 4)
  ;[
    [navy, 1.2, 0.29, 1.23],
    [0xcfdbff, 1.327, 0.298, 0.38],
    [0x333e89, 1.89, 0.371, 0.289],
    [0x9bfbed, 2.047, 0.304, 0.066],
  ].forEach(([color, y, r, h], i) => {
    m.add(
      new T.CylinderGeometry(r, r, h, 16).translate(0, y, 0).rotateZ(-0.837).rotateX(0.432),
      color,
      i === 3 ? 7 : 4,
    )
  })
  return (o, t) => {
    o.position.y = 1.664
    o.rotation.y = -0.279 + 0.294 * Math.sin(0.538 * t)
  }
}

function crystalArch(s, m) {
  const gem = (x, y, z, r, h, slant, tint) => {
    const shape = new T.CylinderGeometry(r * 0.937, r, h * 0.726, 6)
    s.add(
      shape
        .translate(0, h * 0.363, 0)
        .rotateZ(slant)
        .translate(x, y, z),
      tint,
      4,
    )
    const cap = new T.CylinderGeometry(0.006, r * 0.94, h * 0.306, 6)
    s.add(
      cap
        .translate(0, h * 0.871, 0)
        .rotateZ(slant)
        .translate(x, y, z),
      0xb5fff3,
      4,
    )
  }
  gem(1.01, 0.493, -0.52, 0.358, 1.88, -0.165, 0x70baff)
  gem(0.689, 0.49, -0.649, 0.395, 2.43, 0.08, 0x90b4ff)
  gem(-1.12, 0.45, 0.2, 0.294, 1.51, 0.39, 0x87def9)
  gem(-0.714, 0.438, 0.65, 0.315, 1.04, 0.077, 0x3d9ebc)
  const arc = [
    [-1, 0.44, 0.05],
    [-0.94, 1.24, 0],
    [-0.66, 2.07, -0.278],
    [0, 2.24, -0.455],
    [0.806, 1.891, -0.14],
    [1.05, 0.451, 0.27],
  ]
  s.tube(arc, (u) => 0.29 + 0.151 * Math.cos(u * TAU), 0x4cdacb, 4, 0, 8, 16)
  s.tube(
    arc.slice(2, 5).map(([x, y, z]) => [x, y + 0.127, z]),
    0.188,
    snow,
    6,
    0,
    9,
    13,
  )
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    const c = i === 0 ? 0xf4ffff : 0x87fff2
    bead(m, c, Math.cos(a) * 0.428, Math.sin(a) * 0.377, 0, 0.093, 7)
  }
  m.add(new T.OctahedronGeometry(0.292).scale(1, 1.58, 1), 0x5262df, 4)
  return (o, t) => {
    o.position.set(0, 1.403 + 0.066 * Math.sin(t * 1.62), 0.286)
    o.rotation.z = 0.57 * t
  }
}

function extrusion(s, shape, tint, depth) {
  const g = new T.ExtrudeGeometry(shape, {
    depth,
    bevelThickness: 0.044,
    bevelSize: 0.054,
    bevelSegments: 3,
    curveSegments: 22,
  })
  g.translate(0, 0, -depth / 2)
  s.add(g, tint, 4)
}
function lantern(s, m) {
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.496
    s.oval(
      [x, 0.743, 0.243 + 0.097 * (i % 2)],
      [0.53, 0.403, 0.493],
      i % 2 ? 0xa6baf7 : 0xe4e3ff,
      6,
      0,
      15,
      8,
    )
  }
  const crescent = new T.Shape()
  crescent.moveTo(0.016, 1.085)
  crescent.bezierCurveTo(-1.417, 1.007, -1.417, -0.998, -0.142, -1.022)
  crescent.bezierCurveTo(0.522, -1.085, 0.92, -0.669, 0.984, -0.253)
  crescent.bezierCurveTo(-0.065, -0.911, -0.93, 0.612, 0.016, 1.085)
  extrusion(m, crescent, 0xc2eeff, 0.249)
  const star = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10,
      r = i % 2 ? 0.217 : 0.422
    const x = 0.499 + Math.sin(a) * r,
      y = 0.471 + Math.cos(a) * r
    if (i) star.lineTo(x, y)
    else star.moveTo(x, y)
  }
  star.closePath()
  extrusion(m, star, 0xc09cfb, 0.142)
  for (let [x, y, z] of [
    [-1.28, 0.493, 0.4],
    [0.705, -0.318, 0.21],
    [1.18, 0.16, 0.14],
    [-0.642, 1.37, 0.31],
  ]) {
    m.add(new T.OctahedronGeometry(0.098).scale(1, 1.716, 1).translate(x, y, z), glass, 7)
  }
  return (o, t) => {
    o.position.set(0, 1.853 + 0.116 * Math.cos(t * 1.725), -0.147)
    o.rotation.set(-0.683, 0.165 * Math.cos(t * 0.726), 0.147 * Math.sin(t * 0.828))
  }
}

const builders = [beacon, turbine, telescope, crystalArch, lantern]
export class Landmarks {
  constructor(world) {
    this.world = world
    this.models = []
    this.root = new T.Group()
    world.distant.add(this.root)
  }
  select(L) {
    const w = this.world
    if (this.root.parent !== w.distant) w.distant.add(this.root)
    w.shared.cove.value.set(0, 0, 0, 0)
    w.shared.region.value = 0
    this.root.visible = false
    if (!L) return
    // The two extra daily boards use the landscape of their original chapter.
    const index = L.id >= 5 * PER_CHAPTER ? L.theme : Math.floor(L.id / PER_CHAPTER)
    w.shared.region.value = index + 1
    if (!this.models[index]) {
      const s = new Sculpt(0.9),
        m = new Sculpt(0.9)
      island(s)
      const act = builders[index](s, m)
      const group = new T.Group()
      mesh(s.geo(), w.snowMat, group)
      const parts = mesh(m.geo(), w.snowMat, group)
      this.models[index] = { group, parts, act }
    }
    this.chosen = this.models[index]
    this.root.clear()
    this.root.add(this.chosen.group)
  }
  pose(index) {
    this.select({ id: index * PER_CHAPTER })
    this.world.scenery.add(this.root)
    const side = index % 2 ? 1 : -1
    this.root.visible = true
    this.root.scale.setScalar([0.81, 0.76, 0.858, 0.955, 0.891][index])
    this.root.position.set(1.645 * side, -0.034, 1.337)
    this.root.rotation.set(0, -0.304 * side, 0)
  }
  portrait(index, t) {
    const { parts, act } = this.chosen
    act(parts, t)
    if (index === 4) parts.rotation.x = -0.096
    if (index === 1) parts.rotation.x = -0.147
  }
  tick(t, focus, motion) {
    const { world: w, root } = this
    const aspect = w.aspect,
      wide = aspect >= 1.037,
      side = !wide && aspect >= 0.858
    const room = wide
      ? ease(1.396, 1.794, aspect)
      : side
        ? ease(0.846, 1, aspect)
        : 1 - ease(0.45, 0.56, aspect)
    const scale =
      (wide ? 0.389 + 0.465 * room : side ? 0.48 + 0.282 * room : 0.46 + 0.202 * room) *
      (1 - ease(0, 0.57, focus))
    const visible = scale > 0.07
    root.visible = visible
    if (!visible) {
      w.shared.cove.value.z = 0
      return
    }
    const phase = motion ? t : 1.35
    const x = wide ? -4.61 + 3.02 * room : side ? -6.922 - 0.55 * room : -5.994 + 2.299 * room
    const z = wide ? -8.657 - 1.013 * room : side ? -0.932 : -9.095 - 0.437 * room
    const bob = 0.029 * Math.sin(phase * 1.835)
    root.position.set(x, w.shared.domain.value.w + 0.028 + bob, z)
    root.rotation.set(
      0.012 * Math.cos(phase * 1.58),
      (wide ? Math.PI * 0.5 : 0) - 0.242,
      0.023 * Math.sin(phase * 0.88),
    )
    root.scale.setScalar(scale)
    this.chosen.act(this.chosen.parts, phase)
    w.shared.cove.value.set(x, z, scale * 1.412, room)
  }
}
