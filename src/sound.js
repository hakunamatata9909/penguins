// Original score and effects, synthesized locally. No audio files or requests.
const hz = (n) => 440 * 2 ** ((n - 69) / 12)
const transpose = [0, -2, -4, -7, 1]
const themes = [
  {
    bpm: 97,
    bass: [50, 47, 43, 45, 50, 54, 55, 45],
    chords: [
      [57, 62, 66],
      [54, 59, 62],
      [55, 59, 62],
      [57, 61, 64],
      [57, 62, 66],
      [57, 62, 66],
      [55, 59, 62],
      [57, 62, 64],
    ],
    line: [
      78, 81, 0, 78, 76, 74, 0, 0, 73, 74, 0, 76, 71, 0, 0, 0, 71, 74, 78, 0, 79, 78, 76, 0, 73, 0, 69, 0, 0,
      0, 0, 0, 74, 0, 81, 0, 83, 81, 0, 78, 76, 0, 74, 0, 78, 0, 0, 0, 79, 0, 78, 74, 71, 0, 76, 0, 73, 0, 76,
      0, 74, 0, 0, 0,
    ],
  },
  {
    bpm: 110,
    bass: [45, 41, 48, 43, 45, 41, 43, 40],
    chords: [
      [52, 57, 60],
      [53, 57, 60],
      [55, 60, 64],
      [55, 59, 62],
      [57, 60, 64],
      [57, 60, 65],
      [55, 59, 62],
      [52, 56, 59],
    ],
    line: [
      76, 0, 72, 0, 69, 0, 71, 72, 77, 76, 0, 72, 0, 69, 0, 0, 67, 0, 72, 0, 76, 0, 79, 0, 74, 0, 0, 0, 71, 0,
      0, 0, 72, 0, 76, 69, 72, 0, 81, 0, 77, 76, 74, 72, 0, 0, 0, 0, 71, 72, 0, 74, 76, 0, 74, 0, 68, 0, 71,
      0, 64, 0, 0, 0,
    ],
  },
  {
    bpm: 81,
    bass: [46, 41, 43, 38, 39, 46, 39, 41],
    chords: [
      [53, 58, 62],
      [53, 57, 60],
      [55, 58, 62],
      [53, 57, 62],
      [55, 58, 63],
      [53, 58, 62],
      [51, 55, 58],
      [53, 57, 60],
    ],
    line: [
      74, 0, 0, 72, 70, 65, 0, 0, 69, 0, 72, 0, 77, 0, 0, 0, 79, 0, 77, 74, 0, 72, 0, 0, 69, 0, 65, 0, 0, 0,
      0, 0, 67, 0, 72, 70, 67, 0, 0, 0, 65, 0, 70, 0, 74, 0, 77, 0, 75, 0, 0, 74, 72, 0, 70, 0, 69, 0, 65, 0,
      70, 0, 0, 0,
    ],
  },
  {
    // Hidden glacier. A wooden mallet answers the falling notes in G.
    bpm: 108,
    bass: [43, 50, 40, 48, 45, 47, 48, 50],
    chords: [
      [55, 59, 62],
      [54, 57, 62],
      [55, 59, 64],
      [55, 60, 64],
      [57, 60, 64],
      [55, 59, 62],
      [55, 60, 64],
      [57, 62, 66],
    ],
    line: [
      79, 76, 74, 0, 71, 74, 0, 0, 0, 69, 74, 78, 76, 0, 74, 0, 71, 74, 76, 0, 0, 71, 67, 0, 0, 67, 72, 0, 71,
      67, 0, 0, 72, 71, 69, 0, 64, 67, 69, 0, 0, 71, 74, 0, 79, 0, 76, 74, 76, 0, 72, 67, 0, 67, 69, 72, 74,
      0, 69, 0, 66, 0, 0, 0,
    ],
  },
  {
    // Dreaming island. A gentle six-beat cradle song in E-flat.
    bpm: 76,
    beats: 6,
    bass: [39, 46, 48, 43, 44, 39, 41, 46],
    chords: [
      [55, 58, 63],
      [53, 58, 62],
      [55, 60, 63],
      [55, 58, 62],
      [56, 60, 63],
      [55, 58, 63],
      [53, 56, 60],
      [53, 58, 62],
    ],
    line: [
      70, 0, 67, 63, 0, 0, 65, 0, 67, 70, 0, 0, 72, 0, 70, 67, 0, 63, 62, 0, 0, 0, 0, 0, 63, 0, 68, 72, 0, 0,
      70, 0, 67, 63, 0, 62, 60, 0, 63, 65, 0, 68, 65, 0, 0, 0, 0, 0,
    ],
  },
]
// Each syllable is [start ms, length ms, onset Hz, crest Hz, tail Hz, crest position, level].
// Vary the response to each new arrival, including a couple of two-syllable calls.
const peeps = [
  [[0, 207, 485, 1035, 575, 0.38, 1]],
  [
    [0, 92, 740, 985, 778, 0.32, 0.63],
    [98, 139, 667, 1190, 900, 0.53, 0.91],
  ],
  [[0, 183, 854, 1090, 494, 0.22, 0.96]],
  [[0, 212, 620, 1160, 930, 0.7, 0.94]],
  [
    [0, 114, 670, 1117, 680, 0.38, 0.94],
    [121, 120, 855, 1030, 700, 0.4, 0.72],
  ],
  [[0, 239, 568, 1206, 642, 0.4, 0.94]],
]
function chickVoice(ctx, index) {
  const notes = peeps[index]
  const rate = ctx.sampleRate
  const [delay, duration] = notes[notes.length - 1]
  const buffer = ctx.createBuffer(1, Math.ceil(((delay + duration) * rate) / 1000), rate)
  const samples = buffer.getChannelData(0)
  const tau = Math.PI * 2
  let seed = 1235 + index,
    air = 0,
    jitter = 0
  for (const [ms, len, start, peak, end, crest, amp] of notes) {
    const offset = Math.floor((ms * rate) / 1000)
    const total = Math.floor((len * rate) / 1000)
    let phase = 0
    for (let n = 0; n < total; n++) {
      const u = n / (total - 1),
        t = n / rate
      const rising = u < crest
      const x = rising ? u / crest : (u - crest) / (1 - crest)
      const pitch = rising ? peak - (peak - start) * (1 - x) ** 2 : peak + (end - peak) * x * x * (3 - 2 * x)
      // A little breath and uneven vibrato keep this separate from the bell melody.
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const noise = seed / 2147483648 - 1
      air += 0.28 * (noise - air)
      jitter += 0.035 * (air - jitter)
      const wobble = Math.sin(tau * (13 + index) * t + 0.7 * Math.sin(52 * t))
      phase += (tau * pitch * (0.92 + 0.028 * wobble + 0.14 * jitter + 0.012 * Math.sin(317 * t))) / rate
      const mouth = Math.sin(Math.PI * u)
      const body =
        Math.sin(phase) +
        0.22 * Math.sin(0.5 * phase + 0.6) +
        (0.13 + 0.26 * mouth) * Math.sin(2 * phase + 0.22) +
        (0.21 - 0.11 * mouth) * Math.sin(3 * phase + 0.8) +
        0.075 * Math.sin(4 * phase + 0.4)
      const attack = Math.min(1, t / 0.018)
      const env =
        attack *
        attack *
        (3 - 2 * attack) *
        (1 - u ** 3) ** 2 *
        (1 + 0.14 * wobble + 0.13 * Math.sin(217 * t + 3 * wobble))
      samples[offset + n] = amp * env * (body + 0.16 * air)
    }
  }
  return buffer
}
export class Sound {
  constructor(data) {
    this.data = data
    this.theme = 0
    this.beat = 0
    this.on = true
    this.pause = false
    this.lastPeep = -1
    this.voices = []
  }
  unlock() {
    if (this.failed) return
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    try {
      const C = window.AudioContext || window.webkitAudioContext
      const c = (this.ctx = new C())
      const gain = (node = c.destination) => {
        const g = c.createGain()
        g.connect(node)
        return g
      }
      this.main = gain()
      this.main.gain.value = 0.63
      this.music = gain(this.main)
      this.fx = gain(this.main)
      this.music.gain.value = this.data.music ? 0.264 : 0
      this.fx.gain.value = this.data.sound ? 0.435 : 0
      this.pan = [-1, -0.5, 0, 0.5, 1].map((x) => {
        if (!c.createStereoPanner) return this.fx
        const p = c.createStereoPanner()
        p.pan.value = x * 0.446
        p.connect(this.fx)
        return p
      })
      const echo = c.createDelay(1.3)
      echo.delayTime.value = 0.294
      const wet = gain(this.main)
      wet.gain.value = 0.193
      const refeed = gain(echo)
      refeed.gain.value = 0.22
      this.music.connect(echo)
      echo.connect(wet)
      echo.connect(refeed)
      const n = Math.floor(c.sampleRate * 1.87)
      this.noise = c.createBuffer(1, n, c.sampleRate)
      const d = this.noise.getChannelData(0)
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
      const breeze = c.createBufferSource()
      breeze.buffer = this.noise
      breeze.loop = true
      const filter = (this.filter = c.createBiquadFilter())
      filter.type = 'bandpass'
      filter.frequency.value = 1174
      filter.Q.value = 0.78
      this.hiss = gain(this.fx)
      this.hiss.gain.value = 0
      breeze.connect(filter)
      filter.connect(this.hiss)
      breeze.start()
      this.next = c.currentTime
      this.sync()
      this.ctx.resume().catch(() => {})
    } catch {
      this.failed = true
    }
  }
  sync() {
    if (!this.ctx || this.failed) return
    const now = this.ctx.currentTime
    this.music.gain.setTargetAtTime(this.data.music ? (this.pause ? 0.094 : 0.264) : 0, now, 0.031)
    this.fx.gain.setTargetAtTime(this.data.sound ? 0.435 : 0, now, 0.017)
  }
  setTheme(i) {
    if (this.theme === i) return
    this.theme = i
    this.beat = 0
  }
  suspend(hidden) {
    if (!this.ctx) return
    if (hidden) this.ctx.suspend().catch(() => {})
    else this.ctx.resume().catch(() => {})
  }
  tone(start, end, length, level, wave = 'sine', delay = 0, music = false, attack = 0.008) {
    const c = this.ctx
    if (!c || this.failed || !(music ? this.data.music : this.data.sound)) return
    let t = c.currentTime + Math.max(0, delay)
    const o = c.createOscillator(),
      g = c.createGain()
    o.type = wave
    o.frequency.setValueAtTime(start, t)
    if (start !== end) o.frequency.exponentialRampToValueAtTime(end, t + length)
    g.gain.setValueAtTime(0.00003, t)
    g.gain.linearRampToValueAtTime(level, t + attack)
    g.gain.exponentialRampToValueAtTime(0.00003, t + length)
    o.connect(g)
    g.connect(music ? this.music : (this.voice ?? this.fx))
    o.start(t)
    o.stop(t + length + 0.027)
  }
  ring(note, amp, delay = 0, sustain = 0.82, music = false) {
    let f = hz(note)
    this.tone(f, f * 0.998, sustain, amp, 'sine', delay, music)
    this.tone(f * 2.005, f * 2.002, sustain * 0.47, amp * 0.22, 'sine', delay, music)
    this.tone(f * 3.013, f * 3.011, sustain * 0.113, amp * 0.09, 'sine', delay, music)
  }
  mallet(note, level, delay) {
    const f = hz(note)
    this.tone(f * 1.003, f, 0.686, level, 'sine', delay, true, 0.004)
    this.tone(f * 3.968, f * 3.948, 0.164, level * 0.193, 'sine', delay, true, 0.002)
    this.tone(f * 1.996, f * 1.984, 0.347, level * 0.115, 'sine', delay, true, 0.004)
  }
  tick() {
    if (!this.ctx || this.failed || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    const song = themes[this.theme]
    if (this.next < now - 0.1) this.next = now + 0.022
    while (this.next < now + 0.149) {
      const barSize = song.beats || 8,
        length = song.line.length
      let j = this.beat % length,
        bar = Math.floor(j / barSize),
        i = j % barSize
      const delay = Math.max(0.0, this.next - now),
        note = song.line[j],
        bass = song.bass[bar]
      const k = song.chords[bar][[0, 1, 2, 1, 0, 2, 1, 2][i]]
      const repeat = Math.floor(this.beat / length) % 2
      if (i === 0 || i === barSize / 2) {
        let f = hz(bass + (i === 4 ? 7 : 0))
        this.tone(f, f, 1.988, i === 0 ? 0.37 : 0.16, 'sine', delay, true, 0.057)
      }
      if (this.theme === 4) {
        if (i === 0 || i === 3) {
          const chord = song.chords[bar]
          for (let n = 0; n < 3; n++) {
            const f = hz(chord[n])
            this.tone(f, f * 0.999, 1.976, 0.123, 'sine', delay + n * 0.066, true, 0.211)
          }
        }
        if (i === 2 || i === 5) this.ring(k + 12, 0.083, delay, 1.814, true)
      } else if (this.theme === 3) {
        if (i === 0 || i === 3 || i === 6) this.mallet(k + 12, 0.127, delay + 0.016)
        if (i === 2 || i === 7) this.mallet(k, 0.14, delay)
      } else if ((i % 2 === 1 || i === 0) && this.data.music) this.ring(k, 0.137, delay, 1.42, true)
      if (note && this.data.music) {
        const n = note + (repeat && bar % 2 === 0 && note > 66 ? -12 : 0)
        if (this.theme === 3) this.mallet(n, 0.336, delay)
        else if (this.theme === 4) {
          this.ring(n, 0.25, delay, 2.716, true)
          if (i === 0 && repeat) this.ring(n + 12, 0.068, delay + 0.324, 2.261, true)
        } else this.ring(n, 0.279, delay, 1.75, true)
        if (i === 0 && this.theme === 2) this.ring(n + 12, 0.061, delay + 0.25, 2.116, true)
      }
      this.beat++
      this.next += 30 / song.bpm
    }
  }
  glide(speed = 0) {
    if (!this.ctx || this.failed || this.speed === speed) return
    this.speed = speed
    this.filter.frequency.setTargetAtTime(466 + speed * 89, this.ctx.currentTime, 0.041)
    this.hiss.gain.setTargetAtTime(Math.min(0.109, speed * 0.0106), this.ctx.currentTime, 0.058)
  }
  peep(i) {
    const c = this.ctx
    const source = c.createBufferSource()
    this.voices[i] ??= chickVoice(c, i)
    source.buffer = this.voices[i]
    const gain = c.createGain()
    const now = c.currentTime
    // Leave room for each onset even if two pickups arrive on the same frame.
    const start = Math.min(now + 0.12, Math.max(now, this.lastPeep + 0.065))
    gain.gain.value = start - this.lastPeep < 0.175 ? 0.2 : 0.277
    this.lastPeep = start
    source.connect(gain)
    gain.connect(this.voice)
    source.start(start)
  }
  play(type, count = 0, pan = 0) {
    if (!this.ctx || !this.data.sound || this.failed) return
    this.voice = this.pan[Math.round(2 + 2 * Math.max(-1, Math.min(1, pan)))]
    const shift = transpose[this.theme] ?? 0
    if (type === 'click') this.tone(536, 810, 0.116, 0.29)
    if (type === 'go') {
      this.tone(423, 750, 0.142, 0.26)
      this.ring(81, 0.18, 0.086)
    }
    if (type === 'charged') {
      this.tone(716, 944, 0.092, 0.122)
      this.tone(1392, 1392, 0.159, 0.074, 'sine', 0.037)
    }
    if (type === 'shoot') {
      this.tone(392 + 128 * count, 142, 0.2 + 0.086 * count, 0.211, 'triangle')
      this.tone(177, 91, 0.097, 0.071 + 0.122 * count)
    }
    if (type === 'answer') {
      const f = count === 1 ? 558 : 906
      this.tone(f, f * 1.415, 0.153, 0.144)
      this.tone(f * 1.315, f * 0.91, 0.187, 0.136, 'sine', 0.109)
    }
    if (type === 'kid' || type === 'chirp') {
      const i = Math.max(0, Math.min(5, count - 1))
      const note = [74, 76, 78, 81, 83, 86][i] + shift
      if (type === 'kid') {
        this.peep(i)
        this.ring(note, 0.064, 0.067, 0.5)
      } else {
        const f = 719 + i * 44
        this.tone(f, f * 1.645, 0.146, 0.192)
        this.tone(f * 1.41, f * 1.09, 0.143, 0.193, 'sine', 0.099)
        this.ring(note, 0.282, 0.05, 0.79)
      }
    }
    if (type === 'bounce') {
      this.tone(379, 159, 0.176, 0.584)
      this.tone(642, 341, 0.105, 0.163)
    }
    if (type === 'thaw') this.tone(1050, 1640, 0.145, 0.08, 'sine')
    if (type === 'jet') this.tone(322, 1100, 0.386, 0.186, 'sine')
    if (type === 'in' || type === 'out')
      this.tone(type === 'in' ? 770 : 220, type === 'in' ? 220 : 951, 0.384, 0.213)
    if (type === 'wake') {
      this.ring(77, 0.192, 0, 0.61)
      this.ring(84, 0.287, 0.124, 0.83)
    }
    if (type === 'fish') {
      this.ring(88, 0.319, 0, 0.72)
      this.ring(95, 0.25, 0.109, 0.81)
    }
    if (type === 'home' || type === 'prize') {
      const arr = type === 'home' ? [74, 78, 81, 86] : [74, 78, 81, 83, 86, 90]
      arr.forEach((n, i) => this.ring(n + shift, 0.304, i * 0.117, 1.333))
    }
    if (type === 'stars') {
      // Five bells in time with the five chapter lanterns.
      ;[70, 72, 74, 77, 82].forEach((note, i) => this.ring(note, 0.265, 0.18 + i * 0.165, 1.396))
      ;[58, 65, 74].forEach((n) => this.ring(n, 0.162, 1.081, 1.828))
    }
    if (type === 'splash')
      for (let i = 0; i < 6; i++) this.tone(150 + 17 * i, 311 + i * 72, 0.152, 0.259, 'sine', i * 0.055)
    if (type === 'retry') {
      this.ring(69, 0.286)
      this.ring(64, 0.242, 0.166)
    }
    if (type === 'tick') this.ring(83, 0.214, 0, 0.4)
  }
}
