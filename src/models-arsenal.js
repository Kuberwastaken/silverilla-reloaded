import * as T from 'three'
import { Sculpt, group, sin, cos, PI, tint, mesh } from './models-mesh.js'

const gold = 0xffbb47,
  sun = 0xffeeb1,
  bronze = 0x994a2b,
  iron = 0x495572
const leather = 0x713722,
  walnut = 0x884025,
  grain = 0xce7833,
  ivory = 0xf4ca8b
const obsidian = 0x21163f,
  violet = 0x7146bd,
  ice = 0x65f4ff,
  flare = 0xff7848
const alloy = 0x8c98ac,
  polished = 0xeaf7fa

function wrappedGrip(b, kind) {
  const enchanted = kind.startsWith('enchanted')
  const metal = kind === 'ironSword' || enchanted
  b.box(enchanted ? obsidian : leather, 0, -0.014, 0, 0.086, 0.434, 0.088, 0.44)
    .box(metal ? gold : woodEnd(kind), 0, -0.209, 0, 0.124, 0.097, 0.127, 0.54)
    .box(metal ? bronze : leather, 0, 0.151, 0, 0.108, 0.048, 0.119, 0.41)
  for (let i = 0; i < 6; i++) {
    const color = i % 2 ? (enchanted ? violet : bronze) : enchanted ? obsidian : leather
    b.box(color, 0, -0.149 + i * 0.054, 0, 0.102, 0.037, 0.101, 0.32, 0.249)
  }
  if (metal) b.oval(polished, 0, -0.256, 0, 0.036, 0.024, 0.041)
}
function woodEnd(kind) {
  return kind === 'woodSword' ? grain : alloy
}

export function sword(kind) {
  const b = new Sculpt()
  wrappedGrip(b, kind)
  const wood = kind === 'woodSword',
    stone = kind === 'stoneSword',
    magic = kind === 'enchantedSword'
  if (wood) {
    // Tapered heartwood with a carved edge and splits running through the grain.
    b.box(walnut, 0, 0.181, 0, 0.123, 0.115, 0.451, 0.386)
      .box(0xe1964b, 0, 0.225, 0, 0.117, 0.046, 0.436, 0.271)
      .shape(
        grain,
        [
          [0.207, 0.061, 0.074],
          [0.336, 0.051, 0.131],
          [0.928, 0.047, 0.119],
          [1.043, 0.013, 0.004],
        ],
        7
      )
    for (const s of [-1, 1]) {
      b.shard(0xf3ad59, [0, 0.313, s * 0.119], [0, 0.979, s * 0.082], 0.031, 0.033, 5, 0.63).box(
        ivory,
        0,
        0.186,
        s * 0.132,
        0.131,
        0.122,
        0.038,
        0.211,
        -0.163 * s
      )
    }
    for (let i = 0; i < 13; i++) {
      const z = (b.rand() - 0.5) * 0.179,
        y = 0.313 + b.rand() * 0.491
      b.shard(
        i % 3 ? walnut : ivory,
        [-0.047, y, z],
        [-0.046, y + 0.077 + b.rand() * 0.16, z + 0.014],
        0.004,
        0.009
      )
    }
  } else if (stone) {
    b.box(walnut, 0, 0.187, 0, 0.116, 0.12, 0.393, 0.311).shape(
      0x585876,
      [
        [0.222, 0.031, 0.063],
        [0.31, 0.068, 0.119],
        [0.742, 0.067, 0.171],
        [0.958, 0.041, 0.108],
        [1.137, 0.005, 0.014],
      ],
      7,
      null,
      0.34
    )
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const y = 0.319 + i * 0.077,
          edge = 0.105 + 0.044 * sin((PI * i) / 8)
        b.shard(
          i % 2 ? 0x999da9 : 0xbfc4c1,
          [0, y, s * edge],
          [0, y + 0.125, s * (edge + (i > 5 ? -0.071 : 0.016))],
          0.034,
          0.045,
          5
        )
      }
      b.box(ivory, 0, 0.267, 0, 0.131, 0.047, 0.264, 0.197, s * 0.43)
      b.shard(0x93a1b2, [-0.052, 0.684, s * 0.077], [-0.071, 0.509, -s * 0.025], 0.009)
    }
  } else {
    b.box(magic ? obsidian : iron, 0, 0.193, 0, 0.122, 0.098, 0.477, 0.382)
      .box(gold, 0, 0.229, 0, 0.128, 0.039, 0.436, 0.29)
      .box(magic ? violet : bronze, 0, 0.227, 0, 0.153, 0.162, 0.167, 0.242, 0.771)
      .box(magic ? 0x9d5dff : 0x3ecbb7, 0, 0.227, 0, 0.173, 0.104, 0.103, 0.221, 0.771)
      .shape(
        magic ? obsidian : alloy,
        [
          [0.242, 0.047, 0.087],
          [0.344, 0.054, 0.135],
          [0.457, 0.046, 0.102],
          [1.123, 0.033, 0.082],
          [1.332, 0.006, 0.003],
        ],
        8
      )
      .shard(magic ? violet : iron, [0, 0.345, 0], [0, 1.154, 0], 0.061, 0.035, 6)
    for (const s of [-1, 1]) {
      const c = magic ? violet : polished
      b.shard(c, [0, 0.327, 0.114 * s], [0, 0.451, s * 0.097], 0.036, 0.04, 5, 0.68)
        .shard(c, [0, 0.441, s * 0.099], [0, 1.124, s * 0.084], 0.017, 0.022, 6, 0.73)
        .shard(c, [0, 1.11, s * 0.085], [0, 1.343, 0], 0.017, 0.018, 6)
        .shard(gold, [0, 0.201, s * 0.193], [0, magic ? 0.377 : 0.27, s * 0.281], 0.067, 0.056, 6, 0.323)
        .oval(sun, 0, 0.206, s * 0.203, 0.068, 0.041, 0.052)
      if (magic) b.shard(obsidian, [0, 0.205, s * 0.199], [0, 0.446, s * 0.301], 0.059, 0.037)
    }
  }
  return b.geometry()
}

