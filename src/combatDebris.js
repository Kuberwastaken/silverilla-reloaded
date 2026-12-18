import * as T from 'three'
import { Sculpt } from './models-mesh.js'

const { max, min, cos, sin, sqrt, exp } = Math
const up = new T.Vector3(0, 1, 0)
const palette = {
  // Exposed stone, subsoil, surface, airborne dust
  meadow: [0x696273, 0x995331, 0x72ac37, 0xe8bc79],
  jungle: [0x554b5a, 0x7d4229, 0x478437, 0xcfa566],
  swamp: [0x515064, 0x5b4235, 0x728038, 0xa89766],
  beach: [0x997761, 0xce8c48, 0xffdc8e, 0xffeaad],
  desert: [0xb45731, 0xc5783b, 0xfbb65b, 0xffd77c],
  basalt: [0x40384a, 0x625056, 0x7e7185, 0xb29fa1],
  lava: [0x322837, 0x593739, 0xc0341a, 0xbb7656],
  water: [0x524e5b, 0x766157, 0x908679, 0xc5f7ff],
}

// A jagged fracture on one edge and broad, flat faces make rotation visible
// even when an individual piece occupies only a few screen pixels.
function rock() {
  const b = new Sculpt()
  b.shape(
    0xffffff,
    [
      [-0.46, 0.263, 0.236, 0.023, 0.052],
      [-0.29, 0.474, 0.499, 0.008, -0.012],
      [0.147, 0.533, 0.402, -0.049, 0.033],
      [0.409, 0.327, 0.337, -0.094, -0.084],
      [0.483, 0.154, 0.18, -0.06, -0.115],
    ],
    6,
    null,
    0.213
  )
  b.box(0xb7b2bb, 0.38, -0.008, 0.119, 0.226, 0.34, 0.311, 0, 0.108, 0.181, -0.096).box(
    0xf6f0df,
    -0.177,
    0.412,
    0.144,
    0.289,
    0.112,
    0.19,
    0,
    -0.19,
    0.08,
    0.019
  )
  return b.geometry()
}

function batch(root, name, geo, limit, transparent = false) {
  // Per-instance RGBA uses the regular Three.js material path, including
  // directional light, hemisphere light and distance fog from the island.
  const colors = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4)
  if (transparent) geo.setAttribute('color', colors)
  const options = { vertexColors: true, transparent, depthWrite: !transparent }
  const material =
    name === 'Contact shadows' ? new T.MeshBasicMaterial(options) : new T.MeshLambertMaterial(options)
  const mesh = new T.InstancedMesh(geo, material, limit)
  mesh.name = name
  mesh.count = 0
  mesh.visible = false
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  if (transparent) colors.setUsage(T.DynamicDrawUsage)
  else {
    mesh.setColorAt(0, new T.Color())
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  root.add(mesh)
  return {
    mesh,
    add(m, c, alpha = 1) {
      const i = mesh.count++
      mesh.setMatrixAt(i, m)
      if (transparent) colors.setXYZW(i, c.r, c.g, c.b, alpha)
      else mesh.setColorAt(i, c)
    },
    upload() {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) return
      for (const attr of [mesh.instanceMatrix, transparent ? colors : mesh.instanceColor]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, mesh.count * attr.itemSize)
        attr.needsUpdate = true
      }
    },
  }
}

function pool(size, create) {
  const particles = Array.from({ length: size }, create)
  let cursor = 0
  return {
    particles,
    take() {
      const p = particles[cursor]
      cursor = (cursor + 1) % size
      return p
    },
  }
}

