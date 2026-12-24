import * as T from 'three'
import { Frost } from './frost.js'
import { Sling } from './sling.js'
import { TAU, random, mix, clamp, ease } from './math.js'
import { mesh, U, shader, vWorld } from './sculpt.js'
import { trailPoint } from './physics.js'
const sparkV = `
 attribute vec4 color;
 attribute vec2 meta;
 uniform vec2 resolution;
 varying vec4 shade;
 varying float typ;
 void main(){
    vec4 cp=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*cp;
    gl_PointSize=clamp(.5*meta.x*resolution.y*projectionMatrix[1][1]/max(.4,-cp.z),1.,80.);
    typ=meta.y;
    shade=color;
 }`
const sparkF = `
 varying vec4 shade;
 varying float typ;
 void main(){
   vec2 uv=gl_PointCoord*2.-1.;float d=length(uv);
   float v=0.;
   vec3 c=shade.rgb;
   if(typ<.5)v=(1.-smoothstep(.12,.95,d))*.92;
   else if(typ<1.5){
     v=1.-smoothstep(.45,.94,d);
   }else if(typ<2.5){
     vec2 u=abs(uv);
     float a=(sqrt(u.x)+sqrt(u.y));
     v=1.-smoothstep(.84,1.,a)+.47*exp(-d*4.);
   }else{
     vec2 p=uv*1.08;
     p.y=-p.y;
     p.x*=1.04;
     float r=length(p-vec2(0.,.257*sqrt(abs(p.x)*3.52)-.129));
     v=1.-smoothstep(.709,.834,r);
     c+=vec3(.3)*smoothstep(.88,.99,1.-length(p-vec2(-.376,.396)));
   }
   gl_FragColor=vec4(c,shade.a*clamp(v,0.,1.));
 }`
// Rings lie on the ice so depth testing clips them behind penguins and
// rocks, without slicing off the near edge of a camera-facing sprite.
const ringF = `
 varying vec2 st;
 uniform vec4 tint;
 void main(){
   float r=length(st*2.-1.);
   float rim=1.-smoothstep(.031,.086,abs(r-.798));
   float halo=1.-smoothstep(.0,.19,abs(r-.78));
   gl_FragColor=vec4(tint.rgb+rim*.13,tint.a*(.8*rim+.22*halo));
 }`
