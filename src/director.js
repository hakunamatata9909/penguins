import { lens } from './camera.js'
import { Scenery } from './props.js'
import { Landmarks } from './landmarks.js'
import { Constellation } from './constellation.js'
import { Greeting } from './greeting.js'
import { Effects } from './effects.js'
import { V3 } from './sculpt.js'
import { ease, wrap, mix, clamp, dist } from './math.js'
import { trailFrom, sampleShot } from './physics.js'
import { trainTrace, followers } from './train.js'
import { setScarf } from './birds.js'
import { rescued } from './store.js'

// Local screen-space offsets in metres, from the middle of the family.
// Leave small sightlines between the front row and the bird behind it.
const huddle = {
  2: [
    [-0.96, 0.302],
    [0.918, 0.522],
  ],
  3: [
    [-1.046, 0.085],
    [0.992, 0.255],
    [-0.141, 0.938],
  ],
  4: [
    [-1.183, 0.078],
    [1.165, 0.164],
    [-0.472, 0.94],
    [0.427, 1.008],
  ],
  5: [
    [-1.453, -0.157],
    [1.46, -0.061],
    [-0.877, 0.711],
    [0.793, 0.615],
    [-0.088, 1.107],
  ],
  6: [
    [-1.72, -0.342],
    [1.681, -0.29],
    [-1.054, 0.414],
    [1.01, 0.428],
    [-0.42, 1.163],
    [0.426, 1.07],
  ],
}
export class Director {
  constructor(app) {
    this.a = app
    this.w = app.world
    this.fx = new Effects(this.w)
    this.scenery = new Scenery(this.w)
    this.landmarks = new Landmarks(this.w)
    this.flurry = 0
    this.clock = 0
    this.since = 0
    this.toward = V3()
    this.from = V3()
  }
  menu(spot = 'home') {
    let d = this.a.data
    this.spot = spot
    this.greeting = spot === 'home' ? new Greeting() : null
    this.since = 0
    this.fx.reset()
    this.theme = this.a.picture?.theme ?? (spot !== 'home' || d.ending ? 2 : 0)
    this.w.theme(this.theme)
    this.family = Math.min(
      10,
      spot === 'daily' ? Math.max(0, this.a.daily.kids - 2) : Math.ceil(rescued(d) / 6),
    )
    if (spot === 'wardrobe') this.family = 0
    this.landmarks.select(null)
    if (spot === 'complete') {
      this.family = 10
      this.scenery.clear()
      this.constellation ??= new Constellation(this.w)
    } else if (spot === 'souvenir') {
      this.family = 1
      this.scenery.clear()
      this.landmarks.pose(this.a.picture.id)
      const p = this.landmarks.root.position
      this.w.addBlob(this.scenery.fx, p.x, p.z, 1.96)
    } else {
      if (spot === 'ending') this.family = 4
      this.scenery.setup(null, this.family > 0)
    }
    this.constellation?.show(spot === 'complete')
    this.birds = this.w.birds.reset(spot === 'wardrobe' ? 0 : 2 + this.family, d.scarf)
    this.celebrate = spot === 'complete' || spot === 'ending' || spot === 'daily'
    this.turn = 0
    this.turnUntil = 0
    this.happy = 0
  }
  dress(id) {
    setScarf(this.birds[0], id)
    this.happy = 0.79
    this.turnUntil = 0
    if (!this.a.data.motion) this.turn = 0
  }
  swivel(angle) {
    this.turn = wrap(angle)
    this.turnUntil = this.since + 2.25
  }
  frameWardrobe(t, dt, moving) {
    const { w } = this
    const wide = w.aspect >= 1.35
    const sideHeight = w.width < 610 ? 2.276 : w.aspect < 1.48 ? 2.127 : 1.957
    const hh = Math.max(1.648 / w.aspect, wide ? sideHeight : w.height < 476 ? 2.94 : 2.638)
    const len = hh / Math.tan((17 * Math.PI) / 180)
    const angle = 0.114
    const center = 1.229
    w.look(
      this.toward.set(0, center, 3.1),
      this.from.set(0, center + len * Math.sin(angle), 3.1 + len * Math.cos(angle)),
      34,
      wide ? (w.aspect < 1.48 ? 0.294 : 0.32) : 0.5,
      wide ? 0.515 : w.height < 490 ? 0.414 : 0.439,
    )
    if (this.since > this.turnUntil && !this.a.input.swivel && moving) this.turn *= Math.exp(-6 * dt)
    const pulse = moving ? Math.sin((Math.PI * this.happy) / 0.79) : 0
    this.birds[0].act(
      t,
      0,
      3.1,
      this.turn + 0.132 * Math.sin(t * 0.85),
      0,
      0.193 + 0.25 * pulse,
      pulse * 0.123,
      {
        time: this.since,
        size: 1.552,
        pitch: 0.109,
        look: 0.102 * Math.sin(t * 1.274),
        wave: 0.15 + 0.64 * Math.pow(Math.max(0, Math.cos(t * 1.4)), 3) + 0.31 * pulse,
        smile: 0.87,
        roll: 0.031 * Math.sin(t * 1.18),
      },
    )
  }
  stage(L, instant = false) {
    this.greeting = null
    this.spot = 'run'
    this.constellation?.show(false)
    this.scenery.setup(L)
    this.landmarks.select(L)
    this.birds = this.w.birds.reset(L.kids.length, this.a.data.scarf)
    this.theme = L.theme
    this.w.theme(this.theme)
    this.reset(instant)
  }
  reset(instant = true) {
    this.since = instant ? 1.5 : 0
    this.fx.reset()
    this.trace()
    this.action = 0
    this.look = 0
    this.spurt = 0
    this.touches = []
    this.following = []
    this.awokeAt = -10
    this.scenery.igloo.visible = true
    this.motherYaw = lens(this.w.aspect).yaw
    this.slide = 0
    this.charge = 0
    this.trackDistance = -1
    this.trackTime = -5
    this.trackStart = 0
    this.hasCheered = false
    this.shock = 0
    this.bounce = 0
    this.last = null
    this.tick(0)
  }
  trace(active = null) {
    this.line = trailFrom(this.a.history, active)
    this.route = trainTrace(this.a.L, this.a.history, active)
    this.lead = (this.line.at(-1)?.arc || 0) - (active?.arc || 0)
  }
  kickOff(path) {
    if (!this.a.data.motion) return
    const power = path.aim.power
    // One short fan of ice behind the feet, even on a fast flick.
    for (let i = 0; i < 1 + Math.round(power * 4); i++)
      this.fx.particles.spray(path.frames[0], 0.18 + power * 0.76)
  }
  event(e) {
    const { a, fx } = this
    const b = fx.particles
    let p = a.L.kids[e.i]
    if (e.type === 'wake') this.awokeAt = this.clock
    if (e.type === 'kid') {
      this.touches[e.i] = this.clock
      if (a.data.motion) b.burst(p.x, p.z, 'kid')
      this.bounce = 0.401
    }
    if (e.type === 'bounce') {
      this.shock = 0.125
      b.burst(e.x, e.z, 'bounce', 0.8)
    }
    if (e.type === 'splash') this.shock = 0.216
    if (!['kid', 'bounce'].includes(e.type)) b.burst(e.x, e.z, e.type)
    if (e.type === 'home') this.action = 0.83
  }
  frameHome(t, moving, photo = false) {
    const a = this.a,
      { w, birds, spot } = this
    if (spot === 'complete') return this.constellation.frame(this, t, moving, photo)
    if (spot === 'souvenir') return this.frameSouvenir(t, moving, photo)
    const cheer = this.celebrate
    const wideEnd = !photo && spot === 'ending' && w.aspect >= 1.25
    let portrait = w.aspect < 0.86
    let halfWidth = Math.max(portrait ? 2.407 : 2.687, (cheer ? 3.537 : 3.27) * w.aspect)
    const compact = photo || halfWidth < 4.37
    if (this.family > 0) halfWidth = Math.max(halfWidth, Math.min(3.016, 2.541 + 0.124 * this.family))
    if (photo) halfWidth = 3.055
    if (wideEnd) halfWidth = Math.max(5.037, 2.354 * w.aspect)
    let halfHeight = halfWidth / w.aspect
    const shift = photo ? -0.16 : cheer ? (portrait ? 0.123 : 0.059) : 0.0
    let len = halfHeight / Math.tan((19.6 * Math.PI) / 180)
    let angle = 0.115 + Math.sin(t * 0.31) * 0.008 + (compact && this.family > 0.5 ? 0.077 : 0.0)
    let x = moving ? 0.162 * Math.sin(t * 0.24) : 0
    let center = wideEnd ? 1.34 : 1.476 + shift
    const homeY = 0.5 - 0.038 * ease(0.6, 0.836, w.aspect) - 0.006 * (1 - ease(330, 454, w.height))
    w.look(
      this.toward.set(0, center, 3.48),
      this.from.set(x, center + len * Math.sin(angle), 3.48 + len * Math.cos(angle)),
      39.2,
      wideEnd ? 0.305 : 0.5,
      wideEnd ? 0.462 : spot === 'home' ? homeY : 0.5,
    )
    const eyeTime = photo ? 0 : this.since
    const welcome = moving ? this.greeting : null
    const hopOf = (i) => welcome?.hop(this.clock, i) ?? 0
    const watch = welcome?.look ?? 0,
      turn = welcome?.glance(this.clock) ?? 0
    let pulse = welcome ? hopOf(0) : moving && this.happy > 0 ? Math.sin((this.happy / 0.79) * Math.PI) : 0
    let hello = cheer ? Math.max(0, Math.sin(3.3 * t)) : Math.pow(Math.max(0, Math.cos(t * 1.203 - 0.517)), 2)
    let glance = moving ? Math.sin(t * 1.13) * Math.pow(Math.max(0, Math.cos(t * 1.314 + 1.37)), 3) : 0
    const pitch = 0.086 + 0.046 * Math.sin(t * 1.39) - Math.abs(glance) * 0.17 - Math.abs(turn) * 0.129
    let size = portrait ? 1.472 : 1.524
    birds[0].act(
      t,
      0,
      3.12,
      -0.033 + 0.117 * Math.sin(t * 0.827),
      0,
      0.202 + 0.158 * hello + 0.384 * pulse,
      pulse * 0.23,
      {
        time: eyeTime,
        size,
        pitch,
        wave: hello,
        look: clamp(0.098 * Math.sin(t * 0.9) + 0.319 * glance + 0.182 * watch + 0.146 * turn, -0.437, 0.437),
        smile: cheer ? 1 : 0.7 + 0.27 * Math.cos(t * 1.4),
        roll: 0.046 * Math.sin(t * 1.176),
        squash: 1 - 0.039 * pulse,
      },
    )
    for (let i = 1; i < 3; i++) {
      const s = i === 1 ? -1 : 1
      const greeting = hopOf(i)
      let sq = Math.max(0, Math.cos(t * 2.84 + 1.134 * i)),
        leap = cheer ? 0.32 * sq : 0.31 * sq ** 5 + 0.339 * greeting
      let localX = (portrait ? 1.164 : 1.29) * s + 0.065 * Math.sin(t * 1.77 + i)
      birds[i].act(
        t,
        localX,
        3.554 + 0.312 * s,
        -s * (0.337 + 0.182 * Math.sin(t * 1.244 + i)),
        0,
        0.08 + (i === 1 ? 0.414 : 0.204) + 0.429 * sq + 0.448 * greeting,
        leap,
        {
          size: i === 1 ? 0.879 : 0.782,
          pitch: 0.135 + 0.159 * sq + 0.125 * greeting,
          look: 0.107 * Math.cos(i + 1.32 * t) - s * 0.041 * sq + 0.166 * watch,
          time: eyeTime,
          roll: 0.106 * Math.cos(t * 2 + i),
          smile: 0.53 + 0.467 * sq,
        },
      )
    }
    for (let i = 0; i < this.family; i++) {
      let k = i % 2 === 0 ? 1 : -1,
        j = i >> 1
      const z =
        (compact ? [1.98, 1.874, 1.64, -0.642, -0.348][j] : 1.39 - 0.294 * j) + 0.094 * Math.sin(i + 1.41 * t)
      const depth = 1 + ((3.48 - z) * Math.cos(angle) + (center - 0.57) * Math.sin(angle)) / len
      const x = (compact ? [1.84, 2.293, 2.758, 2.04, 2.515][j] : 1.783 + j * 0.496) * depth * k
      const hop = photo ? 0 : 0.173 * Math.max(0, Math.cos(t * 3.4 + i * 0.82)) ** 5 + 0.296 * hopOf(i + 3)
      const little = compact ? 0.475 + 0.024 * (j % 3) + (j > 2 ? 0.044 : 0) : 0.502 + j * 0.044
      birds[3 + i].act(t, x, z, -k * 0.332, 0, 0.36 + 0.292 * Math.sin(t * 3.62 + i), hop, {
        time: eyeTime,
        size: little,
        pitch: 0.23,
        smile: 0.82,
      })
    }
  }
  frameSouvenir(t, moving, photo) {
    const { w, birds } = this
    const index = this.a.picture.id
    const side = index % 2 ? 1 : -1
    const turn = photo ? 0.49 + index * 1.372 : t
    const phase = moving || photo ? turn : 0.4
    this.landmarks.portrait(index, phase)
    const wide = !photo && w.aspect >= 1.25
    const hh = photo
      ? 2.946 / w.aspect
      : wide
        ? Math.max(5.341 / w.aspect, 2.523)
        : Math.max(2.892 / w.aspect, 3.871)
    const len = hh / Math.tan(Math.PI * 0.1)
    const angle = 0.141,
      center = 1.546
    w.look(
      this.toward.set(0, center, 2.88),
      this.from.set(
        0.155 * Math.sin(phase * 0.371),
        center + len * Math.sin(angle),
        2.88 + len * Math.cos(angle),
      ),
      36,
      wide ? 0.307 : 0.5,
      photo ? 0.5 : wide ? 0.473 : 0.478,
    )
    const time = photo ? 0 : this.since
    const wave = 0.302 + 0.416 * Math.cos(phase * 1.68)
    const pulse = moving ? Math.sin((Math.PI * this.happy) / 0.79) : 0
    birds[0].act(
      turn,
      -0.667 * side,
      2.935,
      0.112 * side + 0.052 * Math.sin(turn),
      0,
      (photo ? 0.426 : 0.239) + 0.19 * pulse,
      0.155 * pulse,
      {
        time,
        size: 1.474,
        pitch: 0.137,
        wave: Math.max(0, wave),
        look: 0.096 * side * Math.sin(turn),
        smile: 1,
        roll: 0.048 * Math.sin(turn + 0.57),
      },
    )
    const poses = [
      [0.433, 3.715, 0.849, -0.233],
      [-1.757, 3.442, 0.831, 0.294],
      [1.666, 3.114, 0.723, -0.474],
    ]
    for (let i = 0; i < 3; i++) {
      const [x, z, size, yaw] = poses[i],
        b = birds[i + 1]
      const hop = moving ? 0.201 * Math.max(0, Math.cos(time * 2.748 + i * 2 + index)) ** 6 : 0
      b.act(turn, x * side, z, yaw * side, 0, 0.396 + 0.22 * Math.sin(phase * 2.337 - i) + 0.926 * hop, hop, {
        size,
        pitch: 0.201 + 0.115 * (i === index % 3),
        time,
        smile: 1,
        roll: 0.093 * Math.sin(phase * 1.639 + i),
      })
    }
  }
  frameLevel(t, dt, moving) {
    const { a, w, fx } = this,
      L = a.L,
      state = a.state,
      shot = a.shot
    const now = a.shotTime
    const aiming = a.preview ?? a.hints?.[0]
    const motion = a.data.motion
    const p = shot ? sampleShot(shot, now) : state
    let collected = state.kids
    let fish = state.fish,
      awake = state.awake
    if (shot) {
      collected = state.kids.slice()
      for (let e of shot.events) {
        if (e.t > now) break
        if (e.type === 'kid') collected.push(e.i)
        if (e.type === 'fish') fish = true
        if (e.type === 'wake') awake = true
      }
    }
    const setup = lens(w.aspect, w.height),
      ratio = w.aspect,
      win = state.done && !a.daily
    const side = ratio >= 1.13
    const count = L.kids.length
    // A close-up from the inside of the floe always leaves ice under the chicks.
    const targetYaw = Math.atan2(-L.home.x, -L.home.z)
    const shift = wrap(targetYaw - setup.yaw)
    // Cut straight to the other side for reverse goals. No spinning the board around.
    const cut = Math.abs(shift) > 1.32 || !motion
    const result = win
      ? !motion
        ? a.wait > 0.23
          ? 1
          : 0
        : cut
          ? a.wait > 0.23
            ? 0.85 + 0.15 * ease(0.23, 1.12, a.wait)
            : 0
          : ease(0.035, 1.03, a.wait)
      : 0
    const focus = cut && result ? 1 : result
    const bearing = setup.yaw + shift * focus
    const sin = Math.sin(bearing),
      cos = Math.cos(bearing)
    w.bearing = setup.yaw
    this.scenery.orient(bearing, L, focus)
    this.landmarks.tick(t, focus, moving)
    const intro = motion ? 1 - ease(0, 0.46, this.since) : 0
    const width = 2.063 + Math.max(0, count - 3) * 0.192
    const closeSize = side ? Math.max(2.167, width / (ratio * 0.527)) : Math.max(3.385, width / ratio)
    // Keep the projection fixed while aiming. The release pulse settles
    // within the first fifth of a second and never changes the physics.
    const release = shot && motion ? shot.aim.power * ease(0, 0.042, now) * (1 - ease(0.042, 0.19, now)) : 0
    const hh = mix(setup.half * (1 - intro * 0.056 + release * 0.009), closeSize, result)
    const angle = mix(setup.tilt - 0.048 * intro, 0.147 + 0.008 * count, focus)
    const d = mix(setup.dist, Math.max(8.02, closeSize * 1.382), focus)
    const stand = win ? (cut ? focus : ease(0.09, 0.78, a.wait)) : 0
    const offset = (L.home.x * L.home.z >= 0 ? 1 : -1) * (1.66 + 0.14 * (count - 2))
    const entryX = L.home.x + Math.sin(targetYaw) * 2.41 + Math.cos(targetYaw) * offset
    const entryZ = L.home.z + Math.cos(targetYaw) * 2.41 - Math.sin(targetYaw) * offset
    // A scratched lane belongs to the glide that carved it. It must not
    // look like a second aim line, especially when turning back on itself.
    if (shot) {
      this.trackTime = this.clock
      this.trackStart = this.lead
    }
    const scratches = 1 - ease(0.082, 0.594, this.clock - this.trackTime)
    fx.track.mesh.visible = focus < 0.64 && scratches > 0 && !a.preview && !a.hints && !a.recall
    let orthoX = mix(setup.base * Math.sin(setup.yaw), entryX, focus)
    let orthoZ = mix(setup.base * Math.cos(setup.yaw), entryZ, focus)
    if (motion && this.shock > 0) orthoX += this.shock * 0.346 * Math.sin(this.clock * 99)
    let centerY = mix(setup.centerY, 0.917, focus)
    w.look(
      this.toward.set(orthoX, centerY, orthoZ),
      this.from.set(
        orthoX + sin * Math.cos(angle) * d,
        centerY + Math.sin(angle) * d,
        orthoZ + cos * Math.cos(angle) * d,
      ),
      (2 * Math.atan(hh / d) * 180) / Math.PI,
      mix(0.5, side ? 0.313 : 0.5, focus),
      mix(0.5, side ? 0.496 : 0.236, focus),
    )
    // The head and the dotted path must agree on the same rendered frame,
    // even on a fast direction change. Only ease the return to idle.
    const facing = shot ? p.yaw : aiming?.frames[0].yaw
    const mother = this.birds[0]
    if (facing != null) this.motherYaw = facing
    else
      this.motherYaw += wrap(bearing + Math.sin(t * 1.22) * 0.143 - this.motherYaw) * (1 - Math.exp(-dt * 12))
    const draw = fx.sling.update(a, this.motherYaw)
    const direction = fx.sling.root.rotation.y
    const pulled =
      draw > 0 ? { ...p, x: p.x - Math.sin(direction) * draw, z: p.z - Math.cos(direction) * draw } : p
    const tension = shot && now < 0 && fx.sling.draw > 0 ? draw / fx.sling.draw : 0
    let target = 0
    if (shot) target = (0.18 + 0.82 * shot.aim.power) * tension
    else if (aiming) target = 0.18 + 0.82 * aiming.aim.power
    else if (fx.sling.demo) {
      // Turn with the first demonstration, then look back at the player.
      const turn = ease(0, 0.38, fx.sling.power)
      this.motherYaw = mix(bearing + 0.143 * Math.sin(t * 1.22), bearing + wrap(direction - bearing), turn)
      target = fx.sling.power
    } else if (a.input.origin) target = 0.12
    this.charge = mix(this.charge, target, 1 - Math.exp(-dt * (shot ? 45 : 20)))
    const load = this.charge
    const aimSlide = shot ? 0.989 - 0.56 * tension : load * 0.43
    this.slide = mix(this.slide, aimSlide, 1 - Math.exp(-dt * 19))
    const trail = this.lead + (shot ? p.arc : 0)
    if (trail !== this.trackDistance) {
      fx.track.show(this.line, trail)
      this.trackDistance = trail
    }
    const lost = shot?.fail && now > shot.t
    const kick = motion && !lost ? ease(0, 0.31, this.bounce) : 0
    const tail = collected.length && !lost ? (0.84 + 1.16 * collected.length) * this.slide : 0
    fx.track.glow(tail, kick, this.trackStart, scratches)
    let fade = 1
    if (shot)
      for (const e of shot.events)
        if (e.type === 'in' && Math.abs(now - e.t - 0.105) < 0.29) {
          fade = Math.min(fade, 0.05 + 0.95 * ease(0.06, 0.25, Math.abs(now - e.t - 0.106)))
        }
    if (lost) fade = 1 - ease(0.0, 0.34, now - shot.t)
    let cx = mix(pulled.x, entryX, stand),
      cz = mix(pulled.z, entryZ, stand)
    if (stand === 1 && cut && a.wait < 0.35) this.motherYaw = bearing
    const proud = stand && motion && this.happy > 0 ? Math.sin((this.happy / 0.79) * Math.PI) : 0
    let hop = stand * 0.151 * Math.max(0, Math.cos(a.wait * 9)) + 0.17 * proud
    mother.act(
      t,
      cx,
      cz,
      this.motherYaw,
      this.slide,
      0.088 + stand * 0.43 + kick * 0.31,
      hop + release * 0.062,
      {
        charge: load,
        look: facing != null ? 0 : undefined,
        size: Math.max(0.02, (1.244 + 0.053 * stand) * fade),
        pitch: mix(0.724, 0.143, stand) - 0.368 * this.slide,
        wave: stand * (0.39 + 0.34 * Math.sin(a.wait * 3.91)) + 0.37 * proud,
        roll: 0.085 * Math.sin(this.motherYaw) * this.slide,
        squash: 1 - load * 0.164 + release * 0.075 + kick * 0.084,
        walk: stand,
        smile: shot || state.done ? 0.91 : 0.284 + 0.209 * Math.sin(t * 3),
      },
    )
    if (shot && now >= 0 && motion && !lost && p.speed > 1.3) {
      this.spurt += dt
      for (let j = 0; this.spurt > 1 / 53 && j < 4; j++, this.spurt -= 1 / 53) fx.particles.spray(p, kick)
      this.spurt = Math.min(this.spurt, 0.038)
    }
    this.following = followers(
      L,
      pulled,
      collected,
      this.line,
      trail,
      this.route,
      this.following,
      (id) => this.clock - (this.touches[id] ?? -9),
      dt,
      motion,
    )
    for (let i = 0; i < L.kids.length; i++) {
      let b = this.birds[i + 1],
        k = L.kids[i],
        index = collected.indexOf(i)
      let seed = i * 5.178 + L.id * 3.319
      let tt = t + seed
      let x = k.x,
        z = k.z
      let hY = bearing + Math.sin(tt * 1.56) * 0.29
      let reach = 0.22 + 0.21 * Math.cos(tt * 4.44)
      let pitch = 0.713,
        slide = 0,
        smile = 0.28 + 0.26 * Math.cos(tt)
      let lift = 0.134 * Math.pow(Math.max(0, Math.sin(tt * 2.272)), 7)
      let excited = !!(a.preview && a.preview.after.kids.includes(i))
      let squish = 1,
        blink,
        roll = 0.038 * Math.sin(tt * 4)
      if (i === L.sleep && !awake) {
        reach = 0.025
        lift = 0
        smile = 0.045
        blink = 0.09
        squish = 0.874 + 0.03 * Math.cos(tt * 2.24)
        roll = -0.257 + 0.033 * Math.sin(tt * 2.24)
        pitch = 0.29
        hY = bearing + 0.185
      } else if (index >= 0) {
        const anchor = this.following[i],
          { f, leap } = anchor
        x = anchor.x
        z = anchor.z
        hY = shot ? anchor.yaw : bearing + 0.25 * Math.cos(tt * 1.51)
        slide = this.slide * 0.923 * f
        pitch = 0.49 - 0.17 * slide
        reach = 0.315 + 0.105 * Math.cos(tt * 7) + leap * 0.52
        lift = leap * (motion ? 0.634 : 0.116) + 0.044 * Math.max(0, Math.sin(tt * 7)) * slide
        smile = 0.971
        if (win) {
          const [dx, rz] = huddle[count][index]
          const wave = cut ? stand : ease(0.1 + 0.043 * index, 0.78 + 0.035 * index, a.wait)
          x = mix(x, entryX + dx * cos + rz * sin, wave)
          z = mix(z, entryZ - dx * sin + rz * cos, wave)
          let pop = Math.pow(Math.max(0, Math.cos(a.wait * 5.87 + index * 2.31)), 5)
          lift += wave * (0.151 + 0.023 * (i % 3)) * pop
          reach += wave * (0.111 + 0.473 * pop + 0.113 * Math.sin(tt * 1.4))
          pitch = 0.226 + 0.094 * Math.cos(tt * 1.616)
          roll += 0.069 * Math.sin(tt * 1.826)
          hY = bearing - dx * 0.247 + 0.19 * Math.sin(t * 1.362 + index * 2.425)
          if (cut && wave === 1 && a.wait < 0.35) b.yaw = hY
        }
      } else if (excited) {
        reach = 0.86 + 0.196 * Math.cos(tt * 12)
        lift = 0.105 + 0.11 * Math.cos(tt * 7.77)
        smile = 0.976
      }
      if (i === L.sleep && awake && index < 0 && this.clock - this.awokeAt < 0.48) {
        const h = Math.sin((Math.PI * (this.clock - this.awokeAt)) / 0.48)
        lift += 0.497 * h
        reach = 0.97
        smile = 1
        pitch += 0.204 * h
      }
      b.yaw += wrap(hY - b.yaw) * (1 - Math.exp(-dt * (shot ? 22 : 10)))
      b.act(t, x, z, b.yaw, slide, reach, lift, {
        size: index < 0 ? 0.899 : (0.729 + 0.044 * stand) * mix(1, this.following[i].fade, slide),
        pitch,
        smile,
        blink,
        squash: squish,
        roll,
      })
    }
    this.scenery.animate(t, fish, collected.length === L.kids.length)
    if (win && focus > 0.85 && motion && !this.hasCheered) {
      this.hasCheered = true
      fx.particles.burst(entryX, entryZ, 'home', 0.953)
    }
    fx.dots.show(t, a.preview, a.hints, !a.guided && !a.shot ? a.recall?.path : null, motion, L)
    fx.frost.update(a)
    fx.forecast.show(L, a.preview ?? a.hints?.[0], motion ? t : 0)
    fx.particles.update(
      t,
      dt,
      this.theme,
      false,
      motion,
      fish ? null : L.fish,
      collected.length === L.kids.length && !state.done ? L.home : null,
    )
  }
  tick(dt) {
    this.since += dt
    this.clock += dt
    this.happy = Math.max(0, (this.happy || 0) - dt)
    this.shock = Math.max(0, (this.shock || 0) - dt)
    this.bounce = Math.max(0, (this.bounce || 0) - dt)
    const moving = this.a.data.motion,
      t = this.clock * (moving ? 1 : 0.55)
    if (this.spot === 'run') this.frameLevel(t, dt, moving)
    else {
      this.greeting?.tick(this, dt)
      if (this.spot === 'wardrobe') this.frameWardrobe(t, dt, moving)
      else this.frameHome(t, moving)
      if (this.celebrate && this.spot !== 'complete' && this.since < 5 && moving) {
        this.flurry += dt
        if (this.flurry > 0.61) {
          const side = Math.floor(this.since / 0.61) % 2 ? 1 : -1
          this.fx.particles.burst(side * (1.68 + Math.random() * 1.04), -2.7, 'home', 0.78)
          this.flurry = 0
        }
      }
      this.fx.particles.update(t, dt, this.theme, true, moving)
    }
  }
  draw() {
    const twilight = this.a.data.motion && this.spot !== 'run' && this.theme === 2
    this.w.render(this.clock, null, twilight ? this.since : -1)
  }
}
