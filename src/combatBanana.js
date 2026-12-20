import * as T from 'three'

// A faceted crescent swept along a curved spine. The dark ends, seams
// and sunlit stripe preserve its profile against both water and sky.
export function giantBanana() {
  const positions = [],
    colors = []
  const palette = [0xffdf14, 0xffed3d, 0xfffc82, 0xffdf13, 0xffbe0c, 0xfa9214, 0xe97b0e, 0xffbe0c]
  // x, y, section radius, peel colour override
  const spine = [
    [-5.6, 3, 0.14, 0x351926],
    [-5.55, 2.76, 0.32, 0x63332c],
    [-5.17, 2.34, 0.43],
    [-4.48, 1.06, 0.77],
    [-3.45, -0.15, 1.02],
    [-2.16, -1.08, 1.22],
    [-0.55, -1.5, 1.27],
    [1.12, -1.47, 1.24],
    [2.72, -0.95, 1.17],
    [3.86, -0.15, 1.01],
    [4.62, 0.88, 0.76],
    [4.93, 1.68, 0.53, 0xd2bd19],
    [5.03, 2.17, 0.33, 0x98b131],
    [5.11, 2.85, 0.35, 0x72973b],
    [5.21, 3.11, 0.44, 0x543426],
    [5.32, 3.31, 0.39, 0x291620],
  ]
  const rings = spine.map(([x, y, r], i) => {
    const prev = spine[Math.max(0, i - 1)],
      next = spine[Math.min(i + 1, spine.length - 1)]
    const theta = Math.atan2(next[1] - prev[1], next[0] - prev[0])
    return palette.map((_, j) => {
      const a = (j * Math.PI) / 4
      return [x - r * Math.sin(theta) * Math.sin(a), y + r * Math.cos(theta) * Math.sin(a), r * Math.cos(a)]
    })
  })
  function triangle(a, b, c, hex) {
    positions.push(...a, ...b, ...c)
    const paint = new T.Color(hex)
    for (let i = 0; i < 3; i++) colors.push(paint.r, paint.g, paint.b)
  }
  for (let j = 0; j < 8; j++) {
    const k = (j + 1) % 8
    for (let i = 0; i < rings.length - 1; i++) {
      const p = rings[i],
        q = rings[i + 1],
        tint = spine[i][3] ?? palette[j]
      triangle(p[j], p[k], q[j], tint)
      triangle(p[k], q[k], q[j], tint)
    }
    for (const i of [0, rings.length - 1])
      triangle(rings[i][j], rings[i][k], [spine[i][0], spine[i][1], 0], 0x371725)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })
  )
  mesh.name = 'Giant banana'
  mesh.visible = false
  return mesh
}
