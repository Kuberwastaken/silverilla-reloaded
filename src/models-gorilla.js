import { rageEffects } from './models-rage.js'
import { plant, arc, envelope, gait, paw } from './models-motion.js'
import {
  Vector3,
  Quaternion,
  Sprite,
  SpriteMaterial,
  AdditiveBlending,
  DataTexture,
  LinearFilter,
  MeshBasicMaterial,
} from 'three'
import { group, Sculpt, PI, sin, cos, ease, max, tint, blendActions } from './models-mesh.js'

const ink = 0x100e17,
  fur = 0x222333,
  shadow = 0x171823,
  tuft = 0x373a48
const skin = 0x4e4750,
  dark = 0x312e38,
  lit = 0x655860,
  silver = 0x9494a0
const gum = 0x953440,
  tooth = 0xefd09b

function face(body) {
  const head = group(body, 0, 2.55, 1.15)
  const b = new Sculpt(),
    eyes = new Sculpt(),
    canines = new Sculpt(),
    brows = []
  // The sagittal crest, temporal muscles and a backward-swept mane.
  b.shape(
    fur,
    [
      [-0.36, 0.59, 0.46, 0.04],
      [0.12, 0.89, 0.75, 0.13],
      [0.73, 1.06, 1.02, 0.03],
      [1.31, 0.96, 1, -0.1],
      [1.71, 0.69, 0.79, -0.22],
      [1.94, 0.34, 0.5, -0.3],
      [2.01, 0.115, 0.24, -0.32],
    ],
    14
  )
    .pelt(fur, 0, 0.83, -0.067, 1.08, 1.17, 1.036, 470, 0.335)
    .pelt(fur, 0, 1.33, -0.193, 0.89, 0.651, 0.797, 214, 0.275)
    .oval(shadow, 0, 0.78, 0.559, 0.933, 0.924, 0.53, 0, 0, 0, 14)
    .oval(dark, 0, 0.91, 0.754, 0.822, 0.638, 0.361, 0, 0, 0, 14)
    .oval(ink, 0, 0.899, 0.912, 0.772, 0.398, 0.309, 0, 0, 0, 14)
  for (let i = 0; i < 82; i++) {
    const x = (b.rand() - 0.5) * 0.816,
      y = 2.013 - 0.455 * Math.abs(x),
      z = b.rand() * 0.655 - 0.638
    b.shard(
      tint(tuft, b.rand() * 0.7 + 0.41),
      [x, y - 0.119, z],
      [x * 1.23, y + b.rand() * 0.146, z - 0.225],
      0.076
    )
  }
  for (const s of [-1, 1]) {
    b.oval(dark, s * 0.957, 0.81, -0.01, 0.208, 0.329, 0.147, -s * 0.23)
      .oval(ink, s * 1.033, 0.804, 0.059, 0.105, 0.2, 0.082, -s * 0.26)
      .oval(fur, s * 0.84, 0.522, 0.505, 0.308, 0.888, 0.462, s * 0.14)
      .pelt(fur, s * 0.854, 0.547, 0.55, 0.312, 0.825, 0.427, 201, 0.257)
      .oval(dark, s * 0.645, 0.634, 0.92, 0.239, 0.382, 0.254, -s * 0.367)
      .oval(skin, s * 0.561, 0.673, 1.078, 0.228, 0.117, 0.156, s * 0.334)
      .oval(ink, s * 0.39, 0.899, 1.083, 0.304, 0.224, 0.151, s * 0.183)
    for (let i = 0; i < 3; i++) {
      const y = 0.803 - i * 0.036
      b.oval(i % 2 ? shadow : dark, s * 0.487, y, 1.163, 0.221, 0.037, 0.084, s * 0.232)
    }
    // Deep-set amber eyes, black pupils and a pinprick of reflected sun.
    eyes
      .oval(0xa6381c, s * 0.394, 0.925, 1.212, 0.127, 0.089, 0.064, s * 0.354)
      .oval(0xf88325, s * 0.391, 0.925, 1.24, 0.075, 0.071, 0.048)
      .oval(0x210f0b, s * 0.387, 0.929, 1.266, 0.039, 0.054, 0.031)
      .oval(0xfef8d2, s * 0.371, 0.955, 1.296, 0.018, 0.019, 0.008)
    const brow = group(head, s * 0.414, 1.166, 1.147)
    new Sculpt()
      .oval(shadow, 0, 0, -0.05, 0.55, 0.233, 0.264, s * 0.383, 0, s * 0.22, 12)
      .oval(skin, -s * 0.036, 0.056, 0.036, 0.438, 0.132, 0.219, s * 0.384, 0, s * 0.263, 11)
      .oval(dark, s * 0.13, 0.084, -0.041, 0.341, 0.141, 0.249, s * 0.381, 0, s * 0.263, 11)
      .build(brow)
    brows.push(brow)
    b.oval(dark, s * 0.18, 1.247, 1.121, 0.093, 0.279, 0.153, -s * 0.403)
      .oval(shadow, s * 0.113, 1.284, 1.148, 0.036, 0.193, 0.128, -s * 0.354)
      .oval(skin, s * 0.222, 1.33, 1.098, 0.068, 0.178, 0.072, -s * 0.459)
      .oval(fur, s * 0.612, 1.461, 0.726, 0.28, 0.316, 0.312, s * 0.356)
      .pelt(fur, s * 0.595, 1.437, 0.723, 0.318, 0.297, 0.289, 54, 0.242)
  }
  // Philtrum, broad alar cartilage and asymmetric lip curl
  b.shape(
    skin,
    [
      [0.039, 0.63, 0.311, 1.163],
      [0.171, 0.686, 0.438, 1.13],
      [0.369, 0.619, 0.48, 1.136],
      [0.537, 0.477, 0.418, 1.136],
      [0.699, 0.301, 0.278, 1.171],
    ],
    14
  )
    .oval(dark, 0, 0.811, 1.155, 0.219, 0.329, 0.233)
    .oval(ink, 0, 0.659, 1.437, 0.459, 0.221, 0.229, 0, 0.144, 0, 12)
    .oval(dark, 0, 0.766, 1.431, 0.321, 0.144, 0.203)
    .oval(skin, 0, 0.798, 1.518, 0.171, 0.084, 0.124)
    .oval(dark, 0, 0.399, 1.581, 0.033, 0.177, 0.056)
  for (const s of [-1, 1]) {
    b.oval(dark, s * 0.287, 0.681, 1.485, 0.216, 0.156, 0.19, -s * 0.111)
      .oval(0x0b0910, s * 0.249, 0.654, 1.621, 0.142, 0.073, 0.072, -s * 0.381)
      .oval(ink, s * 0.348, 0.613, 1.61, 0.045, 0.08, 0.033, s * 0.36)
      .oval(lit, s * 0.216, 0.345, 1.535, 0.196, 0.125, 0.071, s * 0.093)
      .oval(dark, s * 0.525, 0.29, 1.362, 0.105, 0.256, 0.113, s * 0.432)
      .oval(shadow, s * 0.637, 0.196, 1.272, 0.084, 0.207, 0.101, s * 0.232)
      .oval(ink, s * 0.291, 0.18, 1.432, 0.372, 0.128, 0.183, -s * 0.134)
      .oval(gum, s * 0.295, 0.105, 1.422, 0.34, 0.093, 0.149, -s * 0.11)
    for (let i = 0; i < 13; i++) {
      const x = b.rand() * 0.291 + 0.085,
        y = 0.285 + b.rand() * 0.145
      b.oval(dark, x * s, y, 1.615 - 0.528 * x * x, 0.014, 0.013, 0.013, 0, 0, 0, 4)
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (0.054 + i * 0.107)
      b.shape(
        tooth,
        [
          [0.015 * i - 0.077, 0.051, 0.04, 1.592 - 0.029 * i, x],
          [0.045, 0.061, 0.078, 1.538 - 0.027 * i, x],
          [0.111, 0.047, 0.051, 1.519 - 0.029 * i, x],
        ],
        6
      )
    }
    canines.shape(
      tooth,
      [
        [-0.522, 0.012, 0.012, 1.468, s * 0.394],
        [-0.343, 0.047, 0.051, 1.51, s * 0.436],
        [-0.112, 0.096, 0.088, 1.527, s * 0.47],
        [0.036, 0.103, 0.106, 1.497, s * 0.475],
        [0.123, 0.071, 0.081, 1.47, s * 0.46],
      ],
      9
    )
  }
  // Old slash scars descend from the brow into the cheek.
  for (let i = 0; i < 2; i++) {
    const x = 0.488 + i * 0.101
    b.shard(0xaf675e, [x, 1.286, 1.303], [x + 0.094, 1.033, 1.266], 0.032, 0.017).shard(
      0x985154,
      [x + 0.055, 0.809, 1.21],
      [x + 0.21, 0.369, 1.124],
      0.026,
      0.018
    )
  }
  b.build(head)
  const teeth = canines.build(head)
  const pupils = eyes.build(head)
  pupils.material = pupils.material.clone()
  const throat = group(head, 0, 0.121, 1.011)
  new Sculpt()
    .oval(ink, 0, -0.573, 0.021, 0.695, 0.861, 0.388, 0, 0, 0, 14)
    .oval(0x4b1424, 0, -0.516, 0.317, 0.558, 0.85, 0.133)
    .oval(0x240d19, 0, -0.381, 0.375, 0.419, 0.68, 0.111)
    .build(throat)
  for (const s of [-1, 1]) {
    new Sculpt()
      .oval(shadow, s * 0.567, -0.622, 0.16, 0.124, 0.746, 0.261, s * 0.093)
      .oval(0x5d1d28, s * 0.505, -0.573, 0.26, 0.076, 0.746, 0.173, s * 0.11)
      .build(throat)
  }
  const jaw = group(head, 0, 0.012, 0.724)
  const lower = new Sculpt()
  lower
    .oval(shadow, 0, -0.374, 0.449, 0.709, 0.379, 0.497)
    .oval(dark, 0, -0.285, 0.616, 0.667, 0.287, 0.421)
    .oval(skin, 0, -0.331, 0.757, 0.513, 0.17, 0.311)
    .oval(ink, 0, -0.178, 0.557, 0.642, 0.173, 0.485)
    .oval(gum, 0, -0.114, 0.693, 0.512, 0.064, 0.313)
    .oval(0xa53245, 0, -0.051, 0.57, 0.367, 0.135, 0.321)
    .oval(0xd9555c, 0.118, 0.056, 0.664, 0.106, 0.024, 0.117)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      lower.oval(tooth, s * (0.05 + i * 0.098), -0.066, 0.964 - i * 0.022, 0.057, 0.09, 0.057)
    lower.shard(tooth, [s * 0.381, -0.115, 0.871], [s * 0.399, 0.171, 0.848], 0.091, 0.081, 7)
  }
  lower.build(jaw)
  head.scale.set(0.898, 0.884, 0.869)
  return { head, jaw, throat, pupils, teeth, brows }
}

