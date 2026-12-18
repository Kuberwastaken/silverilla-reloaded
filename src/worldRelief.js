// A seed selects the geography before any terrain samples are produced. All
// landmarks are defined in the height field, so their ledges are traversable.
const { sin, cos, min, max, hypot, abs, floor, round, atan2, PI } = Math
const clamp = (t) => max(0, min(1, t))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t
const tau = PI * 2

export function relief(rand) {
  const between = (a, b) => mix(a, b, rand())
  const phase = () => tau * rand()
  const a = phase(),
    b = phase(),
    c = phase(),
    d = phase()
  const n1 = 2 + floor(rand() * 3),
    n2 = 5 + floor(rand() * 4)
  const side = rand() > 0.5 ? 1 : -1
  const spawn = { x: round(between(-37, 37)), z: round(between(71, 85)) }
  const bossSpawn = { x: round(between(-39, 39)), z: round(between(-53, -39)) }
  const spawnLevel = between(6, 11)
  const bossLevel = between(3.4, 6)
  const volcano = {
    x: round(bossSpawn.x + between(-51, -27)),
    z: round(bossSpawn.z - between(43, 54)),
    y: between(70, 90),
  }
  // Keep the vent inside a full coastal apron even on deeply scalloped seeds.
  volcano.x = max(-53, min(53, volcano.x))
  volcano.z = max(-94, volcano.z)
  if (hypot(volcano.x - bossSpawn.x, volcano.z - bossSpawn.z) < 39) volcano.x += bossSpawn.x < 0 ? 24 : -24
  const ridgeZ = round(between(2, 13))
  const ridgeX = round(mix(spawn.x, bossSpawn.x, (ridgeZ - spawn.z) / (bossSpawn.z - spawn.z)))
  const fall = { x: ridgeX, z: ridgeZ, y: between(36, 49), width: between(8, 13) }
  const lake = { x: ridgeX, z: ridgeZ + 15, r: between(11.5, 15) }
  const desert = { x: round(side * between(61, 87)), z: round(between(-29, 43)), r: between(32, 46) }
  const karst = { x: -side * between(59, 82), z: between(-7, 38) }
  const riverDir = spawn.x > lake.x ? -1 : 1
  const riverWidth = between(3.1, 5.3)
  const course = (z) =>
    lake.x + riverDir * (0.74 * (z - lake.z) + 9 * sin(0.092 * (z - lake.z)) + 0.95 * sin(0.39 * z + b))
  const arms = Array.from({ length: 5 }, (_, i) => (i * tau) / 5 + rand() * 0.5 + 0.12)
  arms[1] = atan2(bossSpawn.z - volcano.z, bossSpawn.x - volcano.x) + 0.24 * cos(a)
  const channels = [39, 35, 49, 41, 37].map((n) => n + rand() * 6)
  // Hills are built in clusters. Each can become a red sandstone mesa, a
  // limestone spire with a forested cap, or a lower summit overlooking the sea.
  const peaks = []
  function peak(x, z, w, h, kind) {
    const radius = w * 1.45
    peaks.push({ x, z, w, h, kind, radius })
  }
  for (let i = 0; i < 14; i++) {
    const angle = phase(),
      r = between(6, 36)
    peak(karst.x + cos(angle) * r, karst.z + sin(angle) * r, between(8, 17), between(35, 70), 'karst')
  }
  for (let i = 0; i < 11; i++) {
    const angle = phase(),
      r = between(9, desert.r - 3)
    peak(desert.x + cos(angle) * r, desert.z + sin(angle) * r, between(7, 17), between(17, 38), 'mesa')
  }
  for (let i = 0; i < 15; i++) {
    const angle = phase(),
      r = between(65, 115)
    peak(cos(angle) * r, sin(angle) * r, between(11, 24), between(14, 33), 'hill')
  }
  for (const dir of [-1, 1]) {
    peak(
      fall.x + dir * between(13, 23),
      fall.z - between(3, 12),
      between(11, 18),
      fall.y + between(-4, 16),
      'karst'
    )
  }
  // Bin the terrain generators once; sampling a cell only needs its neighbours.
  const bins = new Map()
  const hash = (x, z) => floor(x / 16) + 32 * floor(z / 16)
  for (const p of peaks) {
    for (let i = floor((p.x - p.radius) / 16); i <= (p.x + p.radius) / 16; i++) {
      for (let j = floor((p.z - p.radius) / 16); j <= (p.z + p.radius) / 16; j++) {
        const key = i + j * 32
        if (!bins.has(key)) bins.set(key, [])
        bins.get(key).push(p)
      }
    }
  }

  function surface(x, z) {
    const r = hypot(x, z),
      angle = atan2(z, x)
    if (r > 145) return [-3, 'water']
    const coast =
      125 +
      10 * sin(n1 * angle + a) +
      7 * cos(n2 * angle + b) +
      4 * sin(11 * angle + c) +
      2 * cos(15 * angle + d) +
      sin(x * 0.7) * cos(z * 0.62)
    const dist = hypot(x - volcano.x, z - volcano.z)
    const shore = max(min(140, coast) - r, min(140 - r, 25 - dist))
    if (shore < -4) return [-3, 'water']
    const wiggle =
      sin(0.18 * x + b) * cos(0.21 * z + c) + 0.6 * cos(0.36 * z + a) + 0.28 * sin(0.72 * x + 0.39 * z + d)
    const ripple = cos(0.085 * x + a) * sin(0.071 * z + c) + 0.46 * sin(0.145 * x - 0.12 * z + d)
    const dry = hypot(x - desert.x, 0.89 * (z - desert.z)) + 2 * wiggle + 4 * ripple
    const lagX = x - lake.x,
      lagZ = z - lake.z
    const pool = hypot(lagX * 0.77, lagZ) + wiggle * 0.85 - lake.r
    const stream = max(abs(x - course(z)) - riverWidth + wiggle * 0.5, -lagZ)
    const wet = min(pool, stream)
    const slope = smooth(7, 33, shore)
    let h =
      1.45 +
      slope * (3.55 + 2.43 * ripple + 1.77 * sin(0.084 * z + b) + 1.3 * cos(0.065 * x + d)) +
      0.24 * wiggle
    h = max(0.76, h)
    let region =
      shore < 10 + 2 * wiggle
        ? 'beach'
        : dry < desert.r
          ? 'desert'
          : wet < 13
            ? 'swamp'
            : sin(x * 0.066 + a) + cos(z * 0.061 + c) + ripple > 0.08
              ? 'jungle'
              : 'meadow'
    if (region === 'desert') h += 1.52 * smooth(desert.r, desert.r - 11, dry) * (1 + sin(0.23 * x + 0.21 * z))
    const local = bins.get(hash(x, z))
    if (local)
      for (const p of local) {
        const distance = hypot(x - p.x, z - p.z) + 0.68 * wiggle
        if (distance > p.radius) continue
        const k = distance / p.w
        if (p.kind === 'hill') h = max(h, p.h * smooth(1.43, 0, k) + 0.49 * wiggle)
        else {
          const table = p.kind === 'mesa'
          const mesa = p.h * (0.68 * smooth(1.02, table ? 0.66 : 0.28, k) + 0.32 * smooth(1.34, 0.86, k))
          h = max(h, mesa + 0.42 * wiggle)
        }
      }
    const canyon = x - desert.x - 8 * sin(z * 0.093 + c) - 3 * sin(z * 0.16 + a)
    const cut = smooth(13, 4, abs(canyon) + 0.51 * wiggle) * smooth(desert.r + 9, desert.r - 12, dry)
    h = mix(h, 1.6 + 0.42 * wiggle, cut)
    // Draw the lake and its meandering outlet below sea level.
    h = mix(-1.58 + 0.15 * wiggle, h, smooth(-3.7, 8.5, wet))
    const dx = x - fall.x,
      dz = z - fall.z
    const shelf = smooth(28, 8, abs(dx) + 2 * wiggle) * smooth(-24, -7, dz)
    let face = smooth(6, 0, dz + 1.37 * wiggle)
    let shelfHeight = fall.y + 1.11 * wiggle
    if (abs(dx) < fall.width * 0.78) {
      const opening = smooth(fall.width * 0.77, fall.width * 0.5, abs(dx))
      face = mix(face, smooth(5, 0, dz), opening)
      shelfHeight = mix(shelfHeight, fall.y, opening)
    }
    if (shelf * face > 0.001) h = max(h, shelfHeight * shelf * face)
    if (dz >= 4 && dz <= 12 && abs(dx) < fall.width)
      h = mix(h, -1.58, smooth(4, 6, dz) * smooth(fall.width, fall.width * 0.66, abs(dx)))
    if (dz >= -9 && dz <= 8 && abs(dx) < fall.width * 0.8) {
      const path =
        smooth(fall.width * 0.8, fall.width * 0.54, abs(dx)) * smooth(-9, -5, dz) * smooth(8, 6, dz)
      h = mix(h, fall.y * smooth(5, 0, dz) - smooth(4, 6, dz) * 1.58, path)
      region = 'swamp'
    }
    // The randomly positioned southern overlook retains a downhill view of
    // the waterfall. This also leaves two free approaches around the ridge.
    const u = clamp((z - lake.z) / (spawn.z - lake.z))
    const lane = abs(x - mix(lake.x, spawn.x, u))
    if (z >= lake.z) h = mix(h, min(h, 1.5 + u * spawnLevel + 0.49 * ripple), smooth(21, 8, lane))
    const vx = x - volcano.x,
      vz = z - volcano.z,
      theta = atan2(vz, vx)
    let melt = dist < 6.1
    if (dist < 59) {
      const flank =
        dist + clamp((dist - 5) / 19) * (2.46 * cos(6 * theta + a) + 1.97 * sin(9 * theta + b) + wiggle)
      for (let i = 0; i < arms.length && !melt; i++) {
        const delta = theta - arms[i] + 0.081 * sin(dist * 0.31 + i) + 0.032 * cos(dist * 0.66)
        const width = (i === 1 ? 2.26 : 1.75) + 0.35 * sin(dist * 0.7)
        if (dist < channels[i] && cos(delta) > 0 && abs(sin(delta) * dist) < width) melt = true
      }
      const summit = volcano.y + 1.63 * sin(4 * theta + a) + 0.91 * cos(7 * theta + d)
      h = max(h, summit * (1 - smooth(1, 47, flank)) + 0.47 * wiggle)
      if (dist < 6.1) h = min(h, volcano.y - 5.2 + max(0, dist - 4) * 1.65)
      if (flank < 42 + wiggle || h > 13) region = 'basalt'
    }
    h = min(h, shore * 0.24 + 0.15 * wiggle + 0.08 * sin(x * 0.73 + z * 0.92) + smooth(7, 18, shore) * 92)
    const playerDist = hypot(x - spawn.x, z - spawn.z)
    const bossDist = hypot(x - bossSpawn.x, z - bossSpawn.z)
    if (playerDist < 19) {
      h = mix(spawnLevel + 0.14 * wiggle, h, smooth(9, 19, playerDist))
      if (playerDist < 13) region = 'meadow'
    }
    if (bossDist < 28) {
      h = mix(bossLevel + 0.16 * wiggle, h, smooth(15, 28, bossDist))
      if (bossDist < 20) region = 'meadow'
      if (bossDist < 22) melt = false
    }
    if (melt) {
      region = 'lava'
      h -= 0.045
    }
    if (h < 0) region = 'water'
    return [h, region]
  }
  return { a, b, d, spawn, bossSpawn, volcano, lake, desert, fall, karst, peaks, surface }
}
