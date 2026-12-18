import * as T from 'three'
import { Sculpt, group, sin, cos, PI, tint, mix } from './models-mesh.js'

// +Z is the bow. The waterline is zero. All fixtures share the hull's pitch
// and roll, so the skipper can be attached directly to userData.deck.
const keel = 0x41232a,
  timber = 0x743a23,
  oak = 0xab5429,
  deckwood = 0xce803f,
  grain = 0x904528
const tar = 0x201e2d,
  iron = 0x4e5266,
  brass = 0xe89929,
  gold = 0xffd56c
const navy = 0x17314b,
  red = 0xc82f28,
  vermilion = 0xfb512c,
  rope = 0xb98448,
  ivory = 0xffedb5
const stations = [
  // distance from amidships, beam radius, gunwale height
  [-3.96, 0.96, 1.49],
  [-3.32, 1.267, 1.49],
  [-2.22, 1.416, 1.49],
  [-1.21, 1.472, 1.48],
  [-0.69, 1.511, 1.06],
  [0.42, 1.526, 1.04],
  [1.46, 1.384, 1.079],
  [2.32, 1.111, 1.094],
  [3.04, 0.826, 1.172],
  [3.71, 0.411, 1.387],
  [4.193, 0.043, 1.582],
]
const plankMaterial = () =>
  new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87, side: T.DoubleSide })
function combine(b, parent, material) {
  const m = new T.Mesh(b.geometry(), material)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
function quad(b, c, a, d, e, f) {
  const color = new T.Color(c)
  const [p, q, r, s] = [a, d, e, f].map((v) => new T.Vector3(...v))
  b.face(color, p, q, r)
  b.face(color, p, r, s)
}
function beam(b, c, from, to, radius, sides = 6) {
  b.shard(c, from, to, radius, radius, sides, 1)
}
function station(z) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      b = stations[i]
    if (z <= b[0]) {
      const f = (z - a[0]) / (b[0] - a[0])
      return [z, mix(a[1], b[1], f), mix(a[2], b[2], f)]
    }
  }
  return stations[stations.length - 1]
}