function torso(body) {
  const b = new Sculpt()
  b.shape(
    fur,
    [
      [-0.504, 0.71, 0.62, 0],
      [0.204, 1.183, 0.877, 0.109],
      [0.804, 1.465, 1.113, 0.273],
      [1.454, 1.956, 1.218, 0.375],
      [2.088, 2.029, 1.292, 0.518],
      [2.72, 1.391, 1.055, 0.604],
      [3.038, 0.83, 0.775, 0.752],
    ],
    16
  )
    .oval(dark, 0, 0.678, 0.977, 1.147, 1.05, 0.638, 0, 0.265)
    .oval(silver, 0, 1.566, -0.296, 1.731, 1.53, 0.891, 0, 0.358, 0, 14)
    .pelt(silver, 0, 1.566, -0.296, 1.746, 1.578, 0.902, 404, 0.407)
    .oval(tuft, 0, 2.316, 0.431, 1.604, 1.143, 1.239)
    .pelt(tuft, 0, 2.316, 0.431, 1.604, 1.143, 1.239, 364, 0.447)
  for (let i = 0; i < 118; i++) {
    const x = b.rand() * 1.97 - 0.985
    const z = b.rand() * 1.467 - 0.128
    const y = 2.316 + 1.143 * Math.sqrt(1 - (x / 1.604) ** 2 - ((z - 0.431) / 1.239) ** 2)
    b.shard(
      tint(tuft, 0.534 + b.rand() * 0.676),
      [x, y - 0.135, z],
      [x * 1.31, y + 0.082 * b.rand(), z - 0.128 - b.rand() * 0.129],
      0.092,
      0.089
    )
  }
  for (const s of [-1, 1]) {
    b.oval(skin, s * 0.767, 1.508, 1.27, 0.993, 0.732, 0.583, s * 0.169, 0.241, s * 0.161, 14)
      .oval(dark, s * 0.386, 0.698, 1.271, 0.556, 0.291, 0.342, s * 0.041)
      .oval(dark, s * 0.375, 0.291, 1.169, 0.493, 0.289, 0.318, s * 0.096)
      .oval(fur, s * 1.248, 0.951, 0.782, 0.498, 1.148, 0.541, -s * 0.437)
      .pelt(fur, s * 1.248, 0.942, 0.782, 0.497, 1.147, 0.541, 96, 0.382)
      .oval(fur, s * 1.227, 2.384, 1.015, 0.914, 0.747, 0.529, s * 0.517)
      .pelt(fur, s * 1.203, 2.398, 1.015, 0.913, 0.747, 0.539, 213, 0.334)
    for (let i = 0; i < 9; i++) {
      const x = 0.553 + b.rand() * 0.552
      b.shard(
        fur,
        [x * s, 2.122, 1.61],
        [(x + b.rand() * 0.241) * s, 1.661 + b.rand() * 0.229, 1.814 - b.rand() * 0.14],
        0.081
      )
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.744 + i * 0.171
    b.shard(0xb06864, [x, 1.608, 1.863 - i * 0.054], [x + 0.265, 1.117, 1.714 - i * 0.097], 0.046)
  }
  b.build(body).scale.y = 1.243
}

function limb(body, s) {
  const shoulder = group(body, s * 1.674, 2.196, 0.666)
  const elbow = group(shoulder, 0, -1.64, 0)
  const fist = group(elbow, 0, -1.57, 0)
  new Sculpt()
    .oval(fur, 0, -0.411, 0, 0.831, 1.141, 0.874)
    .oval(fur, s * 0.077, 0.149, 0.061, 0.934, 0.891, 0.933)
    .pelt(tuft, s * 0.054, 0.149, 0.055, 0.938, 0.893, 0.935, 371, 0.291)
    .oval(fur, s * 0.291, -0.599, -0.26, 0.602, 0.863, 0.681)
    .pelt(fur, s * 0.291, -0.599, -0.26, 0.612, 0.863, 0.689, 211, 0.274)
    .oval(fur, -s * 0.133, -0.699, 0.355, 0.577, 0.912, 0.613, -s * 0.16)
    .pelt(fur, -s * 0.133, -0.699, 0.355, 0.577, 0.912, 0.613, 155, 0.262)
    .build(shoulder).scale.y = 1.131
  new Sculpt()
    .shape(
      shadow,
      [
        [-1.45, 0.382, 0.443],
        [-1.02, 0.525, 0.531],
        [-0.48, 0.776, 0.745],
        [-0.075, 0.745, 0.765],
        [0.33, 0.423, 0.456],
      ],
      11
    )
    .oval(fur, s * 0.207, -0.494, 0.177, 0.611, 0.882, 0.656, s * 0.121)
    .pelt(fur, 0, -0.525, 0.057, 0.795, 1.003, 0.784, 371, 0.257)
    .build(elbow).scale.y = 1.18
  const hand = new Sculpt()
  hand
    .oval(dark, 0, -0.194, 0.054, 0.565, 0.461, 0.496)
    .oval(skin, -s * 0.486, -0.234, 0.264, 0.189, 0.302, 0.36, s * 0.341)
  for (let i = 0; i < 4; i++) {
    const x = s * (i * 0.254 - 0.366),
      z = 0.489 - (i - 1.35) ** 2 * 0.055
    hand
      .oval(skin, x, -0.313, z, 0.151, 0.367, 0.246, 0, -0.146)
      .oval(dark, x, -0.502, z + 0.014, 0.143, 0.196, 0.243)
      .oval(lit, x, -0.211, z + 0.189, 0.092, 0.089, 0.059)
  }
  hand.build(fist)
  const hip = group(body, 0.806 * s, -0.03, -0.029)
  const knee = group(hip, 0, -1.18, 0)
  new Sculpt()
    .oval(fur, 0, -0.236, 0, 0.646, 0.912, 0.688)
    .pelt(fur, 0, -0.236, 0, 0.649, 0.916, 0.684, 161, 0.281)
    .build(hip).scale.y = 1.436
  const leg = new Sculpt(),
    foot = group(knee, 0, -1.025, 0)
  new Sculpt().oval(shadow, 0, -0.452, 0, 0.449, 0.728, 0.483).build(knee)
  leg.oval(dark, 0, 0, 0.309, 0.528, 0.241, 0.726)
  for (let i = 0; i < 4; i++) leg.oval(skin, s * (0.223 * i - 0.335), -0.096, 0.891, 0.123, 0.15, 0.307)
  leg.build(foot)
  return { s, shoulder, elbow, fist, hip, knee, foot }
}
const down = new Vector3(0, -1, 0),
  aim = new Vector3(),
  upper = new Quaternion(),
  lower = new Quaternion()
// Independent downward and inward arcs let each fist meet the pectorals on
// alternate beats. Resolve the forearm in the moving shoulder's local frame.
function beatChest(shoulder, elbow, fist, s, power, beat) {
  upper.setFromUnitVectors(down, aim.set(s * (1.16 - 0.54 * beat), -1.127, 0.87 + 0.23 * beat).normalize())
  lower.setFromUnitVectors(
    down,
    aim.set(-s * (0.44 + beat * 0.86), 0.21 - 0.28 * beat, 1.49 - 1.064 * beat).normalize()
  )
  shoulder.quaternion.slerp(upper, power)
  elbow.quaternion.slerp(lower.premultiply(upper.invert()), power)
  fist.rotation.x += power * (0.25 + beat * 0.63)
}

// Separate materials keep the boss's firelight off all other contestants.
// The glowing pupils are actual geometry. Their soft halo is depth tested,
// so it can't be seen through the back of the head or terrain.
function firelight(body, { head, pupils, teeth, brows }, limbs) {
  const coat = body.children[0].material.clone()
  body.traverse((o) => {
    if (o.isMesh && o !== pupils && o !== teeth && o.parent !== head && o.parent.parent !== head)
      o.material = coat
  })
  const data = new Uint8Array(32 * 32 * 4)
  for (let i = 0; i < 32 * 32; i++) {
    const x = ((i % 32) - 15.5) / 16,
      y = ((i >> 5) - 15.5) / 16
    const v = Math.max(0, 1 - Math.hypot(x, y))
    data.set([255, 201 * v, 63 * v, 255 * v ** 2], i * 4)
  }
  const map = new DataTexture(data, 32, 32)
  map.magFilter = LinearFilter
  map.needsUpdate = true
  const glow = new SpriteMaterial({ map, blending: AdditiveBlending, color: 0xff7834, depthWrite: false })
  glow.addEventListener('dispose', () => map.dispose())
  const halos = []
  const streaks = []
  const ember = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  for (const { s, shoulder, elbow } of limbs) {
    const halo = new Sprite(glow)
    halo.position.set(s * 0.394, 0.924, 1.332)
    head.add(halo)
    halos.push(halo)
    for (const [parent, radius, y] of [
      [shoulder, 0.955, 0.14],
      [elbow, 0.757, -0.467],
    ]) {
      const b = new Sculpt()
      for (let i = 0; i < 32; i++) {
        const a = ((i + 0.42 * b.rand()) * PI) / 16
        const dx = sin(a) * radius,
          dz = cos(a) * radius
        const j = y + b.rand() * 0.51
        const k = 1.04 + b.rand() * 0.23
        b.shard(
          i % 2 ? 0xf83a09 : 0xff8927,
          [dx * 0.88, j, dz * 0.88],
          [dx * k, j - 0.56 - b.rand() * 0.64, dz * k],
          0.063,
          0.084,
          3
        )
      }
      const m = b.build(parent)
      m.material = ember
      m.castShadow = m.receiveShadow = false
      streaks.push(m)
    }
  }
  return (t, fury, threat, roar, hit, dead) => {
    const pulse = 0.84 + 0.09 * sin(t * 11) + 0.07 * sin(t * 19.5)
    const heat = fury * pulse,
      alert = threat * (1 - dead)
    const intensity = 0.26 + 0.21 * roar + 0.55 * alert + heat
    pupils.material.emissive.setRGB(0.027 + 0.13 * alert + 1.73 * heat, 0.004 + 0.22 * heat, 0.006 * heat)
    glow.opacity = intensity * (1 - dead)
    for (const halo of halos) halo.scale.set(1.05 + 0.31 * alert + heat, 0.48 + 0.74 * heat, 1)
    for (let i = 0; i < 2; i++) {
      const brow = brows[i]
      brow.rotation.z =
        (2 * i - 1) * (0.012 + 0.031 * roar + 0.071 * alert - 0.1 * hit + 0.018 * sin(t * 4 + i))
      brow.position.y = 1.169 - 0.036 * alert + 0.025 * roar + 0.038 * hit
    }
    teeth.scale.y = 1 + 0.13 * alert + 0.446 * fury
    coat.emissive.setRGB(0.007 * heat + 0.022 * hit, 0.001 * heat + 0.004 * hit, 0.002 * heat + 0.002 * hit)
    coat.color.setRGB(1 + 0.36 * fury, 1 - 0.12 * fury, 1 - 0.15 * fury)
    ember.opacity = heat * 0.92
    for (const mesh of streaks) mesh.visible = fury > 0.015
  }
}

export function createGorilla() {
  const root = group(),
    body = group(root)
  root.scale.setScalar(1.58)
  torso(body)
  const features = face(body)
  const { head, jaw, throat } = features
  const chest = body.children[0]
  const limbs = [limb(body, -1), limb(body, 1)]
  limbs[0].fist.name = 'throwGrip'
  for (const limb of limbs) {
    limb.front = paw()
    limb.back = paw()
  }
  const light = firelight(body, features, limbs)
  const transformation = rageEffects(chest, head, limbs)
  const walk = gait()
  let aggression = 0,
    requested = 0,
    descending = false,
    lastLand = -Infinity,
    recoil = 0
  root.userData.rage = (level) => {
    requested = Math.min(1, max(0, level))
  }
  root.userData.animate = (t, action = 'idle', phase = 0, speed = 0, distance = 0, actor) => {
    const p = phase
    // Combat applies the size to the whole rig. Measure a full stride in
    // world metres and convert back to local space for the contact solve.
    const size = actor?.size || 1
    const growth = ease(size, 1, 4)
    const stride = 6.45 * size * (1 - 0.284 * growth)
    const moving = action === 'run'
    const motion = walk.advance(t, actor, moving ? max(0.38, speed) : 0, stride, 8.4)
    const dt = motion.dt,
      run = motion.run,
      cycle = motion.step * 2 * PI
    const dead = action === 'dead' ? ease(p, 0.04, 0.83) : 0
    const rage = Math.max(requested, actor?.raging ? 0.58 + 0.42 * growth : growth) * (1 - dead)
    aggression += (rage - aggression) * (dt ? 1 - Math.exp(-dt * 9) : 1)
    const threat = max(aggression, actor?.rage || 0)
    const fury = aggression * (1 - dead)
    const snarl = fury * (0.77 + 0.146 * sin(t * 8.7) + 0.084 * sin(t * 16.5))
    const hit = motion.damage,
      flinch = hit * hit
    const breath = sin(t * 3.1) + 0.37 * sin(t * 5.1) + 0.24 * aggression * sin(t * 11)
    const drum = action === 'drum' ? envelope(p, 0, 0.241, 0.77, 1) : 0
    const pound = drum * envelope(p, 0.106, 0.25, 0.763, 0.879)
    // Every second blow launches the expanding rings in the simulation.
    const rhythm = ((p - 0.235) * PI) / 0.11
    const thud = sin(rhythm) ** 8 * pound
    const charge = actor?.telegraph?.type === 'charge'
    const roar =
      action === 'hero'
        ? 0.92 + 0.075 * sin(t * 4.6)
        : action === 'roar'
          ? envelope(p, 0, 0.157, 0.69, 0.966) * (1 - 0.115 * arc(p, 0.317, 0.487, 0.605))
          : drum * (0.83 + 0.145 * cos(p * PI * 14))
    // Crouch before the 18% takeoff cue. Gather the hips to the chest at
    // the apex and lead the descent with the entire weight of both fists.
    const leap = action === 'jump'
    const coil = leap ? arc(p, 0, 0.132, 0.217) : 0
    const airborne = leap ? envelope(p, 0.151, 0.262, 0.887, 0.998) : 0
    const apex = leap ? arc(p, 0.211, 0.598, 0.928) : 0
    const dive = leap ? envelope(p, 0.624, 0.891, 0.935, 1) : 0
    const push = leap ? arc(p, 0.144, 0.227, 0.414) : 0
    // The simulation may leave phase=1 during cooldown, so trigger the
    // compression on the contact edge rather than integrating by frame.
    if (descending && (!leap || p >= 0.994)) lastLand = t
    descending = leap && p >= 0.57 && p < 0.994
    const touchdown = descending ? ease(p, 0.921, 0.994) : 0
    const quake = Math.max(touchdown, ease(t - lastLand, 0.36, 0.06))
    const bounce = arc(t - lastLand, 0.118, 0.372, 0.64)
    const slam = action === 'slam',
      throwing = action === 'throw'
    const raise = slam ? envelope(p, 0, 0.349, 0.439, 0.638) : 0
    const land = slam ? envelope(p, 0.498, 0.655, 0.704, 0.967) : 0
    const toss = throwing ? envelope(p, 0, 0.32, 0.392, 0.644) : 0
    const release = throwing ? arc(p, 0.413, 0.586, 0.902) : 0
    const attacking = action === 'attack'
    const wind = attacking ? arc(p, 0, 0.28, 0.47) : 0
    const strike = attacking ? arc(p, 0.279, 0.523, 0.963) : 0
    const follow = attacking ? arc(p, 0.441, 0.661, 0.943) : 0
    const pressure = charge ? ease(p, 0.05, 0.94) : 0
    recoil += (flinch - recoil) * (dt ? 1 - Math.exp(-dt * 31) : 1)
    const stagger = max(recoil * 0.55, action === 'hurt' ? sin(p * PI) : 0)
    const stand = max(drum, raise, toss * 0.875)
    const crush = max(land, quake)
    const pelvisWave = cos(2 * cycle - 0.39) * run
    const headLag = sin(2 * cycle - 0.933) * run
    const tilt =
      0.63 +
      0.078 * snarl -
      0.832 * stand +
      0.024 * breath +
      0.068 * run -
      0.116 * roar +
      0.222 * crush -
      0.166 * stagger -
      0.44 * airborne -
      0.392 * push +
      0.41 * dive +
      0.165 * coil +
      0.093 * pressure +
      0.144 * strike +
      0.126 * release +
      0.075 * pelvisWave +
      0.052 * thud -
      0.111 * bounce -
      2.24 * dead
    body.position.set(
      -0.19 * run * sin(cycle + 0.2) - 0.17 * wind + 0.28 * strike + 0.084 * pound * sin(rhythm),
      2.078 +
        0.057 * breath -
        0.146 * snarl +
        0.146 * pelvisWave +
        0.185 * stand -
        0.528 * crush -
        0.7 * coil +
        0.342 * push -
        0.285 * pressure -
        0.197 * strike -
        0.069 * thud +
        0.171 * bounce -
        0.946 * dead,
      -1.085 +
        0.699 * stand +
        0.411 * strike +
        0.257 * crush -
        0.386 * coil -
        0.235 * pressure +
        0.132 * roar -
        0.097 * recoil
    )
    body.rotation.set(
      tilt,
      -0.659 * wind +
        0.645 * strike +
        0.24 * follow +
        0.19 * run * cos(cycle) -
        0.425 * toss +
        0.415 * release +
        0.136 * thud * sin(rhythm) +
        0.154 * stagger * motion.hitSide,
      0.116 * run * sin(cycle) +
        0.121 * stagger +
        0.091 * pound * sin(rhythm) +
        0.195 * wind -
        0.21 * strike +
        0.132 * airborne -
        0.073 * motion.turn
    )
    chest.scale.x = 1 + 0.036 * breath + 0.084 * roar + 0.13 * fury - 0.064 * thud
    chest.scale.z = 1 + 0.044 * breath + 0.053 * roar - 0.119 * thud
    // Keep the eyes locked on the selected contestant, including on the dive.
    const target = actor?.target
    const range = target ? Math.hypot(target.x - actor.x, target.z - actor.z) : 34
    const hunt = target
      ? Math.min(
          0.546 + 0.158 * growth,
          Math.atan2(actor.y + 4.291 * size - target.y, Math.max(3, range - 1.45 * size))
        )
      : 0
    const scan = target ? 0.044 : 0.19
    head.rotation.set(
      -tilt * (1 - dead) +
        0.117 +
        0.034 * breath -
        0.109 * roar +
        0.066 * roar * sin(t * 9) -
        0.284 * stagger +
        0.262 * crush +
        0.059 * stand +
        0.057 * headLag +
        0.213 * dive +
        0.14 * coil +
        0.085 * pressure +
        (Math.max(0, hunt) * 0.76 + 0.136 * snarl + 0.048 * fury * sin(t * 14.5)) * (1 - 0.822 * stand),
      scan * cos(t * 1.86) + 0.072 * sin(t * 3.927) - body.rotation.y * 0.63 + 0.051 * thud,
      0.062 * sin(t * 4) * roar -
        0.157 * stagger * motion.hitSide -
        0.059 * run * sin(cycle - 0.54) +
        0.051 * hit +
        0.053 * snarl * sin(t * 8.12)
    )
    head.position.z =
      1.15 +
      0.341 * stand +
      0.181 * snarl +
      0.144 * roar +
      0.123 * strike -
      0.138 * recoil +
      0.069 * sin(cycle) * run
    head.position.y = 2.55 + 0.127 * stand + 0.063 * breath - 0.065 * thud - 0.056 * pelvisWave
    const open = Math.min(
      1.14,
      0.075 +
        0.024 * breath +
        0.94 * roar +
        0.48 * raise +
        0.71 * airborne +
        0.481 * stagger +
        0.497 * strike +
        0.242 * run +
        0.744 * snarl +
        0.083 * thud +
        0.025 * sin(t * 21)
    )
    jaw.rotation.x = 0.483 * open
    jaw.position.set(0.048 * stagger * motion.hitSide, 0.01 - 0.541 * open, 0.622 + 0.293 * open)
    throat.scale.y = 0.22 + 0.728 * sin(open)
    light(t, fury, threat, roar, flinch, dead)
    transformation(t, fury, threat * (1 - dead), open)
    for (const limb of limbs) {
      const { s, shoulder, elbow, fist, hip, knee, foot } = limb
      const step = sin(cycle) * run * s
      const attackArm = s < 0
      const swing = attackArm ? wind - strike : 0
      const pitching = attackArm ? toss : 0
      const pitchEnd = attackArm ? release : 0
      shoulder.position.set(
        s * (1.674 + 0.092 * aggression),
        2.196 + 0.165 * step + 0.125 * raise + 0.051 * breath,
        0.666 - 0.3 * step + 0.24 * thud - 0.241 * wind * s
      )
      const hand = limb.front.step(motion.step + (s < 0 ? 0.5 : 0), 0.418)
      const toes = limb.back.step(motion.step + (s > 0 ? 0.5 : 0) + 0.094, 0.386)
      const lope = (run * stride) / (1.58 * size)
      const knuckleLift = hand.lift * run
      const free = max(stand, airborne, stagger, dead, Math.abs(swing), pitchEnd, attackArm ? follow : 0)
      shoulder.rotation.set(
        -tilt * (1 - dead) -
          0.18 +
          0.72 * step +
          0.169 * roar -
          0.36 * stagger -
          2.64 * (raise + pitching) -
          1.74 * pitchEnd +
          0.6 * swing -
          0.461 * dead -
          0.655 * airborne -
          1.47 * apex -
          0.773 * dive -
          0.53 * follow,
        s * (0.136 - 0.417 * swing + 0.14 * airborne + 0.245 * pitchEnd),
        s *
          (0.328 +
            0.044 * breath +
            0.151 * step +
            0.227 * roar +
            0.073 * roar * sin(t * 5) +
            0.473 * airborne +
            0.311 * apex +
            0.133 * raise +
            0.823 * dead +
            0.461 * swing)
      )
      elbow.rotation.set(
        -0.48 -
          0.257 * step -
          0.269 * roar -
          0.68 * (raise + pitching) +
          0.484 * pitchEnd +
          0.156 * swing -
          0.653 * apex +
          0.291 * dive,
        0,
        -s * (0.432 + 0.096 * breath + 0.149 * roar + 0.29 * follow)
      )
      fist.rotation.set(
        0.35 + 0.221 * step + 0.22 * roar - 0.318 * raise + 0.39 * apex - 0.38 * dive,
        0.19 * s * airborne,
        0
      )
      plant(
        body,
        shoulder,
        elbow,
        fist,
        s * (2.084 + 0.282 * knuckleLift + 0.207 * crush) + hand.shift * lope * motion.x,
        0.682 + 0.826 * knuckleLift,
        1.742 + hand.shift * lope * motion.z + 0.554 * crush - 0.269 * coil,
        s,
        -0.71,
        1 - free
      )
      fist.rotation.x += hand.roll * run * 0.671
      if (pound > 0) beatChest(shoulder, elbow, fist, s, pound, ease(s * sin(rhythm), -0.75, 0.988))
      hip.rotation.set(
        -tilt * (1 - dead) -
          0.463 -
          0.66 * step -
          0.48 * airborne -
          1.029 * apex +
          0.36 * push -
          0.324 * crush,
        0,
        s * (0.102 + 0.219 * apex)
      )
      knee.rotation.set(
        0.834 + 0.53 * max(step, 0) + 1.152 * apex + 0.285 * airborne + 0.461 * crush - 0.622 * dead,
        0,
        0
      )
      foot.rotation.set(-0.32 - 0.45 * airborne, 0, 0)
      plant(
        body,
        hip,
        knee,
        foot,
        s * 0.946 + toes.shift * lope * motion.x,
        0.244 + 0.556 * toes.lift * run,
        -1.352 + 0.552 * stand + toes.shift * lope * motion.z,
        s * 0.23,
        1,
        1 - max(dead, airborne)
      )
      foot.rotation.x += toes.roll * run * 0.55
    }
  }
  root.userData.animate(0)
  const joints = [body, head, jaw]
  for (const limb of limbs) joints.push(limb.shoulder, limb.elbow, limb.fist, limb.hip, limb.knee, limb.foot)
  root.userData.animate = blendActions(root.userData.animate, joints, 0.126)
  return root
}
