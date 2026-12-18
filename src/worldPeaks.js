import * as T from 'three'

// A glacial skyline built as one continuous relief surface. Each mountain
// chain has its own width and height. Sea gaps separate clusters rather than
// filling the horizon with isolated cones.
export function makePeaks(root, random) {
  const { sin, cos, PI, max, min } = Math
  const points = [],
    shades = [],
    triangles = []
  const tau = PI * 2
  const clusters = []
  for (let i = 0; i < 6; i++) {
    const center = (i * tau) / 6 + (random() - 0.5) * 0.49
    const spread = 0.21 + random() * 0.52
    const high = 96 + random() * 77
    const base = 268 + random() * 43
    for (let k = -3; k <= 3; k++) {
      const q = k / 3
      const offset = (q + 0.13 * random()) * spread
      clusters.push({
        x: center + offset,
        y: high * (0.74 + random() * 0.26) * (1 - 0.46 * q * q),
        width: spread * (0.36 + 0.79 * random()),
        depth: base + random() * 36,
      })
    }
  }
  const count = 312,
    rings = 13
  const a = random() * tau,
    b = random() * tau
  const color = new T.Color()
  const snow = new T.Color(0xe4f5ff)
  const dark = new T.Color(0x1b485c),
    pale = new T.Color(0x6f87a7)
  for (let i = 0; i < count; i++) {
    const t = (i * tau) / count
    let top = 0,
      depth = 0,
      weight = 0
    for (const chain of clusters) {
      const u = 1 - cos(t - chain.x)
      const k = u / (1 - cos(chain.width))
      const h = chain.y * (1 - Math.pow(k, 0.72))
      if (h > 0) {
        weight += h
        depth += h * chain.depth
        top = max(top, h)
      }
    }
    const spine = (weight > 0 ? depth / weight : 301) + 11 * sin(t * 6 + a) + 7 * cos(t * 9 + b)
    const detail =
      sin(18 * t + a) * 0.063 + sin(35 * t + b) * 0.052 + cos(62 * t + a) * 0.035 + random() * 0.04
    const channel =
      T.MathUtils.smoothstep(1 - cos(t - 4.87), 0.002, 0.046) *
      T.MathUtils.smoothstep(1 - cos(t - 1.26), 0.007, 0.058) *
      T.MathUtils.smoothstep(1 - cos(t - 0.22), 0.004, 0.036)
    const peak = top * (0.81 + 0.16 * sin(8 * t + a) + detail) * channel
    const valley = 0.22 * cos(23 * t + b) + 0.18 * sin(46 * t + a)
    for (let j = 0; j < rings; j++) {
      const u = j / (rings - 1),
        v = u * 2 - 1
      const slope = 1 - Math.abs(v)
      const distance = Math.max(210, spine + 38 + v * 91 + 4 * (random() - 0.5) + 9 * sin(t * 14 + v * 2 + a))
      const elevation = max(0, slope + 0.36 * sin(v * PI * 2) * valley + 0.103 * random() - 0.049)
      const foothill =
        (0.52 + 0.18 * sin(t * 13 + b) + 0.12 * cos(t * 23 + a)) *
        T.MathUtils.smoothstep(v, -1, -0.63) *
        (1 - T.MathUtils.smoothstep(v, -0.61, 0.02))
      const y = peak * max(elevation ** 1.56, foothill) - 4
      const theta = t + 0.012 * sin(12 * t + v * 3) + 0.009 * (random() - 0.5)
      points.push(distance * cos(theta), y, distance * sin(theta))
      const edge = 76 + sin(15 * t + a) * 14 + random() * 22
      color.copy(dark).lerp(pale, min(1, max(0, y / 119)))
      color.lerp(snow, T.MathUtils.smoothstep(y, edge - 5, edge + 6))
      color.multiplyScalar(0.74 + random() * 0.39)
      shades.push(color.r, color.g, color.b)
      if (j > 0) {
        const p = i * rings + j,
          q = ((i + 1) % count) * rings + j
        triangles.push(p - 1, p, q, q, q - 1, p - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  root.add(
    new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }))
  )
}

// Gather vegetation in pockets under vertical ledges. Dangling lianas are
// anchored against the actual terrain, leaving the broad slabs readable.
export function growLedges(root, land, random) {
  const rock = new T.OctahedronGeometry(1, 0)
  const stem = new T.CylinderGeometry(0.57, 0.42, 1, 3, 1, true)
  const material = new T.MeshLambertMaterial({ flatShading: true })
  const leaves = new T.InstancedMesh(rock, material, 1660)
  const vines = new T.InstancedMesh(stem, material, 1160)
  const color = new T.Color(),
    m = new T.Matrix4()
  let a = 0,
    b = 0
  const { height, biome, fall: f } = land
  function bunch(x, y, z, w, h, lemon) {
    if (a >= 1660) return
    m.makeScale(w, h, w * 0.89).setPosition(x, y, z)
    leaves.setMatrixAt(a, m)
    leaves.setColorAt(a++, color.set(lemon ? 0x77ba35 : random() < 0.4 ? 0x338a38 : 0x1c6f49))
  }
  function grow(x, z) {
    const y = height(x, z)
    if (
      y < 8 ||
      (f && Math.hypot(x - f.x, z - f.z) < f.width * 0.8) ||
      Math.hypot(x - land.spawn.x, z - land.spawn.z) < 14
    )
      return
    const type = biome(x, z)
    if (type === 'basalt' || type === 'lava' || type === 'desert') return
    const dx = height(x - 1, z) - height(x + 1, z)
    const dz = height(x, z - 1) - height(x, z + 1)
    const slope = Math.hypot(dx, dz)
    if (slope < 3.4) return
    const ux = dx / slope,
      uz = dz / slope
    const w = 0.94 + random() * 1.67
    bunch(x, y, z, w, w * 0.52, false)
    bunch(x + 0.5 * ux, y + 0.5, z + 0.5 * uz, w * 0.74, w * 0.47, true)
    for (let i = 0; i < 3; i++) {
      const t = (random() - 0.5) * w * 1.32
      const lx = x + ux * w * 0.65 + uz * t,
        lz = z + uz * w * 0.65 - ux * t
      const len = Math.min(y - height(lx, lz) + 0.27, 1 + random() * 6)
      if (len < 0.6 || b >= 1160) continue
      const span = 0.09 + random() * 0.22
      m.makeScale(span, len, span).setPosition(lx, y - len * 0.5, lz)
      vines.setMatrixAt(b, m)
      vines.setColorAt(b++, color.set(i % 2 ? 0x61a13a : 0x24733a))
      if (i === 0) bunch(lx, y - len * 0.47, lz, 0.39, 0.83, false)
    }
  }
  for (let i = 0; f && i < 68; i++) {
    const x = f.x + (random() > 0.5 ? 1 : -1) * (f.width * 0.54 + random() * 17)
    grow(x, f.z - 1 + random() * 8)
  }
  for (let i = 0; i < 3500 && a < 920; i++) grow(random() * 212 - 106, random() * 177 - 79)
  leaves.count = a
  vines.count = b
  leaves.receiveShadow = true
  root.add(leaves, vines)
}
