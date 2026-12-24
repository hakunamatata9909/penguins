import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { eyelids } from '../src/eyes.js'
import { encode } from '../tools/pack.mjs'

test('the three foreground birds blink independently after the title is visible', () => {
  for (const [clock, idx] of [
    [0, -1],
    [0.82, 1],
    [1.16, 1],
    [1.6, 0],
    [2.53, 2],
    [3, -1],
  ]) {
    const closed = [0, 1, 2].filter((i) => eyelids(clock, i) < 0.13)
    assert.deepEqual(closed, idx < 0 ? [] : [idx])
  }
  for (const hz of [24, 30, 36, 60, 120]) {
    for (let bird = 0; bird < 13; bird++) {
      let down = 0,
        count = 0
      for (let tick = 0; tick < 25 * hz; tick++) {
        const open = eyelids(tick / hz, bird)
        assert.ok(open >= 0.1 && open <= 1)
        if (open < 0.25) down++
        else if (down) {
          assert.ok(down / hz < 0.22)
          count++
          down = 0
        }
      }
      assert.ok(count >= 5 && count <= 12)
    }
  }
})

for (const base of ['mother', 'chick']) {
  test(base + ' meshes have consistent joints, closed parts, smooth normals and bounded size', () => {
    let full
    for (const size of ['', '-lite']) {
      const data = JSON.parse(fs.readFileSync('assets/characters/' + base + size + '.json', 'utf8'))
      const { parts, palette } = data
      const neck = parts.find((p) => p.bone === 1).pivot
      const eyes = parts.filter((p) => p.bone === 2)
      assert.equal(eyes.length, 2)
      for (const p of parts.filter((p) => p.bone === 2 || p.bone === 3)) assert.deepEqual(p.pivot, neck)
      const triangles = parts.reduce((n, p) => n + p.f.reduce((k, f) => k + f.length - 2, 0), 0)
      // Close-up meshes include the curved breast and both continuous
      // flippers. Shadows and the low preset use the smaller set.
      if (!size) {
        full = triangles
        assert.ok(full <= 16000)
      } else assert.ok(triangles <= 4500 && triangles < full * 0.3)
      const continuous = parts.find((p) => p.flex)
      assert.equal(continuous.bone, 0)
      assert.equal(continuous.flex.length, continuous.v.length)
      assert.equal(continuous.shoulder.length, 3)
      assert.ok(continuous.flex.some((w) => w > 0.2 && w < 0.8))
      for (const direction of [-1, 1]) {
        assert.ok(continuous.v.some(([x], i) => Math.sign(x) === direction && continuous.flex[i] > 0.999))
      }
      assert.ok(parts.every((p) => ![4, 5].includes(p.bone)))
      for (const p of parts) {
        assert.equal(p.n.length, p.v.length)
        assert.equal(p.f.length, p.c.length)
        for (const normal of p.n) assert.ok(Math.abs(Math.hypot(...normal) - 1) < 0.001)
        for (const m of p.c) assert.ok(Number.isInteger(palette[m]))
        const edges = new Set()
        for (const face of p.f) {
          assert.ok(face.length >= 3)
          face.forEach((a, i) => {
            const b = face[(i + 1) % face.length]
            assert.ok(p.v[a] && a !== b)
            const id = a + ':' + b
            assert.ok(!edges.has(id))
            edges.add(id)
          })
        }
        for (let edge of edges) assert.ok(edges.has(edge.split(':').reverse().join(':')))
      }
      const packed = encode(data)
      assert.ok(packed.length < (size ? 52000 : 180000))
      assert.equal(packed[0], palette.length)
      assert.equal(packed[1 + palette.length * 3], parts.length)
    }
  })
}