function buildHull(base, patch, trim, splinters) {
  const layers = [
    [-0.94, 0.117, keel],
    [-0.57, 0.598, 0x582a25],
    [-0.21, 0.826, timber],
    [0.036, 0.908, oak],
    [0.257, 0.961, grain],
    [0.463, 0.993, oak],
    [0.69, 1, timber],
    [0.742, 1.007, brass],
    [0.947, 1.014, navy],
    [1, 1.015, red],
  ]
  // Layer heights are measured from keel to gunwale above deck line.
  const vertex = (s, entry, i) => {
    const [z, x, y] = entry,
      [h, k] = layers[i]
    return [s * x * k, h > 0 ? h * y : h, z * (0.929 + 0.071 * k)]
  }
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      b = stations[i]
    for (const s of [-1, 1]) {
      for (let j = 1; j < layers.length; j++) {
        const missing =
          ((i === 3 || i === 6 || (i === 8 && s > 0)) && j > 2 && j < 8) || (j === 9 && i % 2 === 0)
        const model = missing ? patch : base
        const color = tint(layers[j][2], 0.84 + 0.29 * base.rand())
        const u = vertex(s, a, j - 1),
          v = vertex(s, b, j - 1),
          w = vertex(s, b, j),
          x = vertex(s, a, j)
        quad(model, color, u, v, w, x)
        if (j === 7 || j === 9) beam(trim, j === 7 ? brass : gold, x, w, 0.045, 5)
      }
      if (i === 3 || i === 6 || i === 8) {
        splinters
          .shard(timber, [s * a[1], 0.614, a[0]], [s * (a[1] + 0.11), 0.784, a[0] + 0.49], 0.099, 0.102, 4)
          .shard(oak, [s * b[1], 0.601, b[0]], [s * (b[1] - 0.061), 0.315, b[0] - 0.451], 0.089, 0.076, 4)
      }
    }
    // Broad butt joints in the planks, and a dark underdeck visible through
    // the torn-out sections before the first repair.
    quad(
      base,
      keel,
      [-a[1] * 0.96, 0.855, a[0]],
      [a[1] * 0.96, 0.855, a[0]],
      [b[1] * 0.96, 0.855, b[0]],
      [-b[1] * 0.96, 0.855, b[0]]
    )
    quad(base, keel, vertex(-1, a, 0), vertex(1, a, 0), vertex(1, b, 0), vertex(-1, b, 0))
  }
  for (const a of [stations[0], stations[stations.length - 1]]) {
    for (let i = 1; i < layers.length; i++) {
      const b = a[0] < 0 && i < 6 && i > 2 ? patch : base
      quad(b, layers[i][2], vertex(-1, a, i - 1), vertex(1, a, i - 1), vertex(1, a, i), vertex(-1, a, i))
    }
  }
  // Transom and rudder, with three brass-framed lantern windows.
  base
    .box(keel, 0, -0.039, -3.94, 0.136, 1.62, 0.443)
    .box(iron, 0, 0.224, -4.059, 0.173, 0.128, 0.342)
    .box(navy, 0, 0.956, -3.962, 1.96, 0.866, 0.167)
    .box(keel, 0, 0.995, -4.036, 1.857, 0.66, 0.082)
  for (const y of [0.594, 1.316, 1.46]) trim.box(brass, 0, y, -4.051, 2.061, 0.061, 0.163)
  for (let i = -1; i <= 1; i++) {
    const x = 0.591 * i
    trim
      .box(brass, x, 0.981, -4.092, 0.492, 0.538, 0.062)
      .box(0xffb433, x, 1.015, -4.126, 0.403, 0.377, 0.048)
      .box(gold, x, 1.072, -4.152, 0.377, 0.165, 0.022)
      .box(timber, x, 0.998, -4.173, 0.055, 0.431, 0.039)
      .box(timber, x, 0.971, -4.173, 0.43, 0.045, 0.042)
  }
  // Foredeck and raised quarterdeck. A crewman at (0,1.4,-1.75) has a
  // clear view of the sea between the wheel and the lower yard.
  for (let i = 0; i < 36; i++) {
    const za = -3.95 + i * 0.224,
      zb = za + 0.219
    const w1 = station(za)[1],
      w2 = station(zb)[1],
      y = i < 12 ? 1.4 : 1
    const b = [3, 7, 18, 19, 23, 32].includes(i) ? patch : base
    quad(b, tint(deckwood, 0.78 + 0.38 * base.rand()), [-w1, y, za], [w1, y, za], [w2, y, zb], [-w2, y, zb])
    for (let j = 0; j < 3; j++) {
      const width = Math.min(w1, w2)
      b.box(
        grain,
        (base.rand() - 0.5) * width * 1.4,
        y + 0.004,
        za + 0.025 + base.rand() * 0.16,
        0.36 * width,
        0.004,
        0.013
      )
    }
  }
  base.box(timber, 0, 1.18, -1.255, 2.902, 0.425, 0.098)
  for (let i = 0; i < 3; i++)
    patch.box(deckwood, 0, 1.054 + i * 0.137, -0.797 - i * 0.174, 1.086, 0.127, 0.214)
  // Raised bulwarks and rope railings.
  for (const s of [-1, 1]) {
    for (let i = 0; i < stations.length; i++) {
      const [z, w, y] = stations[i]
      const x = w * s
      const b = i % 3 === 1 ? base : trim
      b.box(timber, x, y + 0.132, z, 0.117, 0.684, 0.13).box(brass, x, y + 0.427, z, 0.153, 0.102, 0.162)
      if (i > 0) {
        const [prevZ, prevW, prevY] = stations[i - 1]
        beam(trim, oak, [prevW * s, prevY + 0.391, prevZ], [x, y + 0.391, z], 0.075, 5)
        beam(trim, rope, [prevW * s, prevY + 0.164, prevZ], [x, y + 0.164, z], 0.029, 4)
      }
    }
    for (const z of [-2.854, -1.801, 0.192, 1.247]) {
      const [, w, y] = station(z)
      const x = w * s
      // Port covers, brass bands and hollow gun barrels.
      trim.box(keel, x, y * 0.829, z, 0.137, 0.351, 0.425)
      beam(trim, iron, [x, y * 0.826, z], [x + 0.299 * s, y * 0.826, z], 0.146, 8)
      beam(trim, brass, [x + 0.264 * s, y * 0.826, z], [x + 0.323 * s, y * 0.826, z], 0.162, 8)
      beam(trim, tar, [x + 0.325 * s, y * 0.826, z], [x + 0.343 * s, y * 0.826, z], 0.104, 8)
    }
    for (let i = 0; i < 4; i++) {
      const z = 0.252 * i - 3.753
      base.box(timber, s * 0.763, 1.463, z, 0.35, 0.126, 0.216)
    }
  }
  beam(base, oak, [0, 1.07, 3.083], [0, 1.714, 4.964], 0.112, 7)
  for (let i = 0; i < 3; i++) {
    beam(
      trim,
      gold,
      [0, 1.572 + 0.054 * i, 4.539 + 0.158 * i],
      [0, 1.601 + 0.054 * i, 4.618 + 0.158 * i],
      0.124,
      7
    )
  }
  trim.shard(brass, [0, 1.323, 4.071], [0, 0.279, 4.222], 0.111, 0.133, 6)
}

