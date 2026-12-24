import * as T from 'three'
import { TAU, random } from './math.js'

// Parametric patches with a common vertex layout for ice, scenery and props.
export class Sculpt {
  constructor(detail = 1) {
    this.detail = detail
  }
  p = []
  uv = []
  ix = []
  m = []
  rgb = []
  ao = []
  point(x, y, z, u, v, color, kind = 0, bone = 0, occ = 1) {
    this.p.push(x, y, z)
    this.uv.push(u, v)
    this.m.push(kind, bone)
    this.rgb.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255)
    this.ao.push(occ)
  }
  patch(n, h, fn, color, kind = 0, bone = 0, flip = false) {
    if (this.detail < 1) {
      n = Math.max(5, Math.round(n * this.detail))
      h = Math.max(4, Math.round(h * this.detail))
    }
    let base = this.p.length / 3
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= n; i++) {
        let u = i / n,
          v = j / h
        const [x, y, z, a, s, t, c] = fn(u, v)
        this.point(x, y, z, s ?? u, t ?? v, c ?? color, kind, bone, a ?? 1)
        if (j < h && i < n) {
          let l = base + (n + 1) * j + i,
            r = l + 1,
            b = l + n + 1,
            d = b + 1
          if (flip) this.ix.push(l, b, r, r, b, d)
          else this.ix.push(l, r, b, r, d, b)
        }
      }
  }
  oval(center, size, color, kind = 0, bone = 0, n = 20, h = 14, fn = null) {
    this.patch(
      n,
      h,
      (u, v) => {
        const a = (u - 0.5) * TAU,
          b = (v - 0.5) * Math.PI,
          cs = Math.cos(b)
        let x = Math.sin(a) * cs,
          y = Math.sin(b),
          z = Math.cos(a) * cs
        let [X, Y, Z, o, s, t] = fn ? fn(x, y, z, u, v) : [x, y, z]
        return [center[0] + X * size[0], center[1] + Y * size[1], center[2] + Z * size[2], o, s, t]
      },
      color,
      kind,
      bone,
    )
  }
  tube(pts, rad, color, kind = 0, bone = 0, n = 8, h = 16) {
    let curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
    let frames = curve.computeFrenetFrames(h, false)
    this.patch(
      n,
      h,
      (u, v) => {
        let i = Math.round(v * h),
          p = curve.getPointAt(v),
          r = typeof rad === 'function' ? rad(v) : rad
        let normal = frames.normals[i],
          bi = frames.binormals[i]
        p.addScaledVector(normal, Math.cos(u * TAU) * r).addScaledVector(bi, Math.sin(u * TAU) * r)
        return [p.x, p.y, p.z]
      },
      color,
      kind,
      bone,
    )
  }
  add(geometry, color, kind = 0, bone = 0) {
    const p = geometry.getAttribute('position'),
      uv = geometry.getAttribute('uv'),
      base = this.p.length / 3
    for (let i = 0; i < p.count; i++)
      this.point(p.getX(i), p.getY(i), p.getZ(i), uv?.getX(i) || 0, uv?.getY(i) || 0, color, kind, bone)
    if (geometry.index) for (const i of geometry.index.array) this.ix.push(base + i)
    else for (let i = 0; i < p.count; i++) this.ix.push(base + i)
    geometry.dispose()
  }
  geo() {
    const g = new T.BufferGeometry()
    for (const [k, arr, sz] of [
      ['position', this.p, 3],
      ['uv', this.uv, 2],
      ['kindBone', this.m, 2],
      ['tint', this.rgb, 3],
      ['occlusion', this.ao, 1],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(arr, sz))
    g.setIndex(this.ix)
    g.computeVertexNormals()
    // Weld only normals at parameter seams and poles, preserving texture coordinates.
    const bins = new Map(),
      N = g.getAttribute('normal')
    for (let i = 0; i < N.count; i++) {
      const key = [0, 1, 2].map((j) => Math.round(this.p[i * 3 + j] * 50000)).join(',') + ':' + this.m[2 * i]
      if (!bins.has(key)) bins.set(key, i)
      else {
        const first = bins.get(key)
        if (Array.isArray(first)) first.push(i)
        else bins.set(key, [first, i])
      }
    }
    let v = new T.Vector3(),
      w = new T.Vector3()
    for (let row of bins.values())
      if (Array.isArray(row)) {
        v.set(0, 0, 0)
        for (let i of row) v.add(w.fromBufferAttribute(N, i))
        v.normalize()
        for (let i of row) N.setXYZ(i, v.x, v.y, v.z)
      }
    g.computeBoundingSphere()
    return g
  }
}
export function noiseMap() {
  const rand = random(871)
  const n = 256,
    data = new Uint8Array(n * n * 4)
  for (let i = 0; i < data.length; i++) data[i] = Math.floor(256 * rand())
  const tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export const U = (value) => ({ value })
export const V3 = (...v) => new T.Vector3(...v)
export const V2 = (...v) => new T.Vector2(...v)
export function free(root) {
  root?.traverse((o) => {
    const m = o.material
    if (m && !m.userData.reuse) m.dispose()
    if (o.geometry && !o.geometry.userData.reuse) o.geometry.dispose()
  })
  root?.removeFromParent()
}
export function mesh(g, m, group, x = 0, y = 0, z = 0, size = 1) {
  const obj = new T.Mesh(g, m)
  obj.position.set(x, y, z)
  obj.scale.setScalar(size)
  group?.add(obj)
  return obj
}
export function spriteTex(size, draw) {
  let c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'), size)
  return new T.CanvasTexture(c)
}
export function shader(uniforms, vertexShader, fragmentShader, options = {}) {
  return new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...options })
}
export const vWorld = `
 varying vec2 st;
 varying vec3 W;
 void main(){
    st=uv;
    vec4 p=modelMatrix*vec4(position,1.);
    W=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
 }
`
