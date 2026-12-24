import { lens } from '../src/camera.js'
import { hintDelta } from '../src/input.js'
import * as T from 'three'
export function camera(viewport) {
  const { width, height } = viewport,
    aspect = width / height
  const { yaw, half, tilt, dist, base, centerY } = lens(aspect, height)
  const c = new T.PerspectiveCamera((2 * Math.atan(half / dist) * 180) / Math.PI, aspect, 0.1, 125)
  const depth = base + Math.cos(tilt) * dist
  c.position.set(Math.sin(yaw) * depth, centerY + Math.sin(tilt) * dist, Math.cos(yaw) * depth)
  c.lookAt(Math.sin(yaw) * base, centerY, Math.cos(yaw) * base)
  c.updateMatrixWorld(true)
  const sample = (x, z, alt = 0) => {
    const v = new T.Vector3(x, alt, z).project(c)
    return { x: (v.x + 1) * width * 0.5, y: (1 - v.y) * height * 0.5 }
  }
  const ground = (x, y, alt = 0) => {
    const o = c.position
    const v = new T.Vector3((x * 2) / width - 1, 1 - (y * 2) / height, 0.5).unproject(c).sub(o)
    const k = (alt - o.y) / v.y
    return { x: o.x + v.x * k, z: o.z + v.z * k }
  }
  return { width, height, sample, ground }
}
export function vector(viewport, s, aim) {
  return hintDelta(camera(viewport), s, aim)
}