// Wreck details are tied to repair stages. The first stage clears the
// salvage and patches holes. The next replaces the damaged rail and rudder.
function weathering(debris, gunwale) {
  const rust = 0x84321f,
    moss = 0x3a7849,
    algae = 0x79a13d
  for (const side of [-1, 1]) {
    // Ragged ribs and the two stubs of the old stern rail.
    const x = side * 0.964
    beam(gunwale, timber, [x, 0.891, -3.992], [x + side * 0.167, 1.89, -4.028], 0.098, 5)
    gunwale.shard(oak, [x + side * 0.139, 1.862, -4.014], [x + side * 0.221, 2.162, -4.077], 0.116, 0.087)
    gunwale.shard(
      timber,
      [x + side * 0.139, 1.781, -4.003],
      [side * 0.21, 1.653 - side * 0.173, -4.032],
      0.087,
      0.091,
      5
    )
    const offset = side * 0.484
    gunwale
      .box(tar, offset, 1.013, -4.094, 0.776, 0.529, 0.053)
      .box(oak, offset, 0.999, -4.133, 0.796, 0.128, 0.054, 0, 0, 0, side * 0.463)
      .box(timber, offset, 1.118, -4.16, 0.852, 0.104, 0.053, 0, 0, 0, -side * 0.211)
      .oval(rust, side * 0.714, 1.067, -4.197, 0.039, 0.039, 0.022)
    for (const length of [-2.86, -1.28, 0.32, 1.341, 2.797]) {
      const [, width, h] = station(length)
      const y = h - 0.22
      debris.shard(
        timber,
        [width * side, y, length],
        [(width + 0.197) * side, h + 0.43, length + 0.116],
        0.099,
        0.078,
        5
      )
      debris.shard(
        oak,
        [width * side, y, length],
        [(width + 0.237) * side, h + 0.35, length - 0.251],
        0.088,
        0.061,
        4
      )
      for (let i = 0; i < 4; i++) {
        const u = (width + 0.053) * side,
          v = length + i * 0.071
        const color = i % 2 ? moss : algae
        debris
          .shard(
            color,
            [u, h - 0.03, v],
            [u + side * 0.142, h - 0.333 - debris.rand() * 0.59, v + 0.11],
            0.063,
            0.092
          )
          .oval(color, u, h - 0.124, v, 0.092, 0.161, 0.129, 0, 0, 0, 4)
      }
    }
    for (let i = 0; i < 17; i++) {
      const x = side * (0.107 + debris.rand() * 0.899),
        y = 0.351 + debris.rand() * 0.474
      const r = 0.028 + debris.rand() * 0.049
      debris
        .oval(i % 4 ? 0xc5b891 : 0x8b9a6c, x, y, -4.048, r, r * 0.871, r, 0, 0, 0, 4)
        .oval(0x67514a, x, y, -4.041 - r, r * 0.48, r * 0.48, 0.014, 0, 0, 0, 4)
    }
  }
  // Weathered steps and snapped pole strewn across the quarterdeck.
  for (let i = 0; i < 7; i++) {
    const z = -3.238 + i * 0.195,
      x = debris.rand() - 0.5
    debris.box(
      i % 2 ? 0x523029 : 0x98603d,
      x,
      1.471 + i * 0.023,
      z,
      1.028 + debris.rand() * 0.689,
      0.094,
      0.198,
      0,
      0.06,
      0.296 * sin(i * 1.661),
      0.116 * cos(i * 2.14)
    )
  }
  beam(debris, keel, [-1.218, 1.464, -2.797], [0.874, 2.006, -1.993], 0.101, 6)
  for (let i = 0; i < 4; i++) {
    const p = -1.133 + i * 0.163
    debris.box(
      rope,
      p,
      1.496 + 0.041 * i,
      -2.767 + 0.064 * i,
      0.066,
      0.228,
      0.225,
      0.169,
      -0.2,
      -0.316,
      0.259
    )
  }
  // Salvage anchor still slung from the port side.
  const anchor = [-1.418, 1.256, -3.253]
  beam(gunwale, rope, [-1.121, 1.829, -4.011], anchor, 0.034, 5)
  beam(gunwale, rust, anchor, [-1.519, 0.387, -3.253], 0.059, 6)
  beam(gunwale, iron, [-1.486, 1.057, -3.489], [-1.486, 1.057, -3.021], 0.047)
  for (const s of [-1, 1]) {
    beam(gunwale, iron, [-1.519, 0.387, -3.253], [-1.527, 0.551, -3.253 + s * 0.273], 0.062)
    gunwale.shard(
      iron,
      [-1.527, 0.551, -3.253 + s * 0.273],
      [-1.528, 0.729, -3.253 + s * 0.313],
      0.099,
      0.076,
      5
    )
  }
}

