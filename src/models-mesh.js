// Each articulated part is a single flat-shaded, vertex-painted buffer.
// Coordinates are metres, +Y is up, characters face +Z.
import * as T from 'three'

export const { sin, cos, PI, min, max } = Math
export const mix = (a, b, t) => a + (b - a) * t
export function ease(t, a, b) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export function tint(color, k) {
  return new T.Color(color).multiplyScalar(k)
}

const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })
export function mesh(parent, geometry) {
  const m = new T.Mesh(geometry, paint)
  m.castShadow = true
  m.receiveShadow = true
  parent?.add(m)
  return m
}

// Paint boxes or clipped-corner solids, with optional tapered caps.
// Tint lower and inward-facing planes slightly darker for readability at distance.
export class Blocks {
  positions = []
  colors = []
  indices = []
  box(c, x, y, z, w, h, d, cut = 0, rx = 0, ry = 0, rz = 0) {
    const col = new T.Color(c)
    const e = new T.Euler(rx, ry, rz)
    const center = new T.Vector3(x, y, z)
    const a = w / 2,
      b = h / 2,
      l = d / 2
    const p = Math.min(a, l) * cut
    const rim = cut
      ? [
          [-a + p, l],
          [a - p, l],
          [a, l - p],
          [a, -l + p],
          [a - p, -l],
          [-a + p, -l],
          [-a, -l + p],
          [-a, l - p],
        ]
      : [
          [-a, l],
          [a, l],
          [a, -l],
          [-a, -l],
        ]
    const ring = (height, k) =>
      rim.map(([u, v]) => new T.Vector3(u * k, height, v * k).applyEuler(e).add(center))
    const face = (verts, light) => {
      const i = this.positions.length / 3
      for (const v of verts) {
        this.positions.push(v.x, v.y, v.z)
        this.colors.push(col.r * light, col.g * light, col.b * light)
      }
      for (let j = 1; j < verts.length - 1; j++) this.indices.push(i, i + j, i + j + 1)
    }
    const join = (lower, upper, brightness) => {
      for (let i = 0; i < rim.length; i++) {
        const j = (i + 1) % rim.length
        face([lower[i], lower[j], upper[j], upper[i]], brightness)
      }
    }
    const edge = Math.min(p * 0.52, b * 0.48)
    const bottom = ring(-b, 1 - cut * 0.32),
      top = ring(b, 1 - cut * 0.3)
    face([...bottom].reverse(), 0.68)
    face(top, 1.14)
    const lo = ring(-b + edge, 1),
      hi = ring(b - edge, 1)
    if (cut) {
      join(bottom, lo, 0.82)
      join(hi, top, 1.06)
    }
    join(lo, hi, 1)
    return this
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
  build(parent) {
    return mesh(parent, this.geometry())
  }
}

// Rings are [height, X-radius, Z-radius, Z-offset, X-offset]. Spiralling the
// alternate rings breaks up highlights on broad muscle and leather surfaces.
export class Sculpt extends Blocks {
  state = 947113
  rand() {
    this.state = (Math.imul(1664525, this.state) + 1013904223) >>> 0
    return this.state / 4294967296
  }
  face(c, a, b, d, shade = 1) {
    const n = this.positions.length / 3
    this.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z)
    for (let i = 0; i < 3; i++) this.colors.push(c.r * shade, c.g * shade, c.b * shade)
    this.indices.push(n, n + 1, n + 2)
  }
  shape(c, rings, n = 9, transform = null, stagger = 0) {
    const color = new T.Color(c)
    let prev
    for (let k = 0; k < rings.length; k++) {
      const [y, w, d, z = 0, x = 0] = rings[k]
      const ring = []
      for (let i = 0; i < n; i++) {
        const t = (2 * PI * (i + stagger * (k % 2))) / n
        const p = new T.Vector3(x + sin(t) * w, y, z + cos(t) * d)
        if (transform) transform(p)
        ring.push(p)
      }
      if (k)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          const ao = 0.87 + (0.15 * k) / (rings.length - 1)
          this.face(color, prev[i], prev[j], ring[i], ao + 0.07 * this.rand())
          this.face(color, ring[i], prev[j], ring[j], ao + 0.07 * this.rand())
        }
      if (!k || k === rings.length - 1)
        for (let i = 1; i < n - 1; i++) {
          if (k) this.face(color, ring[0], ring[i], ring[i + 1], 1.06)
          else this.face(color, ring[0], ring[i + 1], ring[i], 0.72)
        }
      prev = ring
    }
    return this
  }
  oval(c, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0, n = 8) {
    const e = new T.Euler(rx, ry, rz),
      center = new T.Vector3(x, y, z)
    const rings = [
      [-h, w * 0.21, d * 0.21],
      [-h * 0.6, w * 0.815, d * 0.815],
      [0, w, d],
      [h * 0.65, w * 0.78, d * 0.78],
      [h, w * 0.23, d * 0.23],
    ]
    return this.shape(c, rings, n, (p) => p.applyEuler(e).add(center), 0.31)
  }
  shard(c, a, b, r, d = r * 0.71, n = 4, tip = 0.04) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b).sub(u)
    const length = v.length(),
      q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
    return this.shape(
      c,
      [
        [0, r, d],
        [length, r * tip, d * tip],
      ],
      n,
      (p) => p.applyQuaternion(q).add(u)
    )
  }
  // Fur roots are inside the skin, so each clump needs only three facets.
  tuft(c, base, tip, r) {
    const p = new T.Vector3(...base),
      v = new T.Vector3(...tip)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().sub(p).normalize())
    const a = new T.Vector3(0, 0, r * 0.8).applyQuaternion(q).add(p)
    const b = new T.Vector3(0.866 * r, 0, -r * 0.4).applyQuaternion(q).add(p)
    const d = new T.Vector3(-0.866 * r, 0, -r * 0.4).applyQuaternion(q).add(p)
    this.face(c, a, b, v, 0.93)
    this.face(c, b, d, v, 1.05)
    this.face(c, d, a, v, 0.97)
  }
  // Clumps lie along the surface tangent, with a few longer flyaways.
  pelt(c, x, y, z, w, h, d, count, len = 0.34) {
    for (let i = 0; i < count; i++) {
      const t = this.rand() * 2 * PI,
        v = this.rand() * 1.87 - 0.88
      const r = Math.sqrt(1 - v * v),
        px = sin(t) * r,
        pz = cos(t) * r
      const l = len * (0.62 + 0.91 * this.rand())
      const base = [x + w * px * 0.911, y + h * v * 0.927, z + d * pz * 0.919]
      const tip = [
        base[0] + l * (px * 0.63 + this.rand() * 0.29 - 0.14),
        base[1] - l * (1 - v * 0.75),
        base[2] + l * (pz * 0.6 + this.rand() * 0.31 - 0.155),
      ]
      this.tuft(tint(c, 0.52 + this.rand() * 0.96), base, tip, 0.22 * l)
    }
    return this
  }
}

// Keep the previous local pose briefly when the simulation changes action
// mid-stride. Blending in rig space never lags the actor's gameplay position.
export function blendActions(animate, joints, duration) {
  const previous = joints.map(() => new T.Quaternion())
  const position = new T.Vector3()
  let since = -Infinity,
    then = -Infinity,
    last
  return function (t, action, ...args) {
    if (t <= then || t - then >= duration) since = -Infinity
    else if (last !== action) {
      since = then
      position.copy(joints[0].position)
      for (let i = 0; i < joints.length; i++) previous[i].copy(joints[i].quaternion)
    }
    animate(t, action, ...args)
    if (t - since < duration) {
      const weight = ease(t - since, duration, 0)
      joints[0].position.lerp(position, weight)
      for (let i = 0; i < joints.length; i++) joints[i].quaternion.slerp(previous[i], weight)
    }
    then = t
    last = action
  }
}
