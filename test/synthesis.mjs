import fs from 'node:fs/promises'

// Re-run the game's own synthesizer on a virtual clock in an isolated
// development tab. The export touches neither speakers nor microphone.
export async function renderSound(
  p,
  file,
  { duration, events = [], music = true, sound = true, rate = 44100 },
) {
  const result = await p.evaluate(
    async ({ duration, events, music, sound, rate, save }) => {
      const n = Math.ceil(duration * rate),
        ctx = new OfflineAudioContext(2, n, rate)
      const saved = window.AudioContext
      let now = 0
      const virtual = new Proxy(ctx, {
        get(target, k) {
          if (k === 'currentTime') return now
          if (k === 'state') return 'running'
          if (k === 'resume' || k === 'suspend') return async () => {}
          const value = Reflect.get(target, k, target)
          return typeof value === 'function' ? value.bind(target) : value
        },
      })
      const s = new a.sound.constructor({ music, sound })
      try {
        window.AudioContext = function () {
          return virtual
        }
        s.unlock()
      } finally {
        window.AudioContext = saved
      }
      if (s.failed) throw new Error('Audio initialisation failed')
      let at = 0
      events.sort((a, b) => a[0] - b[0])
      for (let t = 0; t < duration; t += 1 / 60) {
        while (at < events.length && events[at][0] <= t) {
          const [stamp, type, ...args] = events[at++]
          now = stamp
          if (type === 'track') s.setTheme(...args)
          else if (type === 'glide') s.glide(...args)
          else if (type === 'mute') {
            ;[s.data.music, s.data.sound] = args
            s.sync()
          } else s.play(type, ...args)
        }
        now = t
        s.tick()
      }
      const aBuffer = await ctx.startRendering()
      const samples = new Int16Array(2 * n)
      let sums = [0, 0],
        peak = 0
      const channel = [aBuffer.getChannelData(0), aBuffer.getChannelData(1)]
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 2; k++) {
          const v = channel[k][i]
          if (!isFinite(v)) throw new Error('Non-finite audio')
          samples[2 * i + k] = Math.max(-32767, Math.min(32767, Math.round(v * 32767)))
          sums[k] += v * v
          peak = Math.max(peak, Math.abs(v))
        }
      const db = sums.map((x) => +(10 * Math.log10(Math.max(x / n, 1e-12))).toFixed(2))
      const data = new Uint8Array(samples.buffer)
      const chunks = []
      if (save) {
        for (let i = 0; i < data.length; i += 32768)
          chunks.push(String.fromCharCode(...data.subarray(i, i + 32768)))
      }
      return { db, peak: +peak.toFixed(6), file: chunks.length ? btoa(chunks.join('')) : null }
    },
    { duration, events, music, sound, rate, save: !!file },
  )
  if (file && result.file) {
    const samples = Buffer.from(result.file, 'base64')
    const h = Buffer.alloc(44)
    h.write('RIFF')
    h.writeUInt32LE(36 + samples.length, 4)
    h.write('WAVEfmt ', 8)
    h.writeUInt32LE(16, 16)
    h.writeUInt16LE(1, 20)
    h.writeUInt16LE(2, 22)
    h.writeUInt32LE(rate, 24)
    h.writeUInt32LE(rate * 4, 28)
    h.writeUInt16LE(4, 32)
    h.writeUInt16LE(16, 34)
    h.write('data', 36)
    h.writeUInt32LE(samples.length, 40)
    await fs.writeFile(file, Buffer.concat([h, samples]))
  }
  return { db: result.db, peak: result.peak }
}