export function createDebris(root, world, seed) {
  // Never consume the gameplay random stream. Reuse geometry and state, even
  // when a charge hits several walls and each one sheds a separate burst.
  let state = (seed ^ 0x3cda0949) >>> 0
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  const range = (a, b) => a + (b - a) * random()
  const small = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches
  const boulders = small ? 58 : 96,
    chips = small ? 152 : 310,
    haze = small ? 70 : 116
  const stone = batch(root, 'Thrown stone', rock(), boulders)
  const soil = batch(root, 'Chipped earth', new Sculpt().box(0xffffff, 0, 0, 0, 1, 1, 1).geometry(), chips)
  const shadows = batch(
    root,
    'Contact shadows',
    new T.CircleGeometry(0.5, 7).rotateX(-Math.PI / 2),
    boulders,
    true
  )
  const clouds = batch(root, 'Impact dust', new T.DodecahedronGeometry(0.5), haze, true)
  shadows.mesh.renderOrder = 1
  clouds.mesh.renderOrder = 3
  const make = () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    size: new T.Vector3(),
    color: new T.Color(),
    life: 0,
  })
  const fragment = () => ({ ...make(), axis: new T.Vector3(), q: new T.Quaternion() })
  const heavy = pool(boulders, fragment),
    light = pool(chips, fragment),
    dust = pool(haze, make)
  const model = new T.Matrix4(),
    spin = new T.Quaternion(),
    q = new T.Quaternion()
  const scale = new T.Vector3(),
    normal = new T.Vector3(),
    point = new T.Vector3(),
    shadow = new T.Color(0x150e26)
  const height = world.height
  let active = false

  function puff(x, y, z, dx, dz, width, color, delay = 0) {
    const p = dust.take()
    p.p.set(x, y, z)
    p.v.set(dx, range(0.71, 2.65), dz)
    p.size.set(width, width * range(0.48, 0.96), width * range(0.83, 1.17))
    p.color.set(color).multiplyScalar(range(0.89, 1.26))
    p.delay = delay
    p.life = p.duration = range(0.63, 1.37)
    p.angle = range(-3, 3)
  }

  function burst(x, y, z, radius, kind) {
    const r = min(10, max(1.2, radius)),
      wet = height(x, z) <= 0
    const biome = wet ? 'water' : world.biome?.(x, z)
    const tones = palette[biome] || palette.meadow
    const major = kind === 'slam' || kind === 'jump'
    const sweeping = kind === 'swipe' || kind === 'charge'
    const wall = kind === 'wall'
    const strength = major ? 1 : wall ? 0.86 : kind === 'drum' ? 0.71 : sweeping ? 0.67 : 0.82
    const mass = sqrt(r) * strength
    const density = (small ? 0.59 : 1) * strength * (wet ? 0.44 : 1)
    const count = Math.ceil((48 + 12 * r) * density)
    const large = Math.ceil(count * 0.18)
    const sectors = major ? 11 : 7
    const offset = range(0, 6.283)
    active = true
    for (let i = 0; i < count; i++) {
      const big = i < large
      const p = big ? heavy.take() : light.take()
      // Leave a broken rim near the strike instead of throwing every
      // fragment clear of the crater, especially on the heaviest landings.
      const rim = big ? i % 3 === 0 : i % 5 === 0
      // Cones of fragments break up the otherwise uniform ring. Broad slabs
      // rise almost vertically and handfuls of gravel spray out between them.
      const a = offset + (((i % sectors) + range(-0.27, 0.27)) * Math.PI * 2) / sectors
      const dx = cos(a),
        dz = sin(a),
        radiusAt = r * (rim ? range(0.73, 1) : range(0.17, 0.86))
      const px = x + dx * radiusAt,
        pz = z + dz * radiusAt
      const solid = height(px, pz)
      const onWater = solid <= 0
      const diameter = (big ? range(0.37, 0.89) : range(0.079, 0.342)) * (0.45 + 0.597 * mass)
      const speed = rim
        ? range(0.57, 2.221)
        : (big ? range(2.36, 5.4) : range(3.25, 8.87)) * (0.626 + 0.647 * mass)
      const lift = rim
        ? range(4.461, 8.21)
        : (big ? range(6.7, 11.8) : range(3.11, 9.7)) * (0.612 + 0.597 * mass)
      p.size.set(diameter, diameter * range(0.54, 1.06), diameter * range(0.642, 1.137))
      p.p.set(px, max(0, solid, y - (wall ? 0.09 : 0.766)) + diameter * 0.45, pz)
      p.v.set(dx * speed, lift * (sweeping ? 0.65 : 1), dz * speed)
      p.axis.set(dz + range(-0.416, 0.416), range(-0.91, 0.91), -dx + range(-0.41, 0.41)).normalize()
      p.q.setFromAxisAngle(p.axis, range(-Math.PI, Math.PI))
      p.omega = (big ? range(4, 10) : range(10, 21)) * (random() < 0.5 ? 1 : -1)
      const surface = big ? 0 : random() < 0.32 ? 2 : 1
      p.color.set(tones[surface]).multiplyScalar(range(0.62, 1.57))
      if (onWater && !big) p.color.set(random() < 0.5 ? 0x70cfea : 0xe4fdff)
      p.radius = diameter * 0.398
      p.dust = tones[3]
      p.rest = false
      p.bounces = 0
      p.life = big ? range(4.7, 7.34) : range(1.37, 3.49)
      p.delay = i % 4 === 0 ? 0 : range(0, 0.072)
      if (i % 3 === 0)
        puff(
          px,
          p.p.y,
          pz,
          dx * speed * 0.487,
          dz * speed * 0.487,
          range(0.69, 1.597) * (0.96 + 0.67 * mass),
          tones[3],
          p.delay
        )
    }
  }

  function surfaceNormal(x, z) {
    const d = 0.245
    return normal
      .set(height(x - d, z) - height(x + d, z), 2 * d, height(x, z - d) - height(x, z + d))
      .normalize()
  }
  function advance(p, dt, big) {
    const { p: pos, v, radius } = p
    if (p.rest) {
      // Deformation can lower the support under rubble from a prior hit.
      const ground = height(pos.x, pos.z)
      if (ground <= 0) {
        p.life = 0
        return
      }
      if (pos.y - ground < radius + 0.086) {
        pos.y = ground + radius
        return
      }
      p.rest = false
    }
    const steps = max(1, Math.ceil(dt * 60))
    const h = dt / steps
    for (let step = 0; step < steps; step++) {
      v.y -= 24 * h
      pos.addScaledVector(v, h)
      p.q.premultiply(spin.setFromAxisAngle(p.axis, p.omega * h))
      const floor = height(pos.x, pos.z)
      if (pos.y - radius > max(0, floor)) continue
      if (floor <= 0) {
        if (big) puff(pos.x, 0.061, pos.z, v.x * 0.2, v.z * 0.2, radius * 4, 0xbceaff)
        p.life = 0
        return
      }
      pos.y = floor + radius
      const n = surfaceNormal(pos.x, pos.z)
      const closing = -v.dot(n)
      if (closing <= 0) continue
      if (big && !p.bounces && closing > 5) {
        puff(pos.x, floor + 0.068, pos.z, v.x * 0.16, v.z * 0.16, radius * 4.6, p.dust)
      }
      // Remove most tangential energy while preserving a short, downhill
      // bounce. Settle only after the stone comes back into ground contact.
      v.addScaledVector(n, closing)
        .multiplyScalar(0.54)
        .addScaledVector(n, closing * (big ? 0.341 : 0.226))
      p.omega *= -0.49
      p.bounces++
      if (v.lengthSq() < 3.45 || p.bounces >= 3) {
        p.rest = true
        v.set(0, 0, 0)
        return
      }
    }
  }

  function drawRocks(particles, layer, dt, big) {
    for (const p of particles) {
      if (p.life <= 0) continue
      p.life -= dt
      if (p.life <= 0) continue
      active = true
      if (p.delay > 0) {
        p.delay -= dt
        continue
      }
      advance(p, dt, big)
      if (p.life <= 0) continue
      const shrink = min(1, p.life / 0.488)
      scale.copy(p.size).multiplyScalar(shrink)
      point.copy(p.p)
      if (p.rest) point.y -= p.radius * (1 - shrink)
      model.compose(point, p.q, scale)
      layer.add(model, p.color)
      if (big) {
        const floor = height(point.x, point.z),
          clearance = point.y - floor - p.radius
        if (floor <= 0 || clearance > 4) continue
        const n = surfaceNormal(point.x, point.z)
        if (n.y < 0.5) continue
        point.y = floor + 0.056
        q.setFromUnitVectors(up, n)
        const width = p.radius * 3.01 * shrink
        scale.set(width, 1, width * 0.92)
        model.compose(point, q, scale)
        shadows.add(model, shadow, 0.361 * (1 - clearance * 0.25))
      }
    }
  }
  function tick(dt) {
    if (!active) return
    active = false
    stone.mesh.count = soil.mesh.count = clouds.mesh.count = shadows.mesh.count = 0
    drawRocks(heavy.particles, stone, dt, true)
    drawRocks(light.particles, soil, dt, false)
    const drag = exp(-dt * 1.74)
    for (const p of dust.particles) {
      if (p.life <= 0) continue
      p.life -= dt
      if (p.life <= 0) continue
      active = true
      if (p.delay > 0) {
        p.delay -= dt
        continue
      }
      const f = 1 - p.life / p.duration
      p.v.multiplyScalar(drag)
      p.p.addScaledVector(p.v, dt)
      p.p.y = max(p.p.y, height(p.p.x, p.p.z) + 0.126)
      scale.copy(p.size).multiplyScalar(0.29 + sqrt(f) * 1.167)
      q.setFromAxisAngle(up, p.angle + f * 0.687)
      model.compose(p.p, q, scale)
      clouds.add(model, p.color, 0.396 * (1 - f) ** 1.7)
    }
    stone.upload()
    soil.upload()
    shadows.upload()
    clouds.upload()
  }
  return { burst, tick }
}
