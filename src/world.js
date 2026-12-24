import * as T from 'three'
import day from '../assets/day.webp'
import night from '../assets/night.webp'
import { V3, V2, U, mesh, noiseMap, shader, spriteTex } from './sculpt.js'
import { surfaceMaterials, makeEtch, distantIce, floe } from './floe.js'
import { Birds } from './birds.js'
import { clamp } from './math.js'
import water from './water.frag.glsl'

export const board = { w: 5.5, h: 7.72, r: 1.97 }
const screenV = `
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`
const vec = new T.Vector3()
export class World {
  constructor(canvas) {
    this.canvas = canvas
    this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    })
    this.renderer.autoClear = false
    this.camera = new T.PerspectiveCamera(42, 1, 0.1, 125)
    this.lightCam = new T.OrthographicCamera(-12, 12, 12, -12, 0.1, 57)
    this.lightCam.position.set(-9.3, 19, -6.95)
    this.lightCam.lookAt(0, 0, 0)
    this.lightCam.updateMatrixWorld(true)
    this.mirrorCam = new T.PerspectiveCamera()
    this.target = V3(0, 0, 0)
    this.scene = new T.Scene()
    this.actors = new T.Group()
    this.scenery = new T.Group()
    this.base = new T.Group()
    this.distant = new T.Group()
    this.overlay = new T.Group()
    this.scene.add(this.actors, this.scenery, this.base, this.distant, this.overlay)
    const loader = new T.TextureLoader()
    const load = (p) => loader.loadAsync(p)
    this.shadowMap = new T.WebGLRenderTarget(768, 768, { depthBuffer: true })
    this.mirror = new T.WebGLRenderTarget(512, 512, { depthBuffer: true })
    this.shared = {
      clock: U(0),
      polar: U(-1),
      night: U(0),
      frost: U(0),
      region: U(0),
      cove: U(new T.Vector4()),
      pass: U(0),
      rnd: U(noiseMap()),
      etch: U(makeEtch()),
      dayTex: U(null),
      nightTex: U(null),
      viewX: U(V3()),
      viewY: U(V3()),
      viewZ: U(V3()),
      domain: U(new T.Vector4(board.w, board.h, board.r, -1.18)),
      resolution: U(V2()),
      shadow: U(this.shadowMap.texture),
      mirror: U(this.mirror.texture),
      reflectionOn: U(1),
      shadowOn: U(1),
      sunProj: U(
        new T.Matrix4().multiplyMatrices(this.lightCam.projectionMatrix, this.lightCam.matrixWorldInverse),
      ),
    }
    this.ready = Promise.all([load(day), load(night)]).then(([d, n]) => {
      this.shared.dayTex.value = d
      this.shared.nightTex.value = n
    })
    this.water = mesh(
      new T.PlaneGeometry(2, 2),
      shader(this.shared, screenV, water, { depthTest: false, depthWrite: false }),
      this.distant,
    )
    this.water.frustumCulled = false
    this.water.renderOrder = -1000
    this.birds = new Birds(this)
    surfaceMaterials(this)
    floe(this, board)
    distantIce(this)
    this.blobTexture = spriteTex(128, (ctx, s) => {
      let f = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      f.addColorStop(0, 'rgba(11,22,56,0.97)')
      f.addColorStop(0.42, 'rgba(24,49,95,.54)')
      f.addColorStop(0.72, 'rgba(32,59,107,.21)')
      f.addColorStop(1, 'rgba(34,67,133,0)')
      ctx.fillStyle = f
      ctx.fillRect(0, 0, s, s)
    })
    this.shadowGeo = new T.PlaneGeometry(2, 2)
    this.shadowGeo.rotateX(-Math.PI * 0.5)
    this.shadowGeo.userData.reuse = true
    this.blobs = []
    this.resize()
  }
  newBlob(group = this.overlay) {
    let m = new T.MeshBasicMaterial({ map: this.blobTexture, transparent: true, depthWrite: false })
    return mesh(this.shadowGeo, m, group)
  }
  addBlob(group, x, z, scale, opacity = 0.72) {
    let blob = this.newBlob(group)
    blob.position.set(x, 0.009, z)
    blob.scale.set(scale, 1, scale)
    blob.material.opacity = opacity
    return blob
  }
  contacts() {
    let i = 0
    for (let bird of this.birds.list) {
      let { obj: o, u } = bird
      let s = o.scale.x,
        k = u.pose.value.y
      let blob = this.blobs[i] ?? (this.blobs[i] = this.newBlob())
      blob.visible = o.visible
      blob.position.set(o.position.x, 0.011, o.position.z)
      blob.rotation.y = o.rotation.y
      blob.scale.set(s * (0.845 + o.position.y * 0.4), 1, s * (0.786 + 0.448 * k + o.position.y * 0.3))
      blob.material.opacity = clamp(0.754 - o.position.y * 0.67, 0.035, 0.914)
      i++
    }
    for (; i < this.blobs.length; i++) this.blobs[i].visible = false
  }
  resize(quality = this.quality ?? 1) {
    this.quality = quality
    this.width = this.canvas.clientWidth || innerWidth
    this.height = this.canvas.clientHeight || innerHeight
    let dpi = Math.min(
      devicePixelRatio || 1,
      2.25,
      Math.sqrt((quality === 1 ? 2600000 : 1270000) / (this.width * this.height)),
    )
    if (quality < 1) dpi = Math.min(dpi, 1.38)
    this.dpr = dpi
    this.renderer.setPixelRatio(dpi)
    this.renderer.setSize(this.width, this.height, false)
    this.renderer.getDrawingBufferSize(this.shared.resolution.value)
    const d = this.shared.resolution.value
    this.mirror.setSize(Math.ceil(d.x * 0.47), Math.ceil(d.y * 0.47))
    this.shared.reflectionOn.value = quality === 1 ? 1 : 0
    this.shadowMap.setSize(quality === 1 ? 768 : 512, quality === 1 ? 768 : 512)
    this.camera.aspect = this.width / this.height
    this.camera.updateProjectionMatrix()
    this.aspect = this.camera.aspect
  }
  theme(n) {
    this.shared.night.value = n === 2 ? 1 : 0
    this.shared.frost.value = n === 1 ? 1 : 0
  }
  look(at, from, fov, sx = 0.5, sy = 0.5) {
    this.target.copy(at)
    const c = this.camera
    c.fov = fov
    c.position.copy(from)
    c.lookAt(at)
    c.updateProjectionMatrix()
    // Shift the optical center to give the family room beside the result sheet.
    const mx = 1 - 2 * sx,
      my = 2 * sy - 1
    if (mx || my) {
      c.projectionMatrix.elements[8] = mx
      c.projectionMatrix.elements[9] = my
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    }
    c.updateMatrixWorld(true)
    const tan = Math.tan((fov * Math.PI) / 360)
    const { viewX, viewY, viewZ } = this.shared
    viewX.value.setFromMatrixColumn(c.matrixWorld, 0).multiplyScalar(tan * c.aspect)
    viewY.value.setFromMatrixColumn(c.matrixWorld, 1).multiplyScalar(tan)
    viewZ.value
      .setFromMatrixColumn(c.matrixWorld, 2)
      .multiplyScalar(-1)
      .addScaledVector(viewX.value, mx)
      .addScaledVector(viewY.value, my)
  }
  sample(x, z, y = 0) {
    vec.set(x, y, z).project(this.camera)
    return { x: ((vec.x + 1) * this.width) / 2, y: ((1 - vec.y) * this.height) / 2 }
  }
  ground(X, Y, alt = 0) {
    const c = this.camera.position
    vec
      .set((X * 2) / this.width - 1, 1 - (2 * Y) / this.height, 0.5)
      .unproject(this.camera)
      .sub(c)
    let k = (alt - c.y) / vec.y
    return { x: c.x + k * vec.x, z: c.z + k * vec.z }
  }
  render(t, target = null, polar = -1) {
    const shared = this.shared,
      r = this.renderer,
      c = this.camera
    this.contacts()
    shared.clock.value = t
    shared.polar.value = polar
    this.base.visible = this.distant.visible = this.overlay.visible = false
    r.info.autoReset = false
    r.info.reset()
    this.birds.detail(false)
    if (shared.shadowOn.value > 0.5) {
      r.setRenderTarget(this.shadowMap)
      r.setClearColor(0xffffff, 1)
      r.clear()
      shared.pass.value = 2
      r.render(this.scene, this.lightCam)
    }
    if (shared.reflectionOn.value > 0.5) {
      const mc = this.mirrorCam
      mc.copy(c)
      mc.projectionMatrix.elements[9] *= -1
      mc.position.y *= -1
      mc.lookAt(this.target.x, -this.target.y, this.target.z)
      r.setRenderTarget(this.mirror)
      r.setClearColor(0x000000, 0)
      r.clear()
      shared.pass.value = 1
      r.render(this.scene, mc)
    }
    this.birds.detail(!!target || this.quality === 1)
    shared.pass.value = 0
    r.setRenderTarget(target)
    this.base.visible = this.distant.visible = this.overlay.visible = true
    r.setClearColor(0x1a3855, 1)
    r.clear()
    r.render(this.scene, c)
  }
}