function fittings(parts) {
  for (const s of [-1, 1]) {
    // Hanging lamps. Their warm cores remain readable at a distance.
    const x = s * 0.921
    parts
      .box(tar, x, 1.776, -3.94, 0.089, 0.847, 0.088)
      .box(brass, x, 2.151, -3.94, 0.264, 0.077, 0.243)
      .box(0xffcd49, x, 2.306, -3.94, 0.211, 0.267, 0.198)
      .box(0xffe596, x, 2.301, -4.042, 0.151, 0.179, 0.014)
      .box(iron, x, 2.464, -3.94, 0.288, 0.068, 0.277)
      .shard(brass, [x, 2.484, -3.94], [x, 2.667, -3.94], 0.172, 0.181, 4)
    const bx = s * 1.01
    const bz = s > 0 ? -0.28 : 1.26
    parts.shape(
      timber,
      [
        [1, 0.223, 0.223, bz, bx],
        [1.33, 0.264, 0.264, bz, bx],
        [1.64, 0.22, 0.22, bz, bx],
      ],
      9
    )
    for (const sy of [1.073, 1.502])
      parts.shape(
        iron,
        [
          [sy, 0.255, 0.255, bz, bx],
          [sy + 0.064, 0.262, 0.262, bz, bx],
        ],
        9
      )
  }
  // Inlaid brass wheel mounted ahead of the steering position.
  parts.box(keel, 0, 1.831, -1.134, 0.191, 0.94, 0.14)
  beam(parts, brass, [0, 2.201, -1.048], [0, 2.201, -1.332], 0.089, 8)
}

// The animated helm turns around its own axle, at the rider's hand height.
function helm(deck, material) {
  const wheel = new Sculpt()
  const hub = group(deck, 0, 2.201, -1.237)
  const p = (a, r, z = 0) => [r * cos(a), r * sin(a), z]
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8,
      b = a + PI / 8
    beam(wheel, oak, p(a, 0.36), p(b, 0.36), 0.051, 6)
    beam(wheel, gold, p(a, 0.329, -0.023), p(b, 0.329, -0.023), 0.021, 5)
    if (i % 2 === 0) {
      beam(wheel, brass, p(a, 0), p(a, 0.47), 0.031, 6)
      wheel.oval(0xffd778, ...p(a, 0.481), 0.054, 0.054, 0.054, 0, 0, 0, 5)
    }
  }
  wheel.oval(brass, 0, 0, -0.071, 0.126, 0.126, 0.045, 0, 0, 0, 7)
  wheel.oval(gold, 0, 0, -0.115, 0.052, 0.052, 0.016, 0, 0, 0, 6)
  combine(wheel, hub, material)
  hub.name = 'Brass helm'
  return hub
}

