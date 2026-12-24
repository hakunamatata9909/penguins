import { setup } from './session.mjs'
import { renderSound } from './synthesis.mjs'
import assert from 'node:assert/strict'
const label = process.env.LABEL || 'sound'
const { p, goto, finish } = await setup()
try {
  await goto()
  assert.ok(await p.evaluate(() => !!window.a), 'Development build required')
  for (let i = 0; i < 5; i++) {
    const v = await renderSound(p, null, { duration: 51, events: [[0, 'track', i]] })
    console.log('Score', i, v)
    assert.ok(v.peak > 0.01 && v.peak < 0.85 && v.db[0] > -55)
  }
  const calls = [
    [0, 'shoot'],
    [0.2, 'kid', 1, -1],
    [0.3, 'kid', 2, -0.5],
    [0.415, 'kid', 3, 0],
    [0.5, 'fish'],
    [0.56, 'kid', 4, 0.5],
    [0.635, 'kid', 5, 1],
    [0.74, 'kid', 6, 1],
    [0.79, 'home'],
    [1.65, 'stars'],
  ]
  let v = await renderSound(p, null, { duration: 4, events: calls })
  console.log('Dense pickup cluster', v)
  assert.ok(v.peak < 0.93 && v.peak > 0.04)
  v = await renderSound(p, null, { duration: 4, events: calls, music: false, sound: false })
  assert.equal(v.peak, 0)
  for (const side of [-1, 1]) {
    const { db } = await renderSound(p, null, { duration: 1, events: [[0, 'kid', 2, side]], music: false })
    console.log('Call pan', side, db)
    assert.ok(side * (db[1] - db[0]) > 3)
  }
  // Isolated and overlapping arrivals, independent of the background music.
  const solo = Array.from({ length: 6 }, (_, i) => [0.1 + 0.465 * i, 'kid', i + 1, ((i % 3) - 1) * 0.55])
  for (const rate of [44100, 48000]) {
    for (const event of solo) {
      const call = await renderSound(p, null, {
        duration: 0.56,
        music: false,
        rate,
        events: [[0, ...event.slice(1)]],
      })
      assert.ok(call.peak > 0.04 && call.peak < 0.25 && Math.min(...call.db) > -49, JSON.stringify(call))
    }
    const burst = await renderSound(p, null, {
      duration: 1,
      music: false,
      rate,
      events: solo.map((e, i) => [i * 0.035, 'kid', i + 1]),
    })
    assert.ok(burst.peak < 0.6 && burst.peak > 0.04)
    console.log('Six individual voices and rapid arrivals', rate, burst)
  }
  const silent = await renderSound(p, null, {
    duration: 1,
    music: false,
    events: [
      [0, 'mute', false, false],
      [0.15, 'kid', 2],
      [0.45, 'kid', 5],
    ],
  })
  assert.equal(silent.peak, 0)
  const restored = await renderSound(p, null, {
    duration: 1,
    music: false,
    sound: false,
    events: [
      [0.1, 'mute', false, true],
      [0.3, 'kid', 1],
    ],
  })
  assert.ok(restored.peak > 0.035)
  const voices = await renderSound(p, '../qa/' + label + '-chicks.wav', {
    duration: 3.1,
    music: false,
    events: solo,
  })
  console.log('Effects mute, restore and six-call preview passed', voices)
  const example = [
    [0, 'track', 3],
    [0.11, 'go'],
    [1.347, 'shoot'],
    [1.39, 'glide', 14],
    [1.645, 'kid', 1, -0.7],
    [1.925, 'kid', 2, -0.45],
    [2.32, 'glide', 4],
    [2.409, 'fish'],
    [2.576, 'kid', 3, 0.51],
    [2.72, 'glide', 0],
    [2.93, 'home'],
    [4.72, 'track', 4],
    [6.9, 'wake'],
    [7.639, 'chirp', 2, 0.64],
    [8, 'answer', 1],
    [9.36, 'track', 2],
    [9.4, 'stars'],
  ]
  const mix = await renderSound(p, '../qa/' + label + '.wav', { duration: 12, events: example })
  console.log('Sound check complete, mixed example', mix)
} finally {
  await finish()
}
