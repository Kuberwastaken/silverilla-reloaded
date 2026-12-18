import * as T from 'three'
import { Sculpt, PI, sin, cos, ease, tint } from './models-mesh.js'

// A tucked and a raised position for each pointed clump. The follicles stay
// pinned to the skin while the silhouette changes, without any CPU skinning.
function hackles(parent, shoulder) {
  const b = new Sculpt()
  const rest = []
  const root = shoulder ? 0.81 : 1.14
  const count = shoulder ? 46 : 87
  for (let i = 0; i < count; i++) {
    const a = b.rand() * PI * 2
    const y = 0.047 + 0.932 * b.rand()
    const r = Math.sqrt(1 - y * y)
    const x = sin(a) * r,
      z = cos(a) * r
    const radius = shoulder ? 1.04 : 1.721
    const origin = new T.Vector3(
      x * radius * (shoulder ? 0.89 : 0.92),
      y * root + (shoulder ? 0.193 : 2.274),
      z * radius * 0.806 + (shoulder ? 0.094 : 0.351)
    )
    const spike = new T.Vector3(x * 1.34, y * 0.88, z * 0.52 - 0.634)
    const length = (shoulder ? 0.648 : 0.604) * (0.51 + 0.88 * b.rand())
    const tip = origin.clone().addScaledVector(spike, length)
    const furColor = tint(i % 3 === 0 ? 0x714b49 : 0x242035, 0.62 + b.rand() * 0.81)
    const start = b.positions.length
    b.shard(furColor, origin.toArray(), tip.toArray(), 0.185 + 0.06 * b.rand(), 0.155, 4)
    const inner = origin.clone().lerp(tip, 0.184)
    inner.z += 0.102
    const end = tip.clone().lerp(origin, -0.094)
    b.shard(i % 4 === 0 ? 0xffb639 : 0xff460d, inner.toArray(), end.toArray(), 0.079, 0.084, 3)
    for (let j = start; j < b.positions.length; j += 3) {
      rest.push(
        origin.x * 0.75 + 0.12 * (b.positions[j] - origin.x),
        origin.y - 0.208 + 0.091 * (b.positions[j + 1] - origin.y),
        origin.z * 0.76 + 0.121 * (b.positions[j + 2] - origin.z)
      )
    }
  }
  const geo = b.geometry()
  geo.morphAttributes.position = [new T.Float32BufferAttribute(rest, 3)]
  const plume = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 }))
  parent.add(plume)
  return plume
}

// Tapered strips follow the socket, cheekbone and scar. They read from
// underneath the boss when it towers over the first-person camera.
function warpaint(head) {
  const b = new Sculpt()
  function line(s, c, pts) {
    for (let j = 1; j < pts.length; j++) {
      const [x, y, z, w] = pts[j - 1],
        [u, v, d, r] = pts[j]
      b.shard(c, [s * x, y, z], [s * u, v, d], w, w * 0.7, 5, r / w)
    }
  }
  for (const s of [-1, 1]) {
    line(s, 0xff3408, [
      [0.31, 0.791, 1.199, 0.023],
      [0.494, 0.784, 1.227, 0.051],
      [0.75, 0.851, 1.172, 0.052],
      [0.942, 1.099, 0.938, 0.009],
    ])
    line(s, 0xff9b27, [
      [0.446, 0.794, 1.241, 0.027],
      [0.63, 0.824, 1.213, 0.017],
      [0.814, 0.922, 1.114, 0.004],
    ])
    line(s, 0xff4911, [
      [0.492, 0.779, 1.219, 0.037],
      [0.666, 0.634, 1.211, 0.063],
      [0.694, 0.494, 1.171, 0.042],
      [0.849, 0.306, 1.021, 0.008],
    ])
    line(s, 0xff921f, [
      [0.585, 0.689, 1.253, 0.019],
      [0.662, 0.613, 1.251, 0.022],
      [0.694, 0.511, 1.196, 0.013],
    ])
    line(s, 0xff4613, [
      [0.679, 0.751, 1.205, 0.038],
      [0.779, 0.633, 1.138, 0.032],
      [0.939, 0.422, 1.011, 0.002],
    ])
    line(s, 0xff4f12, [
      [0.037, 1.146, 1.205, 0.009],
      [0.16, 1.444, 1.187, 0.041],
      [0.319, 1.598, 0.986, 0.021],
      [0.442, 1.736, 0.72, 0.004],
    ])
    line(s, 0xffa423, [
      [0.174, 1.398, 1.206, 0.018],
      [0.253, 1.473, 1.125, 0.008],
    ])
  }
  const paint = new T.Mesh(
    b.geometry(),
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  )
  head.add(paint)
  return paint
}

// One draw for two short, expanding exhalations. All positions are in muzzle
// space so steam follows the head through the leap and changes of scale.
function nostrils(head) {
  const steam = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.214 }),
    20
  )
  const matrix = new T.Matrix4(),
    color = new T.Color()
  steam.frustumCulled = false
  head.add(steam)
  return (t, strength, breathing) => {
    steam.visible = strength > 0.04
    if (!steam.visible) return
    const phase = t * 1.309
    const puff = ease(cos(phase * PI * 2), -0.775, 0.144)
    steam.material.opacity = strength * (0.066 + 0.094 * puff + 0.077 * breathing)
    for (let i = 0; i < steam.count; i++) {
      const age = (phase * 1.33 + Math.floor(i / 2) * 0.1) % 1
      const side = i % 2 ? 1 : -1
      const size = (0.043 + 0.244 * age) * ease(age, 1, 0.531) * (0.873 + 0.113 * cos(i * 7.06 + phase))
      matrix
        .makeScale(size, size * 0.774, size * 0.835)
        .setPosition(
          side * (0.249 + age * (1.16 + 0.287 * breathing)),
          0.645 - 0.641 * age + age * age * 0.558 + 0.149 * age * sin(i * 4.1 + t * 6),
          1.675 + 0.963 * age + 0.086 * sin(i * 8.441 + t) * age
        )
      steam.setMatrixAt(i, matrix)
      steam.setColorAt(i, color.setRGB(1, 0.246 + 0.708 * age, 0.086 + 0.863 * age))
    }
    steam.instanceMatrix.needsUpdate = steam.instanceColor.needsUpdate = true
  }
}

export function rageEffects(chest, head, limbs) {
  const plumes = [hackles(chest, false), ...limbs.map((l) => hackles(l.shoulder, true))]
  const paint = warpaint(head)
  const breathe = nostrils(head)
  return (t, fury, threat, open) => {
    const beat = Math.pow(0.5 + 0.5 * sin(t * 10.7), 3)
    const wake = ease(threat, 0.855, 1)
    const heat = Math.min(1, Math.max(wake * 0.259, fury))
    const scale = ease(heat, 0.013, 1)
    for (let i = 0; i < plumes.length; i++) {
      const plume = plumes[i]
      plume.visible = heat > 0.05
      plume.morphTargetInfluences[0] = 1 - scale * (0.95 + 0.091 * beat + 0.039 * sin(t * 9 + i))
      plume.material.emissive.setRGB(0.048 * heat + 0.037 * beat, 0.004 * beat, 0.003 * heat)
    }
    paint.visible = heat > 0.05
    paint.material.opacity = heat * (0.766 + 0.233 * beat)
    breathe(t, heat, open)
  }
}
