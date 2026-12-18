// The same triangles drive physics, the map and the painted terrain.
import * as T from 'three'
import { paintedTile, randomStream } from './worldTexture.js'
import { makeLava, makeVents } from './worldLava.js'

const { sin, cos, hypot, atan2, floor, abs, min, max, PI } = Math
const clamp = (t) => max(0, min(1, t))
const smooth = (lo, hi, value) => {
  const t = clamp((value - lo) / (hi - lo))
  return t * t * (3 - 2 * t)
}

const palettes = {
  meadow: [0x83c84e, 0x57ad48, 0xacd750],
  jungle: [0x57ab46, 0x3e953b, 0x7ebf42],
  swamp: [0x679f59, 0x519055, 0x87ac51],
  desert: [0xffc26d, 0xeb9c55, 0xffdb87],
  beach: [0xffe69b, 0xffd986, 0xffeab1],
  water: [0x69ccac, 0x4eb2a7, 0x64c0ac],
  basalt: [0x5e5067, 0x363447, 0x957074],
  lava: [0xff6816, 0xff2c0e, 0xffdc3a],
}
for (const palette of Object.values(palettes)) for (const i in palette) palette[i] = new T.Color(palette[i])

export function buildLand(root, seed) {
  const rand = randomStream(seed),
    phase = () => rand() * 2 * PI
  const a = phase(),
    b = phase(),
    c = phase(),
    d = phase()
  const volcano = { x: -16 + floor(17 * rand()), z: -45 + floor(10 * rand()), y: 27 + rand() * 4 }
  const side = sin(c + b) > 0 ? 1 : -1
  const lake = { x: side * (30 + rand() * 10), z: -8 + rand() * 33 }
  const desert = { x: side * (-45 + rand() * 14), z: -7 + rand() * 37 }
  const arms = Array.from({ length: 5 }, (_, i) => (i * 2 * PI) / 5 + rand() * 0.5 + 0.12)
  // Always expose one dramatic cascade on the southern flank.
  arms[1] = Math.atan2(47 - volcano.z, -volcano.x) + 0.26 * cos(a)
  const channels = [26, 34, 50, 38, 23].map((n) => n + rand() * 5)

  function surface(x, z) {
    const angle = atan2(z, x)
    const coast =
      82 +
      5 * sin(3 * angle + a) +
      4 * cos(5 * angle + b) +
      2 * sin(9 * angle + c) +
      sin(x * 0.67 + d) * cos(z * 0.44 + a)
    const shore = coast - hypot(x, z)
    if (shore < -3) return [-3, 'water']

    const wiggle =
      sin(0.18 * x + b) * cos(0.21 * z + c) + 0.6 * cos(0.36 * z + a) + 0.28 * sin(0.72 * x + 0.39 * z + d)
    const dry = hypot(x - desert.x, (z - desert.z) * 0.87) + 2 * wiggle
    const lagoon = hypot((x - lake.x) * 0.84, z - lake.z) + wiggle
    const ridge =
      0.45 * sin(0.24 * x + c) * cos(0.17 * z + d) +
      0.55 * sin(0.086 * z + a) +
      0.65 * cos(0.1 * x - 0.09 * z + b)
    const hill = smooth(8, 38, shore) * smooth(5, 28, abs(x) + 0.28 * abs(z - 29))
    let h =
      1.55 +
      hill * (1.5 + ridge + 1.45 * sin(0.13 * x + d) * cos(z * 0.09 + b) + 4 * smooth(0.44, 1.4, ridge)) +
      0.18 * wiggle
    // Keep a broad sightline across the central plain from the south.
    h = max(0.65, h)
    let region =
      shore < 10 + 2 * wiggle
        ? 'beach'
        : dry < 26
          ? 'desert'
          : lagoon < 25
            ? 'swamp'
            : z + 8 * wiggle < -5 || abs(x) > 29
              ? 'jungle'
              : 'meadow'
    if (region === 'desert') h += 1.35 * smooth(27, 18, dry) * (0.9 + sin(0.25 * x + 0.21 * z))
    const bank = smooth(9, 19, lagoon)
    h = h * bank - 1.5 * (1 - bank)
    h = min(h, shore * 0.22 + 0.12 * wiggle + 0.06 * sin(x * 0.73 + z * 0.92))
    const vx = x - volcano.x,
      vz = z - volcano.z,
      dist = hypot(vx, vz),
      theta = atan2(vz, vx)
    const flank =
      dist + clamp((dist - 4) / 14) * (1.4 * cos(6 * theta + a) + 1.3 * sin(9 * theta + b) + wiggle)
    let melt = dist < 4.9
    for (let i = 0; i < arms.length && !melt; i++) {
      const delta = theta - arms[i] + 0.081 * sin(dist * 0.39 + i) + 0.032 * cos(dist * 0.66)
      const width = (i === 1 ? 1.82 : 1.43) + 0.28 * sin(dist * 0.7)
      if (dist < channels[i] && cos(delta) > 0 && abs(sin(delta) * dist) < width) melt = true
    }
    if (dist < 38) {
      const summit = volcano.y + 0.92 * sin(4 * theta + a) + 0.66 * cos(7 * theta + d)
      const cone = summit * (1 - smooth(1, 30, flank)) + 0.32 * wiggle
      h = max(h, cone)
      if (dist < 4.9) h = min(h, volcano.y - 4.2 + max(0, dist - 3.4) * 1.55)
      if (flank < 26 + wiggle || h > 10) region = 'basalt'
    }
    if (melt) {
      region = 'lava'
      h -= 0.045
    }
    if (h < 0) region = 'water'
    return [h, region]
  }

  const R = 98,
    S = 2 * R + 1
  const heights = new Float32Array(S * S),
    regions = []
  for (let z = -R; z <= R; z++)
    for (let x = -R; x <= R; x++) {
      const [y, type] = surface(x, z)
      heights[regions.length] = y
      regions.push(type)
    }
  // Burn a bare basalt margin, so tree roots never occupy a lava channel.
  for (let i = 0; i < regions.length; i++)
    if (regions[i] === 'lava') {
      for (let x = -2; x <= 2; x++)
        for (let z = -2; z <= 2; z++) {
          const j = i + x + z * S
          if (regions[j] !== 'water' && regions[j] !== 'lava') regions[j] = 'basalt'
        }
    }
  function height(x, z) {
    if (abs(x) >= R || abs(z) >= R) return -3
    const u = floor(x),
      v = floor(z),
      i = (v + R) * S + u + R
    const tx = x - u,
      tz = z - v
    if (tx + tz <= 1) return heights[i] * (1 - tx - tz) + heights[i + 1] * tx + heights[i + S] * tz
    return heights[i + S + 1] * (tx + tz - 1) + heights[i + S] * (1 - tx) + heights[i + 1] * (1 - tz)
  }
  function molten(i, j, k) {
    return (regions[i] === 'lava') + (regions[j] === 'lava') + (regions[k] === 'lava') >= 2
  }
  function biome(x, z) {
    if (height(x, z) < 0) return 'water'
    const type = regions[(Math.round(z) + R) * S + Math.round(x) + R]
    const u = floor(x),
      v = floor(z),
      i = (v + R) * S + u + R
    if (molten(i + 1, i + S, x - u + (z - v) <= 1 ? i : i + S + 1)) return 'lava'
    return type === 'lava' ? 'basalt' : type === 'water' ? 'beach' : type
  }

  const indices = [],
    lava = [],
    pos = [],
    rgb = [],
    uv = [],
    color = new T.Color()
  const lavaIndices = new Map(),
    sources = []
  for (let i = 0; i < heights.length; i++) {
    const x = (i % S) - R,
      z = floor(i / S) - R,
      y = heights[i]
    const type = regions[i]
    const palette = palettes[type === 'lava' ? 'basalt' : type]
    const shade =
      0.55 * sin(x * 0.3 + z * 0.13 + a) + 0.4 * cos(z * 0.37 + b) * sin(x * 0.18 + d) + rand() * 0.8 - 0.4
    color.copy(palette[0]).lerp(palette[shade < 0 ? 1 : 2], clamp(abs(shade)))
    if (type === 'basalt') {
      color.lerp(palette[1], clamp(y / 30))
      if (
        regions[i - 1] === 'lava' ||
        regions[i + 1] === 'lava' ||
        regions[i - S] === 'lava' ||
        regions[i + S] === 'lava'
      )
        color.lerp(palettes.lava[0], 0.25)
    }
    if (type === 'lava') color.lerp(palettes.lava[1], 0.38)
    if (abs(y) < 0.6 && type !== 'basalt') color.lerp(palettes.beach[1], 0.68)
    pos.push(x, y, z)
    rgb.push(color.r, color.g, color.b)
    uv.push(0.15 * x, 0.15 * z + 0.09 * y)
  }
  function magma(i) {
    if (!lavaIndices.has(i)) {
      const v = pos.length / 3
      let core = 0
      for (const offset of [-1, 1, -S, S]) if (regions[i + offset] === 'lava') core += 0.25
      const x = (i % S) - R,
        z = floor(i / S) - R
      if (core > 0.49 && rand() < 0.34) sources.push(x, heights[i], z)
      pos.push(x, heights[i], z)
      rgb.push(1, 1, 1)
      uv.push(max(0, core * 2 - 1), 0)
      lavaIndices.set(i, v)
    }
    return lavaIndices.get(i)
  }
  function triangle(i, j, k) {
    if (max(heights[i], heights[j], heights[k]) < -1.86) return
    if (molten(i, j, k)) lava.push(magma(i), magma(j), magma(k))
    else indices.push(i, j, k)
  }
  for (let i = 0; i < heights.length - S; i++)
    if (i % S < S - 1) {
      triangle(i, i + S, i + 1)
      triangle(i + 1, i + S, i + S + 1)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices.concat(lava))
  geometry.addGroup(0, indices.length, 0)
  geometry.addGroup(indices.length, lava.length, 1)
  geometry.computeVertexNormals()
  const rock = new T.MeshLambertMaterial({
    vertexColors: true,
    map: paintedTile('ground'),
    flatShading: true,
    color: new T.Color(1.11, 1.13, 1.2),
  })
  const { material: hot, updateMagma } = makeLava(volcano)
  const rise = makeVents(root, sources)
  const terrain = new T.Mesh(geometry, [rock, hot])
  terrain.receiveShadow = true
  root.add(terrain)
  // A small removable contact shadow grounds props even without shadow maps.
  // Multiplicative colors let overlapping trees be felled in any order.
  function shade(x, z, radius, strength, remove = false) {
    const att = geometry.attributes.color
    for (let a = floor(x - radius); a <= x + radius; a++)
      for (let b = floor(z - radius); b <= z + radius; b++) {
        const d2 = (a - x) ** 2 + (b - z) ** 2
        if (d2 >= radius ** 2) continue
        const i = (b + R) * S + a + R
        const v = 1 - strength * (1 - d2 / radius ** 2) ** 2
        const k = remove ? 1 / v : v
        att.setXYZ(i, att.getX(i) * k, att.getY(i) * k, att.getZ(i) * k)
      }
    att.needsUpdate = true
  }
  return {
    height,
    biome,
    volcano,
    lake,
    desert,
    shade,
    spawn: { x: 0, z: 47 },
    updateMagma(t) {
      updateMagma(t)
      rise(t)
    },
  }
}