class Sparks {
  constructor(world, N = 1180) {
    this.n = N
    this.pos = new Float32Array(N * 3)
    this.rgba = new Float32Array(N * 4)
    this.meta = new Float32Array(N * 2)
    const g = (this.g = new T.BufferGeometry())
    for (const [key, data, k] of [
      ['position', this.pos, 3],
      ['color', this.rgba, 4],
      ['meta', this.meta, 2],
    ])
      g.setAttribute(key, new T.BufferAttribute(data, k).setUsage(T.DynamicDrawUsage))
    const m = shader(world.shared, sparkV, sparkF, { transparent: true, depthWrite: false })
    const o = (this.obj = new T.Points(g, m))
    o.frustumCulled = false
    o.renderOrder = 19
    world.overlay.add(o)
    this.pool = []
    this.rings = []
    this.overlay = world.overlay
    this.disk = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    this.flakes = []
    let rng = random(12)
    for (let i = 0; i < 346; i++)
      this.flakes.push([rng() * 30 - 15, rng() * 14, rng() * 28 - 15, rng(), rng() * TAU])
  }
  add(x, y, z, size, type, c, a) {
    let i = this.written
    if (i >= this.n) return
    let j = 3 * i,
      k = 4 * i
    this.pos[j] = x
    this.pos[j + 1] = y
    this.pos[j + 2] = z
    this.meta[2 * i] = size
    this.meta[2 * i + 1] = type
    this.rgba[k] = (c >> 16) / 255
    this.rgba[k + 1] = ((c >> 8) & 255) / 255
    this.rgba[k + 2] = (c & 255) / 255
    this.rgba[k + 3] = a
    this.written++
  }
  emit(x, y, z, vx, vy, vz, life, size, type, c, grav = 4) {
    this.pool.push({ x, y, z, vx, vy, vz, left: life, life, size, type, c, grav })
  }
  ripple(x, z, hex) {
    let o = this.rings.find((item) => !item.visible)
    if (!o) {
      const mat = shader({ tint: U(new T.Vector4()) }, vWorld, ringF, {
        transparent: true,
        depthWrite: false,
      })
      this.rings.push((o = mesh(this.disk, mat, this.overlay)))
      o.renderOrder = 3
    }
    o.material.uniforms.tint.value.set((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, 1)
    o.visible = true
    o.userData.age = 0
    o.position.set(x, 0.098, z)
  }
  burst(x, z, kind = 'kid', scale = 1) {
    const r = Math.random
    const celebrate = kind === 'home',
      swim = kind === 'splash',
      pink = kind === 'kid',
      warp = kind === 'wake' || kind === 'out' || kind === 'in',
      boost = kind === 'jet'
    const c = warp ? 0xe2bbff : boost ? 0x8dffee : swim ? 0xb4f7ff : 0xffffff
    const n = celebrate ? 72 : swim ? 45 : 21
    for (let i = 0; i < n; i++) {
      let a = r() * TAU,
        mag = (0.27 + r() * (celebrate ? 4 : 2.48)) * scale
      let p = mag * Math.cos(a),
        q = mag * Math.sin(a)
      let color = celebrate ? [0xf6ffff, 0xff627d, 0x66efff, 0xac9bff, 0x92fadc][i % 5] : c
      this.emit(
        x + p * 0.17,
        (celebrate ? 0.87 : 0.095) + r() * (warp ? 1.16 : 0.3),
        z + q * 0.17,
        p,
        (0.72 + r() * 2.92) * (celebrate ? 1.65 : 1),
        q,
        (celebrate ? 1.15 : 0.51) + r() * 0.42,
        (celebrate ? 0.14 : 0.046) + r() * 0.146,
        i % 4 === 0 ? 2 : 1,
        color,
        celebrate ? 7.8 : 6.2,
      )
    }
    if (pink || celebrate) this.emit(x, 1.27, z, 0, 1.64, -0.11, 0.88, 0.643, 3, 0xff4868, 1)
    if (pink || swim || boost || warp) this.ripple(x, z, pink ? 0x83ffec : c)
  }
  spray(p, kick) {
    let r = Math.random
    for (let i = 0; i < 3; i++) {
      const side = r() < 0.5 ? 1 : -1
      let m = Math.cos(p.yaw),
        n = Math.sin(p.yaw)
      let k = r() * (1.9 + kick * 1.2) * side,
        o = (0.377 + kick * 0.127) * side
      this.emit(
        p.x + 0.31 * -n + m * o,
        0.103,
        p.z - 0.31 * m - n * o,
        -n * (1 + kick * 2.2) + m * k,
        0.54 + 1.64 * r(),
        -m * (1 + kick * 2.2) - n * k,
        0.29 + 0.32 * r() + 0.09 * kick,
        r() * 0.119 + 0.055 + 0.094 * kick,
        r() > 0.24 + 0.31 * kick ? 1 : 2,
        kick > 0.29 && i ? 0x8dffea : 0xf6ffff,
        4.47,
      )
    }
  }
  update(t, dt, theme, menu, motion, fish, home, boost) {
    this.written = 0
    const night = theme === 2,
      wind = theme === 1
    let n = motion ? (wind ? 321 : menu ? 158 : 92) : 0
    for (let i = 0; i < n; i++) {
      let [x, y, z, k, p] = this.flakes[i]
      y = (y + 14000 - (0.45 + k * 0.65) * t) % 14
      x = wind ? ((x + 30000 + t * (k + 3)) % 30) - 15 : x + 0.43 * Math.sin(p + t * 0.56)
      z = z + 0.18 * Math.cos(p + t * 0.85)
      let s = 0.027 + 0.072 * k
      let a = (0.4 + 0.55 * Math.cos(p + t * 1.17) ** 2) * ease(0, 1.1, y)
      if (menu && z > 5.99) a *= 0.57
      this.add(x, y, z, s, i % 8 === 0 ? 2 : 0, 0xf5fcff, a)
    }
    if (motion) {
      for (let i = 0; i < 46; i++) {
        const [x, , z, , k] = this.flakes[i]
        let a = ease(0.54, 1, Math.cos(k + t * (1 + 0.38 * k)))
        if (a > 0.01) this.add(x * 0.334, 0.054, z * 0.47, a * 0.232, 2, 0xffffff, a * 0.92)
      }
    }
    if (fish) {
      for (let j = 0; j < 3; j++) {
        let q = (j * TAU) / 3 + t * 1.41,
          a = ease(-0.75, 0.53, Math.sin(q * 1.52))
        this.add(
          fish.x + 0.567 * Math.sin(q),
          0.56 + 0.29 * Math.sin(q * 1.37),
          fish.z + 0.48 * Math.cos(q),
          0.23 * a + 0.06,
          2,
          0xffffff,
          a,
        )
      }
    }
    if (home)
      for (let j = 0; j < 9; j++) {
        let b = j * 0.72 + t * 1.74
        this.add(
          home.x + Math.sin(b) * 1.24,
          0.33 + 0.072 * Math.sin(t * 2 + b),
          home.z + Math.cos(b) * 1.24,
          0.113 + 0.08 * Math.sin(b + 2.32 * t),
          2,
          0xaaffed,
          0.83,
        )
      }
    for (let o of this.rings) {
      if (!o.visible) continue
      const f = (o.userData.age += dt) / 0.46
      if (f >= 1 || !motion) {
        o.visible = false
        continue
      }
      o.scale.setScalar(1.22 + 1.62 * f * (2 - f))
      o.material.uniforms.tint.value.w = 1 - ease(0.13, 1, f)
    }
    let keep = 0
    for (let p of this.pool) {
      p.left -= dt
      if (p.left <= 0) continue
      p.vy -= p.grav * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      if (p.y < -0.008) continue
      this.pool[keep++] = p
      let f = p.left / p.life
      let a = ease(0, 0.47, f)
      const s = p.size * Math.min(1, 0.47 + f)
      this.add(p.x, p.y, p.z, s, p.type, p.c, a)
    }
    this.pool.length = keep
    for (let a of Object.values(this.g.attributes)) a.needsUpdate = true
    this.g.setDrawRange(0, this.written)
  }
}
const trackFrag = `
 varying vec2 st;
 uniform sampler2D rnd;
 uniform float journey;
 uniform float together;
 uniform float push;
 uniform float laneStart, laneOpacity;
 void main(){
    float d=abs(st.x);
    float age=journey-st.y;
    float m=texture2D(rnd,st*vec2(.23,.047)).r;
    float scour=1.-smoothstep(.022,.132,abs(d-.76+.054*m));
    float haze=(1.-smoothstep(.53,.84,d))*m;
    float alpha=(.72*scour+.42*haze)*(1.-smoothstep(.0,4.6,age)*.86);
    // Two thin luminous runners fan out behind the leader. They stop at
    // the tail of the live train and fade with the last chick's impulse.
    float activeTail=(1.-smoothstep(together,together+1.15,age))*smoothstep(.15,1.1,together);
    float groove=1.-smoothstep(.04,.192,abs(d-.723));
    float core=(1.-smoothstep(.32,.99,d))*(.71+.29*m);
    float boost=activeTail*(.39+.61*push);
    vec3 c=mix(vec3(.935,1.,1.),mix(vec3(.05,.964,.903),vec3(.86,1.,.972),groove),activeTail);
    alpha+=boost*(.574*core+.74*groove);
    gl_FragColor=vec4(c,min(alpha,1.)*laneOpacity*smoothstep(laneStart,laneStart+.28,st.y));
 }`
class Track {
  constructor(world) {
    const g = (this.g = new T.BufferGeometry()),
      ix = []
    this.p = new Float32Array(2600 * 3)
    this.uv = new Float32Array(2600 * 2)
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage))
    g.setAttribute('uv', new T.BufferAttribute(this.uv, 2).setUsage(T.DynamicDrawUsage))
    g.setIndex(new T.BufferAttribute(new Uint16Array(1299 * 6), 1))
    this.mat = shader(
      { ...world.shared, journey: U(0), together: U(0), push: U(0), laneStart: U(0), laneOpacity: U(0) },
      vWorld,
      trackFrag,
      {
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      },
    )
    this.mesh = mesh(g, this.mat, world.overlay)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 1
    g.setDrawRange(0, 0)
  }
  glow(length, kick, start, opacity) {
    this.mat.uniforms.laneStart.value = start
    this.mat.uniforms.laneOpacity.value = opacity
    this.mat.uniforms.together.value = length
    this.mat.uniforms.push.value = kick
  }
  show(frames, d) {
    if (!frames?.length || d < 0.04) {
      this.g.setDrawRange(0, 0)
      return
    }
    let count = 0
    const id = this.g.index.array
    let j = 0,
      prev = -1,
      skip = false
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i]
      if (f.arc > d) break
      if (f.jump || prev > f.arc) skip = true
      if (f.arc - prev < 0.085 && !skip) continue
      const x = 0.577 * Math.cos(f.yaw),
        z = -0.577 * Math.sin(f.yaw)
      let k = j * 6
      this.p[k] = f.x - x
      this.p[k + 1] = 0.013
      this.p[k + 2] = f.z - z
      this.p[k + 3] = f.x + x
      this.p[k + 4] = 0.013
      this.p[k + 5] = f.z + z
      this.uv[j * 4] = -1
      this.uv[j * 4 + 1] = f.arc
      this.uv[j * 4 + 2] = 1
      this.uv[j * 4 + 3] = f.arc
      if (j > 0 && !skip) {
        let q = j * 2
        id[count++] = q - 2
        id[count++] = q - 1
        id[count++] = q
        id[count++] = q - 1
        id[count++] = q + 1
        id[count++] = q
      }
      skip = false
      prev = f.arc
      j++
      if (j >= 1299) break
    }
    this.g.index.needsUpdate =
      this.g.attributes.position.needsUpdate =
      this.g.attributes.uv.needsUpdate =
        true
    this.mat.uniforms.journey.value = d
    this.g.setDrawRange(0, count)
  }
}
const pointV = `
attribute vec3 dotColor;
attribute vec2 data;
varying vec3 tint;
varying float mode;
uniform vec2 resolution;
uniform float pixelUnit;
void main(){
    vec4 pos=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*pos;
    gl_PointSize=.5*resolution.y*projectionMatrix[1][1]*data.x/(-pos.z);
    mode=data.y;
    // Keep the impact arrow and landing mark legible over the flock.
    if(mode<-.5){
        gl_Position.z=-.99*gl_Position.w;
        if(mode< -5.)gl_PointSize=clamp(gl_PointSize,16.*pixelUnit,30.*pixelUnit);
        else if(mode< -3.5)gl_PointSize=max(gl_PointSize,29.*pixelUnit);
        else gl_PointSize=clamp(gl_PointSize,16.*pixelUnit,34.*pixelUnit);
    }
    if(mode>1.5)gl_PointSize=clamp(gl_PointSize,15.*pixelUnit,30.*pixelUnit);
    tint=dotColor;
}`
const pointF = `
 varying vec3 tint;
 varying float mode;
 float stroke(vec2 p,vec2 a,vec2 b){
   vec2 d=b-a;
   return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
 }
 void main(){
     vec2 p=gl_PointCoord*2.-1.;
     float r=length(p);
     float a=1.-smoothstep(.812,.997,r);
     float d=length(p-vec2(.0,-.073));
     vec3 c=mix(vec3(.049,.245,.498),tint,1.-smoothstep(.61,.74,d));
     if(mode< -5.){
        // White tip at the *incoming* contact; cyan chevrons follow the rebound.
        vec2 dir=vec2(cos(mode+10.),sin(mode+10.));
        vec2 q=vec2(dot(p,dir),abs(dot(p,vec2(-dir.y,dir.x))));
        float head=max(q.y-.51,max(q.x+1.24*q.y-.57,-q.x-.20-.45*q.y));
        a=1.-smoothstep(.13,.23,head);
        c=mix(vec3(1.),vec3(.03,.19,.34),smoothstep(-.055,.045,head));
     }else if(mode< -3.5){
        // Open corners leave the chick's face legible.
        float line=abs(r-.842);
        float corner=smoothstep(.117,.221,min(abs(p.x),abs(p.y)));
        a*=corner*(1.-smoothstep(.083,.141,line));
        c=mix(vec3(.04,.204,.431),tint,1.-smoothstep(.035,.076,line));
     }else if(mode< -1.5){
        float ink;
        if(mode< -2.5){
          ink=min(stroke(p,vec2(-.391,-.017),vec2(-.108,.265)),
                  stroke(p,vec2(-.108,.265),vec2(.389,-.306)));
        } else {
          ink=min(stroke(p,vec2(-.286,-.286),vec2(.286,.286)),
                  stroke(p,vec2(-.286,.286),vec2(.286,-.286)));
        }
        c=mix(vec3(.035,.183,.361),tint,1.-smoothstep(.704,.822,r));
        c=mix(c,vec3(.04,.165,.295),1.-smoothstep(.102,.182,ink));
        c=mix(c,vec3(1.),smoothstep(.736,.814,r)*(1.-smoothstep(.843,.928,r)));
     }else if(mode<-.5){
        float center=1.-smoothstep(.165,.292,r);
        a*=max(center,smoothstep(.371,.54,r));
        c=mix(vec3(.041,.188,.374),tint,smoothstep(.496,.574,r)*(1.-smoothstep(.72,.84,r)));
        c=mix(c,tint,1.-smoothstep(.11,.206,r));
     }else if(mode>1.5){
        // A chevron along the outgoing leg, measured in screen space.
        float angle = mode - 6.;
        vec2 dir = vec2(cos(angle),sin(angle));
        vec2 q = vec2(dot(p,dir),dot(p,vec2(-dir.y,dir.x)));
        float chevron = max(abs(q.y)-.48,abs(q.x+.88*abs(q.y)-.235)-.18);
        c=mix(vec3(.035,.206,.405),tint,smoothstep(.75,.88,r));
        c=mix(c,vec3(1.),1.-smoothstep(-.07,.06,chevron));
     } else if(mode>0.){
        a*=smoothstep(.42,.622,d);
        c=mix(c,tint,smoothstep(.66,.73,d)*(1.-smoothstep(.753,.87,d)));
     }
     gl_FragColor=vec4(c,a*.98);
 }`
