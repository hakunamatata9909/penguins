import * as T from 'three'
import { Sculpt, spriteTex, shader, mesh, vWorld } from './sculpt.js'
import { random, mix, TAU } from './math.js'
import cliffFrag from './cliff.frag.glsl'
import iceFrag from './ice.frag.glsl'
import { solidMaterial } from './birds.js'

export function makeEtch() {
  const tex = spriteTex(2048, (ctx, S) => {
    const r = random(414)
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, S, S)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 1630; i++) {
      let a = r() * 6.28,
        x = r() * S,
        y = r() * S,
        len = 6 + r() ** 3 * 435
      ctx.beginPath()
      ctx.moveTo(x, y)
      let k = (r() - 0.5) * 0.44
      for (let j = 0; j < 12; j++) {
        let t = a + (j * k) / 12
        x += (Math.cos(t) * len) / 12
        y += (Math.sin(t) * len) / 12
        ctx.lineTo(x, y)
      }
      ctx.lineWidth = 0.24 + r() * 0.95
      ctx.strokeStyle = 'rgba(245,0,10,' + (0.055 + r() ** 2 * 0.46) + ')'
      ctx.stroke()
    }
    function crack(x, y, a, seg, alpha) {
      let angle = a
      ctx.beginPath()
      ctx.moveTo(x, y)
      let branches = []
      for (let i = 0; i < seg; i++) {
        angle = a + 0.63 * (r() - 0.5)
        let step = r() * 21 + 8
        x += Math.cos(angle) * step
        y += Math.sin(angle) * step
        ctx.lineTo(x, y)
        if (r() < 0.092 && seg > 5)
          branches.push([x, y, angle + (r() > 0.5 ? 1 : -1) * (0.34 + r() * 0.65), seg * 0.29, alpha * 0.64])
      }
      ctx.lineWidth = 0.46 + r() * 1.32
      ctx.strokeStyle = 'rgba(0,255,0,' + alpha + ')'
      ctx.stroke()
      for (let b of branches) crack(...b)
    }
    for (let i = 0; i < 58; i++) crack(r() * S, r() * S, r() * TAU, 4 + r() * 26, 0.08 + r() * 0.44)
    for (let i = 0; i < 3000; i++) {
      let x = r() * S,
        y = r() * S
      for (let b = 0, n = 1 + r() ** 5 * 16; b < n; b++) {
        ctx.beginPath()
        ctx.arc(x + (r() - 0.5) * 47, y + (r() - 0.5) * 47, 0.25 + r() ** 5 * 2.3, 0, TAU)
        ctx.lineWidth = 0.74
        ctx.strokeStyle = 'rgba(239,255,0,' + (0.08 + r() * 0.34) + ')'
        ctx.stroke()
      }
    }
  })
  tex.wrapT = tex.wrapS = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
