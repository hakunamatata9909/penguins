import * as T from 'three'
import { frozen, ICE_RADIUS } from './physics.js'
import { ease } from './math.js'

// The outline meets the floor at the actual collision radius. Only the
// translucent shell grows when it breaks, so the chick stays easy to read.
const glass = {
  transparent: true,
  depthWrite: false,
  vertexShader: `
    varying vec3 n,v;
    void main(){
      vec4 p = modelViewMatrix * vec4(position,1.);
      v = -p.xyz;
      n = normalMatrix * normal;
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `
    uniform float alpha;
    uniform vec3 tint;
    varying vec3 n,v;
    void main(){
      vec3 N=normalize(n), V=normalize(v);
      vec3 face=normalize(cross(dFdx(v),dFdy(v)));
      float rim=pow(1.-abs(dot(N,V)),1.12);
      float glint=pow(max(0.,dot(face,normalize(vec3(-.46,.74,.62)))),10.);
      vec3 ice=mix(tint,vec3(.85,.98,1.),clamp(.38+face.y*.2+rim*.5+glint,0.,1.));
      gl_FragColor=vec4(ice, alpha*min(.98,.14+.78*rim+.48*glint));
    }`,
}
const tints = { fish: [0.16, 0.68, 1], jets: [0.09, 1, 0.79], gates: [0.65, 0.38, 1] }

export class Frost {
  constructor(world) {
    this.root = new T.Group()
    world.overlay.add(this.root)
    const crystal = new T.IcosahedronGeometry(ICE_RADIUS * 1.09, 1)
    const edges = new T.EdgesGeometry(crystal, 14)
    const base = new T.TorusGeometry(ICE_RADIUS, 0.048, 6, 12)
    this.pieces = Array.from({ length: 3 }, () => {
      const piece = new T.Group()
      const shell = new T.Mesh(
        crystal,
        new T.ShaderMaterial({
          ...glass,
          uniforms: { alpha: { value: 1 }, tint: { value: new T.Vector3() } },
        }),
      )
      const lines = new T.LineSegments(
        edges,
        new T.LineBasicMaterial({ color: 0xe3fcff, transparent: true, depthWrite: false }),
      )
      const rim = new T.Mesh(base, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))
      shell.position.y = 0.48
      shell.scale.y = 1.15
      rim.rotation.x = -Math.PI / 2
      rim.position.y = 0.073
      shell.renderOrder = 4
      lines.renderOrder = 5
      shell.add(lines)
      piece.add(shell, rim)
      this.root.add(piece)
      return { piece, shell, lines, rim }
    })
    this.hide()
  }
  hide() {
    this.root.visible = false
  }
  update(a) {
    const rules = a.L.ice
    this.root.visible = !!rules.length
    if (!rules.length) return
    this.pieces.forEach(({ piece, shell, lines, rim }, i) => {
      const rule = rules[i]
      piece.visible = false
      if (!rule || !frozen(rule, a.state)) return
      const event = a.shot?.events.find((e) => e.type === 'thaw' && e.i === rule.i)
      const burst = event ? ease(0, 0.16, a.shotTime - event.t) : 0
      if (burst >= 1) return
      const k = a.L.kids[rule.i]
      const ready = a.preview && !frozen(rule, a.preview.after)
      piece.visible = true
      piece.position.set(k.x, 0, k.z)
      piece.scale.setScalar(1 + (a.data.motion ? 0.22 : 0) * burst)
      const u = shell.material.uniforms
      u.alpha.value = (1 - burst) * (ready ? 0.48 : 1)
      u.tint.value.fromArray(tints[rule.need])
      lines.material.opacity = 0.31 * u.alpha.value
      rim.material.color.set(
        ready ? 0xeaffed : { fish: 0x23baff, jets: 0x04dbbb, gates: 0xb495ff }[rule.need],
      )
      rim.material.opacity = 1 - burst
    })
  }
}