function cabin(deck) {
  const lights = new Sculpt()
  for (let i = -1; i <= 1; i++) {
    const x = 0.591 * i
    for (const side of [-1, 1]) {
      for (const row of [-1, 1])
        lights.box(
          row > 0 ? 0xffeb99 : 0xff9d39,
          x + side * 0.102,
          0.99 + row * 0.104,
          -4.166,
          0.144,
          0.145,
          0.018
        )
    }
  }
  for (const side of [-1, 1]) lights.box(0xffea95, side * 0.921, 2.301, -4.056, 0.14, 0.16, 0.027)
  const windows = combine(lights, deck, new T.MeshBasicMaterial({ vertexColors: true }))
  windows.castShadow = false
  return windows
}

function rigging(b, broken) {
  const shaft = [0, 1, 0.48],
    top = [0, 6.957, 0.48]
  b.shard(timber, shaft, top, 0.144, 0.144, 9, 0.41)
  for (const y of [1.134, 1.26, 3.19, 5.956, 6.116, 6.246])
    b.box(brass, 0, y, 0.48, 0.247, 0.081, 0.254, 0.288)
  beam(b, oak, [-2.319, 6.061, 0.663], [2.319, 6.061, 0.663], 0.078, 8)
  beam(b, rope, [0, 6.681, 0.48], [0, 1.708, 4.94], 0.033, 5)
  for (const s of [-1, 1]) {
    b.box(gold, s * 2.298, 6.061, 0.663, 0.113, 0.156, 0.167, 0.29)
    for (const z of [-2.365, -0.186]) {
      beam(b, rope, [s * 1.398, z < -1 ? 1.842 : 1.381, z], [0, 5.841, 0.48], 0.032, 5)
    }
    for (let i = 1; i < 9; i++) {
      const f = i / 10
      beam(
        b,
        rope,
        [s * 1.398 * (1 - f), mix(1.842, 5.841, f), mix(-2.365, 0.48, f)],
        [s * 1.398 * (1 - f), mix(1.381, 5.841, f), mix(-0.186, 0.48, f)],
        0.019,
        4
      )
    }
  }
  // Splintered mast and fallen yard, removed once rigging is repaired.
  broken
    .shard(timber, shaft, [0.327, 2.89, 0.63], 0.157, 0.142, 7, 0.81)
    .shard(oak, [0.291, 2.656, 0.616], [0.502, 3.282, 0.684], 0.118, 0.081, 4)
  beam(broken, timber, [0.344, 2.868, 0.613], [2.052, 1.009, -0.621], 0.103, 6)
  beam(broken, rope, [2.051, 1.007, -0.611], [0.063, 1.063, 2.34], 0.031, 5)
  for (let i = 0; i < 6; i++) {
    const z = 2.1 - i * 0.281
    broken.shard(i % 2 ? oak : timber, [0.909, 1.033, z], [-0.936, 1.176, z - 0.94], 0.099, 0.044, 4)
  }
}