function border(w, h, r, n, rand, rough) {
  let shape = [],
    dist = 0
  for (let j = 0; j < 4; j++) {
    let a = Math.PI * 0.5 * j,
      x = Math.cos(a),
      z = Math.sin(a)
    let dw = (j % 2 ? h : w) - r,
      dh = (j % 2 ? w : h) - r
    let side = Math.ceil((n * dh) / 3.9),
      corner = Math.max(4, Math.ceil((n * r) / 5.2))
    for (let i = 0; i < side + corner; i++) {
      let ang = (Math.max(0, i - side) / corner) * (Math.PI * 0.5)
      let u = dw + r * Math.cos(ang)
      let v = i < side ? mix(-dh, dh, i / side) : dh + r * Math.sin(ang)
      let X = x * u - z * v,
        Z = z * u + x * v
      let nx = Math.cos(a + ang),
        nz = Math.sin(a + ang)
      const b = 0.062 * Math.cos(X * 3.92 + Z * 3.01) + rough * (rand() - 0.5)
      shape.push([X + nx * b, Z + nz * b, nx, nz, dist])
      dist += i < side ? (dh * 2) / side : (r * 1.57) / corner
    }
  }
  return shape
}
function makeBerg(shape, base, d, rand, offsetX = 0, offsetZ = 0, cap = false) {
  const p = [],
    uv = [],
    indices = []
  function put(x, y, z, s, t) {
    p.push(x + offsetX, y, z + offsetZ)
    uv.push(s, t)
  }
  let rows = [
    [0, -0.043],
    [0.066, 0.01],
    [0.33, 0.035],
    [0.84, 0.06],
    [1, 0],
  ]
  for (let [j, [v, e]] of rows.entries()) {
    for (let i = 0; i <= shape.length; i++) {
      let [x, z, nx, nz, s] = shape[i % shape.length]
      if (i === shape.length) s = shape.at(-1)[4] + 0.18
      let a = e + (j !== 0 ? (rand() - 0.5) * d * 0.21 : 0)
      let drift = j !== 0 ? (rand() - 0.5) * d * 0.24 : 0
      const y = base - v * d + (j === 0 ? 0 : Math.min(v * 0.6, 0.18) * (rand() - 0.5) * d)
      put(x + a * nx + drift * nz, y, z + a * nz - drift * nx, s, v)
      if (j && i < shape.length) {
        let A = (j - 1) * (shape.length + 1) + i,
          B = A + shape.length + 1
        indices.push(A, A + 1, B, A + 1, B + 1, B)
      }
    }
  }
  if (cap) {
    let N = p.length / 3
    put(0, base, 0, 0, 0.15)
    for (let i = 0; i < shape.length; i++) indices.push(i + 1, i, N)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}
function snowMound(s, x, y, z, w, h, l, rand, n = 14) {
  let phase = rand() * 7
  s.oval([x, y, z], [w, h, l], 0xeaf5ff, 6, 0, n, 8, (a, b, c) => {
    let m = 1 + 0.035 * Math.sin(7 * a + c * 4 + phase) + 0.055 * Math.cos(c * 5 + 2 * b + phase)
    return [a * m, b * m, c * m, 0.909 + 0.097 * b]
  })
}
export function floe(world, spec) {
  const { w, h, r } = spec,
    rand = random(325 + Math.round(20 * w))
  const d = -world.shared.domain.value.w
  const outline = border(w, h, r, 27, rand, 0.086)
  let ice = new T.Shape()
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i]
    if (i === 0) ice.moveTo(x, -z)
    else ice.lineTo(x, -z)
  }
  ice.closePath()
  let top = new T.ShapeGeometry(ice)
  top.rotateX(-Math.PI / 2)
  mesh(top, world.iceMat, world.base)
  mesh(makeBerg(outline, -0.001, d + 0.15, rand), world.sideMat, world.base)
  // The glacial crust is denser along the sides that catch the wind.
  let snow = new Sculpt(0.87)
  let mixAmount = 0.4
  for (let [i, [x, z, nx, nz]] of outline.entries()) {
    if (i % 9 === 0) mixAmount = rand()
    let amplitude = (Math.sin(x * 1.55 - z * 0.92) + 1) * 0.19 + mixAmount * 0.87
    if (amplitude < 0.44 && rand() < 0.79) continue
    let a = 0.053 + amplitude * 0.18 * rand()
    const q = 0.11 * amplitude
    snowMound(
      snow,
      x - q * nx,
      0.016,
      z - q * nz,
      a + 0.075 + Math.abs(nz) * 0.299 * rand(),
      0.02 + a * 0.62,
      0.041 + a + Math.abs(nx) * 0.31 * rand(),
      rand,
      11,
    )
    if (rand() < 0.23 && amplitude > 0.76) {
      snowMound(
        snow,
        x - 0.192 * nx,
        0.017,
        z - 0.192 * nz,
        0.237 + 0.36 * Math.abs(nz) * rand(),
        0.187 + 0.119 * rand(),
        0.24 + 0.358 * Math.abs(nx) * rand(),
        rand,
        12,
      )
    }
    if (rand() < 0.41) {
      let angle = rand() * 0.48,
        b = rand() * 0.74 + 0.07
      snowMound(
        snow,
        x - b * nx,
        -0.021,
        z - b * nz,
        0.03 + angle * 0.21,
        0.026 + rand() * 0.028,
        0.09 + rand() * 0.073,
        rand,
        8,
      )
    }
  }
  mesh(snow.geo(), world.snowMat, world.base)
}
export function distantIce(world) {
  const rand = random(77854)
  let snow = new Sculpt(0.63),
    bergs = []
  function islet(x, z, w, h, y) {
    let shape = border(w, h, Math.min(w, h) * 0.85, 6, rand, Math.min(w, 0.45))
    bergs.push(makeBerg(shape, y - 0.071, y + 0.2 - world.shared.domain.value.w, rand, x, z, true))
    snowMound(snow, x, y - 0.023, z, w * 1.04, Math.min(0.226 * (1 + 0.31 * w), w * 0.44), h * 1.06, rand, 16)
    if (w > 1) {
      for (let i = 0; i < 4; i++)
        snowMound(
          snow,
          x + (rand() - 0.5) * w,
          y + 0.03,
          z + (rand() - 0.5) * h,
          w * rand() * 0.48,
          0.17 + rand() * 0.26,
          h * 0.5,
          rand,
          10,
        )
    }
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 15; j++) {
      let w = 0.38 + rand() ** 2 * 1.43
      let x = side * (world.shared.domain.value.x + 2.32 + w + rand() * 12),
        z = rand() * 29 - 17
      islet(
        x,
        z,
        w,
        0.28 + w * (0.33 + rand() * 0.62),
        world.shared.domain.value.w + 0.15 + w * rand() * 0.84,
      )
    }
    for (let i = 0; i < 11; i++) {
      let w = 0.155 + rand() ** 2 * 0.23,
        x = (world.shared.domain.value.x + 0.71 + rand() * 2.22) * side
      let z = (rand() * 2 - 1) * 9
      islet(x, z, w, w * (0.4 + rand()), world.shared.domain.value.w + 0.053 + w * 0.53)
    }
  }
  for (let j = 0; j < 34; j++) {
    let w = 0.11 + rand() ** 2 * 1.9
    islet(
      -19 + rand() * 38,
      -10.35 - w - rand() * 21,
      w,
      0.12 + w * (0.4 + rand() * 0.56),
      world.shared.domain.value.w + rand() * 0.55 * w,
    )
  }
  for (let j = 0; j < 7; j++) {
    let x = 5 * (rand() * 2 - 1),
      z = 9.2 + rand() * 5
    if (Math.abs(x) < 2.8) continue
    islet(x, z, 0.2 + 0.4 * rand(), 0.23 + 0.45 * rand(), world.shared.domain.value.w + 0.1)
  }
  let pos = [],
    uv = [],
    ix = []
  for (let g of bergs) {
    let base = pos.length / 3
    for (const a of g.attributes.position.array) pos.push(a)
    for (const a of g.attributes.uv.array) uv.push(a)
    for (const i of g.index.array) ix.push(base + i)
    g.dispose()
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  mesh(geo, world.sideMat, world.distant)
  mesh(snow.geo(), world.snowMat, world.distant)
}
export function surfaceMaterials(world) {
  world.iceMat = shader(world.shared, vWorld, iceFrag)
  world.sideMat = shader(world.shared, vWorld, cliffFrag, { side: T.DoubleSide })
  world.snowMat = solidMaterial(world.shared)
  for (let m of [world.snowMat, world.iceMat, world.sideMat]) m.userData.reuse = true
}
