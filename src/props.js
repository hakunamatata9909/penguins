import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TAU, random, mix, clamp } from './math.js'
import { Sculpt, U, mesh, free, shader, vWorld, spriteTex } from './sculpt.js'

function igloo() {
  const s = new Sculpt()
  // Each igloo block is a curved, softly bevelled slab.
  const tint = [0xf5faff, 0xeef9ff, 0xd7eaff, 0xe2f2ff]
  const r = random(327)
  const rows = [-0.02, 0.252, 0.5, 0.787, 1.085, 1.34]
  for (let j = 0; j < rows.length - 1; j++) {
    let count = [14, 14, 12, 10, 7][j]
    for (let i = 0; i < count; i++) {
      let a = ((i + (j % 2) * 0.5) / count) * TAU
      const g = new RoundedBoxGeometry(1, 0.985, 0.55, 1, 0.076)
      const p = g.getAttribute('position')
      for (let k = 0; k < p.count; k++) {
        let phi = a + (p.getX(k) / count) * TAU * 0.985,
          th = mix(rows[j], rows[j + 1], p.getY(k) + 0.5)
        let rad = 1.024 + p.getZ(k) * 0.221
        p.setXYZ(
          k,
          Math.sin(phi) * Math.cos(th) * rad,
          Math.sin(th) * rad + 0.038,
          Math.cos(phi) * Math.cos(th) * rad,
        )
      }
      s.add(g, tint[Math.floor(r() * 4)], 6)
    }
  }
  s.oval([0, 0.045, 0], [1.015, 1.006, 1.015], 0x86ade4, 6, 0, 28, 16)
  s.oval([0, 1.045, 0], [0.34, 0.096, 0.34], 0xfffcff, 6, 0, 18, 7)
  // Arch, illuminated recess and threshold, with a separate wind-driven flag.
  for (let side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      s.add(
        new RoundedBoxGeometry(0.181, 0.198, 0.536, 1, 0.029).translate(0.389 * side, 0.115 + j * 0.2, 1.02),
        0xedf8ff,
        6,
      )
    }
  }
  for (let i = 0; i < 7; i++) {
    let ang = ((i + 0.5) * Math.PI) / 7
    const g = new RoundedBoxGeometry(1, 0.182, 0.52, 1, 0.036)
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++) {
      let a = ang + ((p.getX(j) * Math.PI) / 7) * 0.961,
        b = 0.389 + p.getY(j)
      p.setXYZ(j, Math.cos(a) * b, 0.403 + Math.sin(a) * b, 1.02 + p.getZ(j))
    }
    s.add(g, 0xf8fcff, 6)
  }
  s.oval([0, 0.37, 1.099], [0.322, 0.326, 0.044], 0xff904e, 8, 0, 22, 13)
  s.add(new T.BoxGeometry(0.618, 0.418, 0.038).translate(0, 0.205, 1.098), 0xffc677, 8)
  s.oval([0, 0.269, 1.138], [0.28, 0.299, 0.047], 0xffdf97, 8, 0, 22, 13)
  s.oval([0, 0.022, 1.233], [0.57, 0.085, 0.279], 0xffefdb, 6, 0, 18, 8)
  // Flag stitches and curved pole.
  s.tube(
    [
      [-0.14, 0.89, -0.08],
      [-0.14, 1.73, -0.08],
    ],
    0.023,
    0x5c5265,
    0,
    0,
    8,
    4,
  )
  s.oval([-0.14, 1.741, -0.08], [0.058, 0.058, 0.058], 0xff4d54, 4, 0, 12, 8)
  s.patch(
    12,
    4,
    (u, v) => [
      -0.14 + 0.58 * u,
      1.348 + 0.284 * v + 0.024 * Math.sin(u * 7) + 0.092 * u * (0.5 - v),
      -0.08 + 0.067 * Math.sin(u * 4.3),
    ],
    0xfa2946,
    0,
    15,
  )
  for (let i = 0; i < 21; i++) {
    let a = 0.55 + r() * (TAU - 1.1),
      h = 0.114 + r() * 0.15
    s.oval([Math.sin(a) * 1.036, 0.019, Math.cos(a) * 1.036], [h, h * 0.73, h], 0xeaf7ff, 6, 0, 10, 6)
  }
  // Stylized round porthole with crossed mullions.
  for (let a of [-1.16, 1.16]) {
    let x = 0.964 * Math.sin(a),
      z = 0.964 * Math.cos(a)
    s.add(new T.TorusGeometry(0.143, 0.037, 8, 19).rotateY(a).translate(x, 0.496, z), 0xb4cef0, 6)
    s.oval([x, 0.496, z], [0.123, 0.124, 0.106], 0xffb269, 8, 0, 16, 12)
  }
  return s.geo()
}
function crag(seed) {
  let r = random(9312 + seed)
  let s = new Sculpt()
  const n = 10
  const pts = Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.22 * r()) * TAU) / n
    return [Math.sin(a) * (0.935 + 0.09 * r()), Math.cos(a) * (0.923 + 0.128 * r()), 0.8 + r() * 0.14]
  })
  s.patch(
    n,
    3,
    (u, v) => {
      let [x, z, h] = pts[Math.round(u * n) % n]
      const f = v <= 0.01 ? 1 : v < 0.65 ? 0.96 : v < 0.91 ? 0.82 : 0.64
      return [f * x, h * v, f * z, 1, u * 6, 1 - v]
    },
    0x6ee2ff,
  )
  let stone = s.geo().toNonIndexed()
  stone.computeVertexNormals()
  let snow = new Sculpt()
  snow.oval([0.008, 0.842, 0.036], [0.876, 0.351, 0.827], 0xf0f7ff, 6, 0, 27, 16, (x, y, z) => [
    x * (1 - 0.21 * y),
    y + 0.112 * Math.sin(z * 6 + seed) * Math.cos(x * 6),
    z * (1 - 0.19 * y),
    0.97 + 0.072 * y,
  ])
  for (let i = 0; i < 7; i++) {
    let a = TAU * r(),
      h = 0.128 + 0.123 * r()
    snow.oval([Math.sin(a) * 0.71, 0.755, Math.cos(a) * 0.718], [h, h * 1.31, h], 0xecf6ff, 6, 0, 10, 7)
  }
  return [stone, snow.geo()]
}
function fish() {
  let g = new Sculpt()
  g.oval([0, 0, 0], [0.437, 0.254, 0.187], 0xff6939, 4, 0, 28, 18, (x, y, z) => [x, y * (1 + x * 0.28), z])
  g.oval([0.212, 0.048, 0], [0.235, 0.201, 0.164], 0xff9634, 4)
  for (let i of [-1, 1]) {
    g.oval([-0.436, i * 0.085, 0], [0.193, 0.116, 0.077], 0xff5b42, 4, 0, 16, 8, (x, y, z) => [
      x,
      y - 0.62 * x * i,
      z,
    ])
    g.oval([0.231, 0.068, i * 0.154], [0.039, 0.045, 0.023], 0x31223c, 3, 0, 12, 8)
    g.oval([0.24, 0.084, i * 0.172], [0.012, 0.012, 0.008], 0xfffeff, 7, 0, 9, 6)
  }
  for (let x of [-0.204, -0.045])
    g.oval([x, 0.003, 0], [0.041, x < -0.1 ? 0.207 : 0.255, x < -0.1 ? 0.175 : 0.193], 0xffeed4, 4, 0, 12, 14)
  return g.geo()
}
const padFrag = `
uniform float clock;
uniform float mode;
uniform float lit;
varying vec2 st;
float disk(float r,float t,float w){return 1.-smoothstep(t-w,t+w,r);}
float ring(float r,float t,float w){return 1.-smoothstep(w*.43,w,abs(r-t));}
float angleDist(vec2 p,float s){return abs(p.y+.52*abs(p.x)-s);}
void main(){
    vec2 p=st*2.-1.;
    float r=length(p),a=atan(p.y,p.x),t=clock;
    vec3 c=vec3(1.);
    float alpha=0.;
    if(mode<.5){
        float d=r+.021*sin(8.*a+.12*t)*cos(3.*a)+.018*sin(13.*a);
        c=mix(vec3(.025,.093,.207),vec3(.049,.469,.68),pow(clamp(d*1.31,0.,1.),4.));
        c+=.12*max(0.,cos(13.*a+3.*r))*ring(d,.707,.129);
        c+=vec3(.232,.61,.682)*ring(d,.80,.045);
        c+=vec3(.45,.69,.83)*ring(d,.824+.022*sin(a*6.+t),.023);
        c+=vec3(.066,.219,.36)*ring(d,.838,.073);
        c+=vec3(.02,.19,.28)*ring(r,.462+.035*sin(5.*a+1.5*t),.022)*smoothstep(-.28,.91,sin(a*3.+t*1.3));
        c+=vec3(.09,.178,.226)*ring(r,.287+.051*sin(3.*a-.8*t),.018)*smoothstep(.0,.82,cos(a*2.-t));
        alpha=disk(d,.895,.091);
    }else if(mode<1.5){
        c=mix(vec3(.04,.477,.522),vec3(.047,.925,.843),smoothstep(-.6,.7,p.y)*.82+.32*ring(r,.64,.276));
        alpha=.95*disk(r,.782,.033)+.39*ring(r,.744,.24);
        float arrow=0.;
        for(int i=0;i<3;i++){
           float y=float(i)*.31-.139;
           float chevron=disk(abs(p.x),.376,.032)*disk(angleDist(p,y),.083,.021);
           arrow+=chevron*(.70+.3*sin(float(i)*1.7-t*6.3));
        }
        c=mix(c,vec3(.97,1.,1.),clamp(arrow,0.,1.));
        c+=ring(r,.738,.028)*vec3(.63,.87,.92);
    }else if(mode<2.5){
        float whorl=sin(a*3.+r*10.+t*3.);
        c=mix(vec3(.17,.063,.438),vec3(.661,.202,.892),r);
        c+=vec3(.29,.124,.49)*whorl*pow(r,1.5);
        c+=vec3(.36,.5,.61)*ring(r,.663,.065);
        c+=vec3(.42,.61,.63)*ring(r,.805,.039)*smoothstep(-.4,.1,sin(a*4.+t*2.1));
        c+=vec3(.6,.8,1.)*pow(max(0.,whorl),31.)*ring(r,.41,.379);
        alpha=disk(r,.84,.06)+.52*ring(r,.784,.18);
    }else if(mode<3.5){
        c=mix(vec3(.99,.847,.624),vec3(.37,1.,.775),lit);
        alpha=(1.-smoothstep(.0,1.,r))*.79;
    }else{
        c=vec3(1.,.44,.192);
        alpha=(1.-smoothstep(.0,.81,r))*.387;
        c+=ring(r,.42,.038)*.64;
    }
    gl_FragColor=vec4(c,clamp(alpha,0.,1.));
}`
export class Scenery {
  constructor(world) {
    this.world = world
    this.geoHouse = igloo()
    this.geoFish = fish()
    this.rockTypes = Array.from({ length: 4 }, (_, i) => crag(i))
    this.plane = new T.PlaneGeometry(2, 2)
    for (let g of [this.geoHouse, this.geoFish, this.plane, ...this.rockTypes.flat()]) g.userData.reuse = true
    this.padMat = Array.from({ length: 5 }, (_, i) => {
      const m = shader({ clock: world.shared.clock, mode: U(i), lit: U(0) }, vWorld, padFrag, {
        transparent: true,
        depthWrite: false,
      })
      m.userData.reuse = true
      return m
    })
    this.things = new T.Group()
    this.fx = new T.Group()
    world.scenery.add(this.things)
    world.overlay.add(this.fx)
    this.glowTex = spriteTex(128, (ctx) => {
      let f = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      f.addColorStop(0, 'rgba(255,245,200,0.96)')
      f.addColorStop(0.2, 'rgba(255,176,110,.625)')
      f.addColorStop(0.65, 'rgba(255,122,76,.19)')
      f.addColorStop(1, 'rgba(255,135,92,0)')
      ctx.fillStyle = f
      ctx.fillRect(0, 0, 128, 128)
    })
    this.world.snowMat.side = T.DoubleSide
  }
  pad(mode, x, z, r, rot = 0) {
    let o = mesh(this.plane, this.padMat[mode], this.fx, x, 0.023, z, r)
    o.rotation.order = 'YXZ'
    o.rotation.x = -Math.PI / 2
    o.rotation.y = -rot
    return o
  }
  boulder(x, z, r, i) {
    const geos = this.rockTypes[i % 4]
    mesh(geos[0], this.world.sideMat, this.things, x, 0, z, r)
    mesh(geos[1], this.world.snowMat, this.things, x, 0, z, r)
    this.world.addBlob(this.fx, x, z, r * 1.58)
  }
  house(x, z, scale, angle) {
    const h = mesh(this.geoHouse, this.world.snowMat, this.things, x, 0, z, scale)
    h.rotation.y = angle
    const portalX = x + Math.sin(angle) * scale * 1.29,
      portalZ = z + Math.cos(angle) * scale * 1.29
    this.world.addBlob(this.fx, x, z, 1.48 * scale)
    this.hearth = this.pad(3, portalX, portalZ, scale * 1.3)
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: this.glowTex,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    glow.position.set(portalX, 0.31 * scale, portalZ)
    glow.scale.setScalar(1.98 * scale)
    glow.material.opacity = 0.473
    this.fx.add(glow)
    this.glow = glow
    return h
  }
  clear() {
    for (let group of [this.things, this.fx]) for (let o of [...group.children]) free(o)
    this.fish = this.halo = this.fishShadow = this.hearth = null
  }
  setup(L, crowd = false) {
    this.clear()
    if (!L) {
      this.house(-3.42, -2.75, 1.32, 0.53)
      this.boulder(3.54, crowd ? -3.58 : -1.67, 1.23, 1)
      this.boulder(4.6, crowd ? -2.34 : -0.33, 0.62, 3)
      return
    }
    const h = L.home
    this.igloo = this.house(h.x, h.z, 0.962, -h.x * 0.13)
    this.closing = 0
    this.bearing = undefined
    this.solids = this.things.children.length
    this.surfaces = this.fx.children.length
    L.rocks.forEach((p, i) => this.boulder(p.x, p.z, p.r, i))
    for (let o of L.holes) this.pad(0, o.x, o.z, o.r * 1.29)
    for (let o of L.jets) this.pad(1, o.x, o.z, 1.03, o.dir)
    for (let o of L.gates) this.pad(2, o.x, o.z, 1.06)
    this.fish = mesh(this.geoFish, this.world.snowMat, this.things, L.fish.x, 0.36, L.fish.z, 1.014)
    this.fishShadow = this.world.addBlob(this.fx, L.fish.x, L.fish.z, 0.529, 0.54)
    this.fishShadow.scale.z = 0.36
    this.halo = this.pad(4, L.fish.x, L.fish.z, 0.942)
  }
  orient(a, L, closing = 0) {
    if (this.bearing === a && this.closing === closing) return
    if (closing !== this.closing) {
      // Drop other stage props out of the close-up, never the igloo.
      for (let piece of this.things.children.slice(this.solids)) {
        if (piece === this.fish) continue
        piece.scale.y = piece.scale.x * (1 - closing)
        piece.visible = closing < 0.98
      }
      for (let pad of this.fx.children.slice(this.surfaces)) {
        if (pad === this.halo || pad === this.fishShadow) continue
        pad.visible = closing < 0.89
      }
    }
    this.closing = closing
    this.bearing = a
    const h = L.home,
      angle = a - (Math.cos(a) * h.x - Math.sin(a) * h.z) * 0.101 + 0.26 * closing
    this.igloo.visible = true
    this.igloo.rotation.y = angle
    const px = h.x + Math.sin(angle) * 1.25,
      pz = h.z + Math.cos(angle) * 1.25
    this.glow.position.set(px, 0.3, pz)
    this.hearth.position.set(px, 0.027, pz)
  }
  animate(t, fish = false, home = false) {
    if (!this.fish) return
    this.fish.visible = this.halo.visible = this.fishShadow.visible = !fish && this.closing < 0.42
    this.fish.position.y = 0.456 + 0.074 * Math.sin(t * 3.2)
    this.fish.rotation.set(
      -0.676,
      (this.bearing || 0) + 0.42 * Math.sin(t * 2.4),
      0.17 + 0.16 * Math.cos(t * 3.8),
      'YXZ',
    )
    this.padMat[3].uniforms.lit.value = home ? 1 : 0
    this.hearth.scale.setScalar(home ? 1.694 + 0.16 * Math.sin(t * 6) : 1.252)
  }
}