// Both faces of the mainsail share one vertex-painted emblem. Curved cloth
// panels are driven by their distance from the fixed yard at the top.
const jolly = [
  '..................',
  '..xx..........xx..',
  '.xxxx..rrrr..xxxx.',
  '..xx.rrrrrrrr.xx..',
  '....rrrrryrrry....',
  '....yyyyyrrrrry...',
  '....xxxxxxxxxx.r..',
  '...xxxxxxxxxxxx...',
  '...xx...xx...xx...',
  '...xx...xx...xx...',
  '....xxxx..xxxx....',
  '.....xxxxxxxx.....',
  '.....x.xx.x.x.....',
  '....x........x....',
  '..xxxx......xxxx..',
  '.xxxx........xxxx.',
  '..xx..........xx..',
]
function cloth(parent, material, kind) {
  const main = kind === 'main',
    jib = kind === 'jib',
    flag = kind === 'flag'
  const nx = main ? 28 : jib ? 10 : 13,
    ny = main ? 21 : jib ? 12 : 6
  const b = new Sculpt()
  function point(i, j) {
    const u = i / nx,
      v = j / ny
    if (flag) return [0, -v * 0.51, -u * 1.431]
    if (jib) return [0, -v * 3.776, 0.046 + u * v * 3.206]
    if (!main) return [u * 1.173, -v * 0.814, -u * 0.773]
    return [(u - 0.5) * (4.368 - v * 0.811), -v * 2.642, 0]
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      let color
      if (main) {
        const pixel = jolly[j - 2]?.[i - 5]
        if (i === 0 || i === nx - 1 || j === 0 || j === ny - 1) color = red
        else if (i === 1 || i === nx - 2) color = gold
        else color = { x: ivory, r: vermilion, y: gold }[pixel] || navy
      } else if (jib) {
        color = i < 1 || j === ny - 1 ? red : i === 1 ? brass : ivory
      } else {
        if (flag && i >= nx - Math.min(j, ny - 1 - j) * 2) continue
        if (!flag && j > ny - ((i * 7) % 4) - 1) continue
        color = flag ? (j % 5 === 0 ? red : vermilion) : i % 3 ? 0x852e24 : 0x621f1d
      }
      const light = 0.88 + 0.15 * b.rand() + 0.081 * sin(i * 0.89) + 0.04 * cos(j * 1.8)
      quad(b, tint(color, light), point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1))
    }
  const m = combine(b, parent, material)
  m.castShadow = false
  if (main) m.position.set(0, 6.031, 0.684)
  else if (jib) m.position.set(0, 5.76, 1.068)
  else if (flag) m.position.set(0, 6.898, 0.459)
  else m.position.set(0.389, 2.686, 0.573)
  const position = m.geometry.attributes.position
  position.setUsage(T.DynamicDrawUsage)
  const initial = position.array.slice()
  // Cache the cloth profile so flutter never needs to recompute topology.
  const factors = []
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const factor = main
      ? sin((-y * PI) / 2.642)
      : jib
        ? sin((z * PI) / 3.61) * Math.min(1, -y * 0.46)
        : flag
          ? -z * 0.71
          : -y
    factors.push(factor)
    if (main) position.setZ(i, factor * 0.648)
    else if (jib) position.setX(i, factor * 0.429)
  }
  m.geometry.computeVertexNormals()
  m.geometry.computeBoundingSphere()
  m.geometry.boundingSphere.radius += 0.55
  return (t, speed, reef) => {
    if (!m.visible) return
    if (jib) m.scale.y = 1 - reef * 0.922
    if (jib) m.scale.z = 1 - reef * 0.814
    const wind = t * (flag ? 9.117 : 4.395) + speed
    const flutter = 0.055 + speed * 0.062
    const billow = 0.448 + 0.317 * speed + 0.059 * sin(wind * 0.68)
    const remaining = 2.642 * (1 - reef * 0.922)
    for (let i = 0; i < position.count; i++) {
      const x = initial[i * 3],
        y = initial[i * 3 + 1],
        z = initial[i * 3 + 2]
      const bend = factors[i]
      if (main) {
        // Furl the cloth around the rising spar rather than stretching the
        // painted skull. Each turn increases the rolled canvas thickness.
        const excess = Math.max(0, -y - remaining)
        const radius = 0.114 + 0.014 * excess
        const fold = excess / 0.136
        const free = Math.min(remaining, -y)
        const curve = sin((PI * free) / remaining) * (1 - 0.922 * reef)
        const z = curve * (billow + 0.078 * sin(4.79 * x + wind))
        const ripple = curve * flutter * 0.591 * sin(wind + x * 3.4)
        position.setY(i, -free - radius * sin(fold) + ripple)
        position.setZ(i, z + radius * (1 - cos(fold)))
      } else if (jib) position.setX(i, bend * (0.172 + flutter * sin(wind + z * 3.3)))
      else {
        position.setX(i, x + 0.22 * bend * sin(wind + z * 4.3))
        position.setY(i, y + 0.095 * bend * sin(wind + z * 5.313))
      }
    }
    position.needsUpdate = true
  }
}