export function pick() {
  const b = new Sculpt()
  b.shape(
    grain,
    [
      [-0.286, 0.053, 0.054],
      [0.267, 0.041, 0.048],
      [0.605, 0.053, 0.068],
      [0.699, 0.039, 0.048],
    ],
    7
  )
    .box(iron, 0, 0.598, 0, 0.157, 0.157, 0.186, 0.282)
    .box(alloy, 0, 0.612, 0, 0.173, 0.096, 0.116, 0.38)
  for (let i = 0; i < 6; i++)
    b.box(i % 2 ? leather : bronze, 0, -0.147 + i * 0.067, 0, 0.105, 0.051, 0.112, 0.343, -0.23)
  for (const s of [-1, 1]) {
    b.shard(iron, [0, 0.596, s * 0.042], [0, 0.541, s * 0.288], 0.074, 0.057, 7, 0.74)
      .shard(alloy, [0, 0.541, s * 0.261], [0, 0.404, s * 0.466], 0.056, 0.044, 7, 0.31)
      .shard(polished, [0, 0.446, s * 0.407], [0, 0.376, s * 0.503], 0.029, 0.022, 6)
      .box(ivory, 0, 0.429, 0, 0.112, 0.063, 0.134, 0.329, 0.382 * s)
  }
  return b.geometry()
}

export function cursedAxe() {
  const b = new Sculpt()
  wrappedGrip(b, 'enchantedAxe')
  b.box(obsidian, 0, 0.482, 0, 0.103, 0.711, 0.111, 0.326)
    .box(violet, 0, 0.638, 0, 0.153, 0.182, 0.164, 0.287)
    .shard(gold, [0, 0.744, 0], [0, 0.968, 0], 0.106, 0.094, 6)
  for (const s of [-1, 1]) {
    b.shard(obsidian, [0, 0.649, s * 0.05], [0, 0.616, s * 0.346], 0.071, 0.092, 8, 1.17)
    b.shape(
      violet,
      [
        [0.274, 0.006, 0.004, s * 0.39],
        [0.496, 0.063, 0.084, s * 0.323],
        [0.644, 0.078, 0.129, s * 0.29],
        [0.807, 0.052, 0.074, s * 0.321],
        [0.962, 0.003, 0.004, s * 0.386],
      ],
      7
    )
      .shard(gold, [0, 0.641, s * 0.087], [0, 0.849, s * 0.332], 0.071, 0.059, 6)
      .box(gold, 0, 0.634, 0, 0.187, 0.123, 0.123, 0.246, 0.791)
  }
  for (let i = 0; i < 5; i++)
    b.box(i % 2 ? violet : gold, 0, 0.211 + i * 0.053, 0, 0.12, 0.033, 0.134, 0.312, 0.21)
  return b.geometry()
}

export function arrow() {
  const b = new Sculpt()
  b.box(grain, 0, -0.034, 0, 0.024, 0.793, 0.024)
    .shard(polished, [0, 0.353, 0], [0, 0.493, 0], 0.034, 0.055)
    .box(iron, 0, 0.349, 0, 0.032, 0.045, 0.034)
  for (const s of [-1, 1]) b.shard(0xcb4034, [0, -0.401, s * 0.022], [0, -0.227, 0], 0.008, 0.031)
  return b.geometry()
}

