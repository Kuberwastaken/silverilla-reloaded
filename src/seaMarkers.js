import * as T from 'three'
import { Sculpt } from './models-mesh.js'

const { sin, cos, PI } = Math
const beaconPaint = () => new T.MeshBasicMaterial({ vertexColors: true })

// A single instanced row of striped channel buoys runs along both sides.
// The pale band and lantern remain visible even on moonless stretches.
function channel(root) {
  const b = new Sculpt()
  for (const [y, h, r, s, color] of [
    [-0.14, 0.32, 0.48, 0.49, 0x18213a],
    [0.18, 0.31, 0.46, 0.33, 0xf3581a],
    [0.49, 0.17, 0.33, 0.26, 0xfff2b1],
    [0.66, 0.22, 0.26, 0.19, 0xf36025],
    [0.88, 0.06, 0.19, 0.19, 0x342a42],
    [0.94, 0.18, 0.117, 0.117, 0xffdf42],
  ])
    b.shape(
      color,
      [
        [y, r, r],
        [y + h, s, s],
      ],
      7
    )
  const row = new T.InstancedMesh(b.geometry(), beaconPaint(), 68)
  row.name = 'Channel buoys'
  row.frustumCulled = false
  root.add(row)
  const anchors = [],
    matrix = new T.Matrix4()
  function set(route) {
    anchors.length = 0
    for (let s = 4; s < route.length; s += 8)
      for (const side of [-1, 1]) {
        const halfWidth = 4 + 8 * T.MathUtils.smoothstep(s, route.coast - 4, route.coast + 18)
        anchors.push(route.sample(s, side * halfWidth))
      }
    row.count = anchors.length
  }
  function bob(t) {
    for (let i = 0; i < anchors.length; i++) {
      const p = anchors[i],
        k = t * 2.1 + i * 0.54
      matrix.makeRotationZ(0.085 * sin(k)).setPosition(p.x, 0.057 + 0.092 * cos(k), p.z)
      row.setMatrixAt(i, matrix)
    }
    row.instanceMatrix.needsUpdate = true
  }
  return { set, bob }
}

function gate() {
  const b = new Sculpt()
  for (const s of [-1, 1]) {
    const x = s * 4.5
    b.oval(0x1c2133, x, 0.12, 0, 0.81, 0.43, 0.81)
      .oval(0x14ac72, x, 0.42, 0, 0.61, 0.67, 0.61)
      .box(0x372335, x, 2.23, 0, 0.162, 4.47, 0.162)
      .box(0xffc559, x, 4.34, 0, 0.3, 0.18, 0.3)
      .box(0xf3ffcf, x, 4.63, 0, 0.24, 0.43, 0.24)
    // Folded flag with a light green border, dark green field and cross.
    b.box(0x163443, x + 0.93 * s, 3.26, 0, 1.96, 1.66, 0.12)
      .box(0x2bffb5, x + 0.93 * s, 3.26, 0, 1.87, 1.57, 0.14)
      .box(0x009369, x + 0.93 * s, 3.26, 0, 1.7, 1.4, 0.17)
      .box(0xfffee0, x + 0.93 * s, 3.26, 0, 0.34, 1.09, 0.193)
      .box(0xfffee0, x + 0.93 * s, 3.26, 0, 1.09, 0.34, 0.204)
    for (let i = 0; i < 2; i++) b.box(0x75ffae, x, 1.14 + 0.36 * i, 0, 0.217, 0.158, 0.217)
  }
  const root = new T.Group()
  root.add(new T.Mesh(b.geometry(), beaconPaint()))
  const waterline = new T.Mesh(
    new T.BoxGeometry(8.8, 0.055, 0.46),
    new T.MeshBasicMaterial({ color: 0x50ffc6 })
  )
  waterline.position.y = 0.134
  root.add(waterline)
  return root
}

// Only the next gate has a luminous opening. The empty central area keeps
// incoming rock and shark telegraphs legible through the frame.
function guide(root) {
  const light = new T.Mesh(
    new T.PlaneGeometry(9, 6.3),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 } },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec2 p;
      void main(){
        p=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      uniform float clock;
      void main(){
        float x=abs(2.*p.x-1.);
        float y=p.y;
        float wave=sin(y*16.-clock*4.);
        float beam=pow(x,6.)*(1.-y)*(.53+.21*wave);
        float foam=pow(1.-y,14.)*.48;
        gl_FragColor=vec4(.12,1.,.61,beam+foam);
      }`,
    })
  )
  const emblem = new Sculpt()
  for (const s of [-1, 1]) {
    emblem
      .box(0x0a523a, s * 0.53, 0, 0, 1.43, 0.46, 0.18, 0, 0, 0, s * 0.55)
      .box(0x72ffb8, s * 0.53, 0.04, 0, 1.36, 0.28, 0.21, 0, 0, 0, s * 0.55)
  }
  const chevron = new T.Mesh(emblem.geometry(), beaconPaint())
  root.add(chevron, light)
  return (next, t) => {
    light.visible = chevron.visible = !!next
    if (!next) return
    light.material.uniforms.clock.value = t
    light.position.set(next.x, 3.18, next.z)
    light.rotation.y = chevron.rotation.y = next.a
    chevron.position.set(next.x, 5.62 + 0.29 * sin(t * 3.7), next.z)
  }
}

export function racingLine(course) {
  const row = channel(course)
  const template = gate()
  const flags = Array.from({ length: 6 }, () => {
    const g = template.clone()
    course.add(g)
    return g
  })
  const highlight = guide(course)
  function setup(route) {
    row.set(route)
    route.gates.forEach((g, i) => {
      const post = flags[i]
      post.position.set(g.x, 0, g.z)
      post.rotation.y = g.a
      post.visible = true
      post.scale.setScalar(1)
    })
  }
  function update(v, t) {
    row.bob(t)
    const next = v.course.gates.find((g) => !g.state)
    highlight(next, t)
    for (let i = 0; i < flags.length; i++) {
      const g = v.course.gates[i],
        flag = flags[i]
      const departure = T.MathUtils.smoothstep(v.progress - g.s, 0, 6)
      flag.visible = departure < 1
      if (!flag.visible) continue
      flag.position.y = 0.06 + 0.073 * sin(3 * t + i) - departure * 4.86
      flag.rotation.z = 0.034 * sin(t * 1.64 + i)
      flag.scale.y = g === next ? 1 + 0.04 * sin(4 * t) : 1
    }
  }
  return { setup, update }
}