// One draw for all the predicted catches, flat on the ice and below faces.
const forecastV = `
  varying vec2 st;
  varying vec3 shade;
  void main(){
    st=uv;
    shade=instanceColor;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }
`
const forecastF = `
  varying vec2 st;
  varying vec3 shade;
  void main(){
    vec2 p=st*2.-1.;
    float d=length(p), rim=abs(d-.728);
    float aura=1.-smoothstep(.477,.978,d);
    float edge=1.-smoothstep(.049,.142,rim);
    float bright=1.-smoothstep(.013,.069,rim);
    vec3 col=mix(shade,vec3(.047,.281,.388),edge*.926);
    col=mix(col,shade+.089,bright);
    gl_FragColor=vec4(col,.34*aura+.621*edge+.245*bright);
  }
`
class Forecast {
  constructor(world) {
    const geo = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
    const mat = shader({}, forecastV, forecastF, { transparent: true, depthWrite: false })
    const o = (this.obj = new T.InstancedMesh(geo, mat, 9))
    o.frustumCulled = false
    o.renderOrder = 2
    o.visible = false
    this.colors = [
      new T.Color().setRGB(0.349, 1, 0.814),
      new T.Color().setRGB(1, 0.763, 0.649),
      new T.Color().setRGB(0.882, 0.749, 1),
    ]
    this.matrix = new T.Matrix4()
    world.overlay.add(o)
  }
  show(L, path, t) {
    const o = this.obj
    o.visible = false
    if (!path || path.fail) return
    let n = 0
    for (let e of path.events) {
      const fish = e.type === 'fish',
        wake = e.type === 'wake'
      if (!fish && !wake && e.type !== 'kid') continue
      if (wake && path.after.kids.includes(e.i)) continue
      const p = fish ? L.fish : L.kids[e.i]
      if (!path.done && Math.hypot(p.x - path.after.x, p.z - path.after.z) < 0.88) continue
      const r = (fish ? 0.836 : 0.921) + 0.029 * Math.sin(t * 4.4 - 1.613 * n)
      o.setMatrixAt(n, this.matrix.makeScale(r, 1, r).setPosition(p.x, 0.042, p.z))
      o.setColorAt(n, this.colors[fish ? 1 : wake ? 2 : 0])
      n++
    }
    if (n) {
      o.count = n
      o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true
      o.visible = true
    }
  }
}
class Dots {
  constructor(world) {
    this.world = world
    let geo = (this.g = new T.BufferGeometry())
    this.p = new Float32Array(512 * 3)
    this.c = new Float32Array(512 * 3)
    this.d = new Float32Array(512 * 2)
    for (let [attr, arr, k] of [
      ['position', this.p, 3],
      ['dotColor', this.c, 3],
      ['data', this.d, 2],
    ])
      geo.setAttribute(attr, new T.BufferAttribute(arr, k).setUsage(T.DynamicDrawUsage))
    this.pixelUnit = U(1)
    let mat = shader({ ...world.shared, pixelUnit: this.pixelUnit }, pointV, pointF, {
      transparent: true,
      depthWrite: false,
      depthTest: true,
    })
    this.obj = new T.Points(geo, mat)
    this.obj.frustumCulled = false
    this.obj.renderOrder = 14
    world.overlay.add(this.obj)
    geo.setDrawRange(0, 0)
  }
  add(p, sz, c, mode = 0) {
    let j = this.count++
    this.p.set([p.x, 0.121, p.z], 3 * j)
    this.c.set([(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255], 3 * j)
    this.d.set([sz, mode], 2 * j)
  }
  // Give stop and turn markers priority. Projected dots on a near head-on
  // rebound often trace the same pixels twice, once in each direction.
  crowded(p, size) {
    for (let j = 0; j < this.count; j++) {
      const x = this.p[3 * j] - p.x,
        z = this.p[3 * j + 2] - p.z
      const gap = (size + this.d[2 * j]) * 0.66
      if (x * x + z * z < gap * gap) return true
    }
    return false
  }
  // A fish can be directly against a wall. Look along the same outgoing
  // segment for a clear place to draw the chevron, never beyond another turn.
  turnMarker(L, path, e, near) {
    const stop =
      path.events.find((other) => other.arc > e.arc && ['in', 'bounce', 'jet'].includes(other.type))?.arc ??
      path.arc
    let out
    // The normal marker would be under the parent's feet. Put it on
    // the first clear stretch ahead of the beak instead.
    const first = near ? e.arc + 1.34 : 0
    const offsets = [0.44, 0.83, 1.183, 1.57, 1.953]
    for (const offset of offsets) {
      const at = e.arc + first + offset
      if (at >= stop) break
      const q = trailPoint(path, at)
      if (q.jump || this.crowded(q, 0.65)) continue
      if (!out && !near) out = q
      const close = (o, r) => Math.hypot(q.x - o.x, q.z - o.z) < r
      if (
        (!path.from.fish && close(L.fish, 0.971)) ||
        close(L.home, 1.05) ||
        this.world.birds.list.some((b) => close(b.obj.position, b.chick ? 0.863 : 1.173))
      )
        continue
      out = q
      break
    }
    if (!out) return
    const a = this.world.sample(e.x, e.z, 0.121)
    const b = this.world.sample(out.x, out.z, 0.121)
    this.add(out, 0.61, 0x82faff, 6 + Math.atan2(b.y - a.y, b.x - a.x))
  }
  show(t, path, ghost, last, motion = true, L) {
    this.count = 0
    this.pixelUnit.value = this.world.dpr || 1
    const teaching = !path && !!ghost?.[0]
    if (teaching) path = ghost[0]
    if (!path && last) {
      const tint = last.fail ? 0xff829b : 0xafcde4
      this.add(last.frames.at(-1), 0.617, tint, 1)
      for (let d = 1; d < last.arc - 0.46; d += 0.478) {
        const p = trailPoint(last, d)
        if (!this.crowded(p, 0.162)) this.add(p, 0.162, tint)
      }
    }
    if (path) {
      const helped = path.arc - path.soloArc > 0.066
      const edge = path.fail ? 0xff677c : path.done || teaching ? 0x65ffbb : helped ? 0x81ffe2 : 0xffffff
      const end = path.frames.at(-1)
      const occupied =
        !path.done &&
        !path.fail &&
        ((!path.from.fish && Math.hypot(L.fish.x - end.x, L.fish.z - end.z) < 0.88) ||
          this.world.birds.list.some(
            ({ obj, chick }) =>
              Math.hypot(obj.position.x - end.x, obj.position.z - end.z) < (chick ? 0.88 : 1.03),
          ))
      if (occupied) this.add(end, 1.626, edge, -4)
      else this.add(end, path.done || path.fail ? 0.836 : 0.762, edge, path.done ? -3 : path.fail ? -2 : -1)
      let firstTurn = Infinity
      for (const e of path.events) {
        if (e.type === 'bounce') {
          firstTurn = Math.min(firstTurn, e.arc)
          const near = e === path.events[0] && e.arc < 2.1
          if (near && !this.crowded(e, 0.54)) {
            const a = this.world.sample(path.from.x, path.from.z, 0.121)
            const b = this.world.sample(e.x, e.z, 0.121)
            this.add(e, 0.57, 0xffffff, -10 + Math.atan2(b.y - a.y, b.x - a.x))
          }
          this.turnMarker(L, path, e, near)
        }
      }
      if (motion && (teaching || firstTurn < Infinity) && path.arc > 0.001) {
        const guide = trailPoint(path, (t * (teaching ? 4.55 : 7.84)) % path.arc)
        if (!this.crowded(guide, 0.388)) this.add(guide, 0.388, 0xffffff)
      }
      if (!path.fail && !teaching && path.arc - path.soloArc > 1.164) {
        const alone = trailPoint(path, path.soloArc)
        if (!this.crowded(alone, 0.341)) this.add(alone, 0.341, 0xa4ffea, 1)
      }
      // Anchor spacing at the launch point, so changing power doesn't slide
      // the dots around. In a shared lane only the returning dots survive.
      for (let n = Math.floor(path.arc / 0.36); n > 1; n--) {
        const arc = n * 0.36,
          p = trailPoint(path, arc)
        const extra = !path.fail && arc > path.soloArc
        const size = extra || teaching ? 0.239 : arc > firstTurn ? 0.211 : 0.199
        if (!this.crowded(p, size))
          this.add(
            p,
            size,
            teaching
              ? 0x8affc7
              : extra
                ? 0x72ffdc
                : arc > path.arc - 1.1 && (path.done || path.fail)
                  ? edge
                  : arc > firstTurn
                    ? 0x74eeff
                    : 0xffffff,
          )
      }
    }
    for (const a of Object.values(this.g.attributes)) a.needsUpdate = true
    this.g.setDrawRange(0, this.count)
  }
}
export class Effects {
  constructor(world) {
    this.sling = new Sling(world)
    this.frost = new Frost(world)
    this.particles = new Sparks(world)
    this.track = new Track(world)
    this.dots = new Dots(world)
    this.forecast = new Forecast(world)
  }
  reset() {
    this.sling.hide()
    this.frost.hide()
    this.particles.pool.length = 0
    this.particles.rings.forEach((o) => (o.visible = false))
    this.dots.show(0)
    this.forecast.show()
    this.track.show([], 0)
  }
}
