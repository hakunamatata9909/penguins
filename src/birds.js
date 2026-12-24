import * as T from 'three'
import { eyelids } from './eyes.js'
import { U, shader, mesh, V3 } from './sculpt.js'
import plushV from './plush.vert.glsl'
import plushF from './plush.frag.glsl'

import mother from '../assets/characters/mother.json'
import baby from '../assets/characters/chick.json'
import lightMother from '../assets/characters/mother-lite.json'
import lightBaby from '../assets/characters/chick-lite.json'
import facetV from './facets.vert.glsl'
import facetF from './facets.frag.glsl'

// Each Blender object retains its hinge. Two shared indexed meshes for the flock.
function model(bytes) {
  let offset = 0
  const b = () => bytes[offset++],
    word = () => b() + 256 * b()
  const pos = () => (word() - 32768) / 32000,
    normal = () => (b() - 128) / 127
  const palette = Array.from({ length: b() }, () => [b() / 255, b() / 255, b() / 255])
  const p = [],
    n = [],
    c = [],
    joints = [],
    pivots = [],
    indices = []
  for (let count = b(); count > 0; count--) {
    const flags = b(),
      joint = flags & 127,
      center = [pos(), pos(), pos()]
    const base = p.length / 3,
      vc = word(),
      ic = word()
    for (let i = 0; i < vc; i++) {
      p.push(pos(), pos(), pos())
      n.push(normal(), normal(), normal())
      const color = b()
      const w = flags & 128 ? b() / 255 : 0
      c.push(...palette[color])
      joints.push(color, joint, w)
      pivots.push(flags & 128 && p[p.length - 3] < 0 ? -center[0] : center[0], center[1], center[2])
    }
    for (let i = 0; i < ic; i++) indices.push(base + word())
  }
  let g = new T.BufferGeometry()
  for (let [key, values, k] of [
    ['position', p, 3],
    ['normal', n, 3],
    ['tint', c, 3],
    ['kindBone', joints, 3],
    ['anchor', pivots, 3],
  ]) {
    g.setAttribute(key, new T.Float32BufferAttribute(values, k))
  }
  g.setIndex(indices)
  g.userData.reuse = true
  return g
}
export function solidMaterial(common, options = {}) {
  return shader(common, plushV, plushF, options)
}
export const scarfColors = [0xf22943, 0x11b399, 0xa156eb, 0x2587e5, 0xe45199, 0x22385e]
export function setScarf(b, index) {
  const c = scarfColors[index] ?? scarfColors[0]
  b.u.scarf.value.set((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255)
  b.u.pattern.value = scarfColors[index] == null ? 0 : index
}

class Bird {
  constructor(world, geometry, chick, index) {
    const coat = [
      [1, 1, 1],
      [0.9, 0.93, 1.04],
      [1.1, 1.082, 1.048],
      [0.765, 0.808, 0.893],
      [0.96, 1.01, 1.106],
      [0.73, 0.79, 0.856],
      [1.093, 1.112, 1.17],
    ]
    const tint = coat[chick ? 1 + ((index - 1) % (coat.length - 1)) : 0]
    const m = shader(
      {
        ...world.shared,
        pose: U(new T.Vector4()),
        gaze: U(new T.Vector4(0, 0, 1, 0)),
        wave: U(0),
        charge: U(0),
        scarf: U(V3(1, 0.12, 0.13)),
        pattern: U(0),
        coat: U(V3(...tint)),
        chick: U(+chick),
        seed: U(index * 5.227),
      },
      facetV,
      facetF,
      { side: T.DoubleSide },
    )
    this.obj = mesh(geometry, m, world.actors)
    this.obj.frustumCulled = false
    this.size = chick ? 0.717 : 1.05
    this.obj.scale.setScalar(this.size)
    this.chick = chick
    this.u = m.uniforms
    this.u.chick.value = chick ? 1 : 0
    this.index = index
    this.seed = 5.978 + index * 13.711
    this.yaw = 0
    this.factor = chick ? [1.04, 0.929, 1.105, 0.968, 0.878, 1.03][(index - 1) % 6] : 1
    this.width = chick ? [1.03, 1.07, 0.96, 0.991, 1.054, 0.955][(index - 1) % 6] : 1
  }
  act(t, x, z, yaw = 0, slide = 0, arm = 0, jump = 0, opts = {}) {
    const h = t + this.seed
    const a = this.obj
    a.position.set(x, Math.max(0, jump) + 0.004 + (opts.high ?? 0), z)
    a.rotation.order = 'YXZ'
    a.rotation.set(opts.tilt ?? 0, yaw, (opts.roll ?? 0) + Math.cos(h * 3) * 0.018 * (1 - slide))
    let s = (opts.size ?? this.size) * this.factor,
      k = opts.squash ?? 1
    a.scale.set((s * this.width) / Math.sqrt(k), s * k, s / Math.sqrt(k))
    this.u.pose.value.set(h, slide, arm, opts.walk ?? 0)
    this.u.wave.value = opts.wave ?? 0
    this.u.charge.value = opts.charge ?? 0
    this.u.gaze.value.set(
      opts.look ?? Math.sin(h * 1.32) * 0.198,
      opts.pitch ?? 0.27,
      opts.blink ?? eyelids(opts.time ?? t, this.index),
      opts.smile ?? (jump > 0.01 ? 1 : 0.057),
    )
  }
  remove() {
    this.obj.removeFromParent()
    this.obj.material.dispose()
  }
}
export class Birds {
  constructor(world) {
    this.world = world
    this.portrait = [model(mother), model(baby)]
    this.lite = [model(lightMother), model(lightBaby)]

    this.list = []
  }
  detail(full) {
    const library = full ? this.portrait : this.lite
    for (const b of this.list) b.obj.geometry = library[Number(b.chick)]
  }
  reset(count, scarfId = 0) {
    for (let b of this.list) b.remove()
    this.list = []
    for (let j = 0; j <= count; j++) {
      let b = new Bird(this.world, this.portrait[Number(j !== 0)], j !== 0, j)
      if (!j) setScarf(b, scarfId)
      this.list.push(b)
    }
    return this.list
  }
}
