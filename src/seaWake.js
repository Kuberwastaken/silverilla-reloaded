import * as T from 'three'

// Leave foam in world coordinates. A stern turn bends the trail in the
// water instead of rotating a fixed strip along with the boat.
export function seaWake(root) {
  const steps = 38,
    bands = 7
  const positions = new T.BufferAttribute(new Float32Array(steps * bands * 3), 3)
  const colors = new T.BufferAttribute(new Float32Array(steps * bands * 4), 4)
  positions.setUsage(T.DynamicDrawUsage)
  colors.setUsage(T.DynamicDrawUsage)
  const g = new T.BufferGeometry(),
    indices = []
  for (let i = 1; i < steps; i++)
    for (let j = 1; j < bands; j++) {
      const a = i * bands + j
      indices.push(a - bands - 1, a - 1, a, a, a - bands, a - bands - 1)
    }
  g.setIndex(indices)
  g.setAttribute('position', positions)
  g.setAttribute('color', colors)
  const foam = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
    })
  )
  foam.frustumCulled = false
  foam.name = 'Turning wake'
  foam.renderOrder = 1
  root.add(foam)
  const history = Array.from({ length: steps }, () => ({ x: 0, z: 0, t: 0, dx: 0, dz: 0 }))
  const colorsByBand = [0x4cf2ef, 0xffffff, 0x72f1ee, 0x2a98d9, 0x72f1ee, 0xffffff, 0x4cf2ef].map(
    (c) => new T.Color(c)
  )
  const alpha = [0, 0.91, 0.38, 0.14, 0.38, 0.91, 0]
  const tint = new T.Color(),
    turboColor = new T.Color(0x85ffde)
  let count = 0,
    head = 0
  function clear() {
    count = head = 0
    foam.visible = false
  }
  clear()
  function update(p, t) {
    const v = p.voyage
    if (v.progress < 3) return
    const a = p.yaw + Math.PI
    const dx = Math.sin(a),
      dz = Math.cos(a)
    const x = p.x - 0.84 * dx,
      z = p.z - 0.84 * dz
    const previous = history[(head + steps - 1) % steps]
    if (count < 2 || Math.hypot(x - previous.x, z - previous.z) > 0.62) {
      head = (head + 1) % steps
      count = Math.min(steps, count + 1)
    }
    Object.assign(history[head], { x, z, t, dx, dz })
    foam.visible = count > 2
    g.setDrawRange(0, Math.max(0, (count - 1) * (bands - 1) * 6))
    for (let i = 0; i < count; i++) {
      const sample = history[(head - i + steps) % steps]
      const age = t - sample.t
      const life = 1 - T.MathUtils.smoothstep(age, 0.06, 2.12)
      const width = 1.32 + age * 1.76 + 0.082 * Math.sin(i * 4 + t * 9)
      const edge = width + 0.35 + age * 0.53
      for (let j = 0; j < bands; j++) {
        const b = Math.abs(j - 3)
        const s = Math.sign(j - 3) * (b === 3 ? edge : b === 2 ? width : b === 1 ? width * 0.69 : 0)
        const shimmer = 0.8 + 0.2 * Math.sin(sample.t * 32 + j * 5)
        const k = i * bands + j
        positions.setXYZ(k, sample.x + sample.dz * s, 0.046, sample.z - sample.dx * s)
        tint.copy(colorsByBand[j]).lerp(turboColor, Math.min(1, v.turbo))
        colors.setXYZW(k, tint.r, tint.g, tint.b, alpha[j] * life * shimmer)
      }
    }
    positions.needsUpdate = colors.needsUpdate = true
  }
  return { clear, update }
}
