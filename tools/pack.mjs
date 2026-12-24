import fs from 'node:fs/promises'

// Blender uses vertex normals with per-face material slots. Split vertices only
// at those boundaries. All other triangles can share the transformed vertices.
export function encode({ palette, parts }) {
  let bytes = []
  function byte(n) {
    if (!Number.isInteger(n) || n < 0 || n > 255) throw Error('Invalid byte: ' + n)
    bytes.push(n)
  }
  function u16(n) {
    byte(n & 255)
    byte(n >>> 8)
  }
  function pos(v) {
    for (const x of v) u16(Math.round(x * 32000) + 32768)
  }
  byte(palette.length)
  for (const rgb of palette) {
    byte(rgb >>> 16)
    byte((rgb >> 8) & 255)
    byte(rgb & 255)
  }
  byte(parts.length)
  for (const { pivot, bone, v, n, f, c, flex, shoulder } of parts) {
    byte(bone + (flex ? 128 : 0))
    pos(shoulder || pivot)
    const slots = new Map(),
      indices = []
    f.forEach((face, i) => {
      const ids = face.map((j) => {
        const key = j * 256 + c[i]
        if (!slots.has(key)) slots.set(key, slots.size)
        return slots.get(key)
      })
      for (let k = 2; k < ids.length; k++) indices.push(ids[0], ids[k - 1], ids[k])
    })
    u16(slots.size)
    u16(indices.length)
    for (const key of slots.keys()) {
      const j = key >> 8
      pos(v[j])
      for (const d of n[j]) byte(128 + Math.round(d * 127))
      byte(key & 255)
      if (flex) byte(Math.round(255 * flex[j]))
    }
    indices.forEach(u16)
  }
  return Uint8Array.from(bytes)
}

export const meshPlugin = {
  name: 'blender-mesh',
  setup(build) {
    build.onLoad({ filter: /[\\/]characters[\\/](mother|chick)(-lite)?\.json$/ }, async ({ path }) => ({
      contents: encode(JSON.parse(await fs.readFile(path, 'utf8'))),
      loader: 'binary',
    }))
  },
}