function wake(ship) {
  const foam = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
    146
  )
  const mat = new T.Matrix4()
  const color = new T.Color()
  for (let i = 0; i < foam.count; i++) foam.setColorAt(i, color.setHex(i % 3 ? 0xcefff6 : 0x7ce6f0))
  foam.frustumCulled = false
  ship.add(foam)
  return (t, speed) => {
    foam.visible = speed > 0.027
    if (!foam.visible) return
    for (let i = 0; i < foam.count; i++) {
      const spray = i > 92
      const f = (t * (spray ? 1.534 : 0.86) + i * 0.593451) % 1
      const side = i % 2 === 0 ? 1 : -1
      const spread = sin(i * 6.818)
      const dz = spray ? 3.94 : 9.871
      const x =
        side * (0.731 + Math.min(1, f * dz * 0.32) * 0.858 + f * (0.877 + 0.769 * spread) + 0.18 * sin(i + t))
      const z = 3.036 - f * dz * (0.659 + speed * 0.541) + 0.35 * spread
      const w = (0.128 + 0.158 * cos(f * 1.79)) * (0.643 + 0.37 * spread * spread) * speed
      const height = spray ? Math.sin(f * PI) * (0.431 + 0.29 * spread) * speed : 0
      mat
        .makeScale(w + 0.042, spray ? w : 0.059, w * (spray ? 1.19 : 2.27) + 0.037)
        .setPosition(x, 0.087 + height + 0.047 * speed * sin(i * 1.456 + t * 4), z)
      foam.setMatrixAt(i, mat)
    }
    foam.instanceMatrix.needsUpdate = true
  }
}

export function createShip() {
  const ship = group(),
    deck = group(ship),
    sails = group(deck)
  ship.name = 'The Hundredth Man'
  const material = plankMaterial()
  const canvas = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
  })
  const base = new Sculpt(),
    patch = new Sculpt(),
    trim = new Sculpt(),
    splinters = new Sculpt(),
    rig = new Sculpt(),
    wreck = new Sculpt()
  const damaged = new Sculpt()
  weathering(splinters, damaged)
  buildHull(base, patch, trim, splinters)
  fittings(trim)
  rigging(rig, wreck)
  combine(base, deck, material)
  const boards = combine(patch, deck, material),
    rails = combine(trim, deck, material),
    mast = combine(rig, deck, material)
  const debris = combine(damaged, deck, material)
  const broken = combine(splinters, deck, material),
    fallen = combine(wreck, deck, material)
  const main = cloth(sails, canvas, 'main'),
    jib = cloth(sails, canvas, 'jib')
  const flag = cloth(sails, canvas, 'flag'),
    rag = cloth(fallen, canvas, 'rag')
  const spar = new Sculpt()
  beam(spar, timber, [-1.978, 0, 0], [1.978, 0, 0], 0.071, 8)
  for (const s of [-1, 1]) spar.box(brass, 1.951 * s, 0, 0, 0.113, 0.155, 0.168, 0.24)
  const yard = combine(spar, sails, material)
  const foam = wake(ship)
  const wheel = helm(deck, material)
  const lamps = cabin(deck)
  let repaired = 1,
    reef = 0
  function repair(progress) {
    repaired = T.MathUtils.clamp(progress, 0, 1)
    boards.visible = repaired >= 0.25
    broken.visible = !boards.visible
    rails.visible = wheel.visible = lamps.visible = repaired >= 0.5
    debris.visible = !rails.visible
    material.color.setRGB(0.48 + 0.52 * repaired, 0.55 + 0.45 * repaired, 0.62 + 0.38 * repaired)
    mast.visible = repaired >= 0.75
    fallen.visible = !mast.visible
    sails.visible = repaired >= 1
  }
  function animate(t, velocity = 0, steer = 0, boost = 0) {
    const speed = T.MathUtils.clamp(velocity, 0, 1)
    deck.rotation.set(
      0.026 * cos(t * 1.679) - 0.031 * speed,
      0,
      (1 - repaired) * 0.264 + 0.039 * sin(t * 1.29)
    )
    deck.position.y = 0.057 * sin(t * 2.181) - 0.314 * (1 - repaired)
    if (sails.visible) {
      yard.scale.x = 1 + 0.215 * reef
      yard.position.set(0, 3.334 + reef * 2.436, 0.727)
      main(t, speed, reef)
      jib(t, speed, reef)
      flag(t, speed, reef)
    }
    if (fallen.visible) rag(t, 0, 0)
    if (wheel.visible) wheel.rotation.z = steer * 1.43 + speed * 0.048 * sin(t * 4)
    deck.rotation.z -= 0.14 * steer
    deck.rotation.x -= 0.071 * boost
    foam(t, speed)
  }
  function reefSails(amount) {
    reef = T.MathUtils.clamp(amount, 0, 1)
  }
  ship.userData = { deck, sails, canvas, animate, repair, reef: reefSails }
  repair(1)
  animate(0)
  return ship
}