export function bow(magic) {
  const b = new Sculpt()
  wrappedGrip(b, magic ? 'enchantedBow' : 'bow')
  for (const s of [-1, 1]) {
    b.shard(magic ? violet : walnut, [0, s * 0.102, 0], [0, s * 0.379, 0.048], 0.06, 0.042, 7, 0.836)
      .shard(magic ? obsidian : grain, [0, s * 0.353, 0.038], [0, s * 0.657, 0.212], 0.047, 0.039, 7, 0.722)
      .shard(magic ? violet : walnut, [0, s * 0.643, 0.206], [0, s * 0.773, 0.183], 0.033, 0.035, 6, 0.52)
      .box(magic ? gold : ivory, 0, s * 0.36, 0.042, 0.111, 0.043, 0.106, 0.281, s * 0.49)
      .box(magic ? gold : ivory, 0, s * 0.696, 0.207, 0.089, 0.046, 0.078, 0.291, -s * 0.159)
      .box(magic ? gold : leather, 0, s * 0.741, 0.185, 0.075, 0.038, 0.068, 0.373, s * 0.196)
    for (let i = 0; i < 3; i++)
      b.box(
        magic ? bronze : ivory,
        0,
        s * (0.179 + i * 0.041),
        0.014 + i * 0.007,
        0.118,
        0.024,
        0.127,
        0.355,
        s * 0.19
      )
    if (magic) b.shard(gold, [0, s * 0.381, 0.041], [0, s * 0.528, -0.089], 0.054, 0.074)
  }
  return b.geometry()
}

// Both string halves meet exactly at the arrow nock for any draw amount.
export function stringBow(g, shaft, magic) {
  const line = new Sculpt().box(magic ? ice : ivory, 0, 0.5, 0, 0.008, 1, 0.008).geometry()
  const cords = [mesh(g, line), mesh(g, line)]
  const nock = group(g)
  nock.name = 'nock'
  nock.add(shaft)
  shaft.rotation.x = -PI / 2
  shaft.position.y = 0.012
  shaft.position.z = -0.425
  return (t, draw = 0, released = false) => {
    const z = 0.187 + 0.329 * draw
    nock.position.set(-0.048, 0.086, z)
    nock.visible = !released
    for (let i = 0; i < 2; i++) {
      const end = (i === 0 ? 0.743 : -0.743) - 0.086
      const dx = 0.048,
        dz = 0.187 - z
      const m = cords[i]
      m.position.copy(nock.position)
      m.scale.y = Math.hypot(dx, end, dz)
      m.quaternion.setFromUnitVectors(axis, direction.set(dx, end, dz).normalize())
    }
  }
}
const axis = new T.Vector3(0, 1, 0),
  direction = new T.Vector3()

export function enchant(g, kind) {
  const b = new Sculpt()
  const isAxe = kind === 'enchantedAxe'
  const glow = kind === 'enchantedSword' ? flare : ice
  for (const s of [-1, 1]) {
    if (isAxe) {
      b.shard(glow, [0, 0.644, s * 0.396], [0, 0.256, s * 0.398], 0.021, 0.028, 6)
        .shard(glow, [0, 0.634, s * 0.396], [0, 0.985, s * 0.382], 0.021, 0.028, 6)
        .box(glow, 0, 0.634, 0, 0.194, 0.081, 0.082, 0.314, 0.78)
    } else if (kind === 'enchantedSword') {
      b.shard(glow, [0, 0.425, s * 0.102], [0, 1.114, s * 0.082], 0.016, 0.013, 6, 0.671)
        .shard(glow, [0, 1.113, s * 0.082], [0, 1.351, 0], 0.014, 0.011, 6)
        .box(glow, 0, 0.225, 0, 0.177, 0.067, 0.067, 0.243, 0.777)
      for (let i = 0; i < 5; i++)
        b.box(glow, -0.062 + i * 0.005, 0.449 + 0.107 * i, 0.018 * s, 0.008, 0.067, 0.014, 0, -s * 0.592)
    } else {
      b.shard(ice, [-0.036, s * 0.36, 0.071], [-0.024, s * 0.649, 0.244], 0.017, 0.022, 6, 0.588).shard(
        ice,
        [0, s * 0.376, 0.032],
        [0, s * 0.563, -0.14],
        0.025,
        0.043,
        6
      )
    }
  }
  const marks = new T.Mesh(b.geometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true }))
  g.add(marks)
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.013),
    new T.MeshBasicMaterial({ color: glow }),
    12
  )
  sparks.frustumCulled = false
  g.add(sparks)
  const matrix = new T.Matrix4()
  return (t) => {
    marks.material.opacity = 0.72 + 0.27 * sin(t * 5)
    for (let i = 0; i < 12; i++) {
      const age = (t * 0.93 + i * 0.414) % 1,
        r = 0.09 + age * 0.13,
        theta = i * 8.831 + t * 2.9
      const scale = sin(PI * age)
      const y = (isAxe ? 0.388 : 0.216) + (isAxe ? 0.468 : 0.87) * age
      matrix.makeScale(scale, scale * 1.48, scale).setPosition(cos(theta) * r, y, r * sin(theta))
      sparks.setMatrixAt(i, matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
}
