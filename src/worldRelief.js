// Place the coast, camp, den and drainage network before sampling the land.
// Angles below are clockwise from +Z. Local coordinates run along each feature
// so a river, canyon or shoreline can face any direction on the compass.
import { hydrology } from './worldHydrology.js'
const { sin, cos, min, max, hypot, abs, floor, round, atan2, PI } = Math
const clamp = (t) => max(0, min(1, t))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t
const tau = PI * 2
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const polar = (angle, r) => ({ x: round(sin(angle) * r), z: round(cos(angle) * r) })
const toward = (a, b) => atan2(a.x - b.x, a.z - b.z)

export function relief(rand) {
  const between = (a, b) => mix(a, b, rand())
  const phase = () => tau * rand()
  const pick = (list) => list[floor(rand() * list.length)]
  const sign = () => (rand() < 0.5 ? -1 : 1)
  const region = pick(['beach', 'desert', 'swamp', 'jungle', 'basalt', 'meadow'])
  const coastCamp = region === 'beach',
    dunes = region === 'desert',
    marsh = region === 'swamp',
    cliff = region === 'basalt'
  const a = phase(),
    b = phase(),
    c = phase(),
    d = phase()
  const bearing = phase(),
    hand = sign()
  const range = coastCamp ? between(104, 119) : between(68, 91)
  const spawn = polar(bearing, range)
  const bossSpawn = polar(bearing + PI + between(-0.62, 0.62), between(49, 69))
  const spawnLevel = coastCamp
    ? 1.2
    : marsh
      ? 1.15
      : dunes
        ? between(3, 6)
        : cliff
          ? between(12, 17)
          : between(4.2, 9.6)
  const bossLevel = between(3.5, 6)
  const landingAngle = bearing + hand * between(0.48, 0.63)
  const wreck = { ...polar(landingAngle, between(114, 122)) }
  wreck.yaw = atan2(wreck.x, wreck.z)
  wreck.dryRadius = 30
  const wx = sin(wreck.yaw),
    wz = cos(wreck.yaw)
  const pathLength = distance(spawn, wreck)
  const pathX = (wreck.x - spawn.x) / pathLength,
    pathZ = (wreck.z - spawn.z) / pathLength
  function trail(x, z) {
    const along = (x - spawn.x) * pathX + (z - spawn.z) * pathZ
    const across = (x - spawn.x) * pathZ - (z - spawn.z) * pathX
    return hypot(across, along - clamp(along / pathLength) * pathLength)
  }
  const fraction = between(0.47, 0.61)
  const ridge = {
    x: round(mix(spawn.x, bossSpawn.x, fraction)),
    z: round(mix(spawn.z, bossSpawn.z, fraction)),
    y: between(21, 33),
    w: between(19, 29),
    axis: phase(),
  }
  // Choose from several valid watersheds. Penalise conflicts rather than
  // consuming an unbounded number of random draws on crowded islands.
  function district(score, r0 = 32, r1 = 95) {
    let best = -Infinity,
      site
    for (let i = 0; i < 72; i++) {
      const p = polar(phase(), between(r0, r1))
      const q = score(p) + rand() * 8
      if (q > best) {
        best = q
        site = p
      }
    }
    return site
  }
  const volcano = district(
    (p) =>
      min(distance(p, bossSpawn) - 59, trail(p.x, p.z) - 61, distance(p, ridge) - 29, 103 - hypot(p.x, p.z)) +
      (cliff ? 0 : min(15, distance(p, spawn) * 0.09)),
    37,
    97
  )
  volcano.y = between(62, 94)
  volcano.radius = between(34, 52)
  volcano.rim = between(4.4, 8.1)
  const arms = Array.from({ length: pick([3, 4, 5, 6, 7]) }, () => phase())
  arms[0] = atan2(bossSpawn.z - volcano.z, bossSpawn.x - volcano.x) + 0.22 * cos(a)
  const channels = arms.map(() => volcano.radius * between(0.77, 1.14))
  const ax = between(0.78, 1.18),
    az = between(0.84, 1.14),
    rough = between(0.5, 1.7)
  const basin = district(
    (p) =>
      min(
        distance(p, bossSpawn) - 45,
        distance(p, volcano) - 59,
        distance(p, ridge) - 32,
        trail(p.x, p.z) - 32,
        100 - hypot(p.x, p.z)
      ),
    30,
    75
  )
  const lake = { ...basin, r: between(10, 20), axis: phase() }
  const water = hydrology(rand, { lake, district, spawn, bossSpawn, trail, volcano, ridge })
  const { age, humidity, lakes, rivers } = water
  // Falls are optional. A spring can drain into the lake from any of the
  // four rock faces, using grid-aligned ledges to keep water flush with land.
  let fall = null
  if (rand() < 0.4) {
    const i = floor(rand() * 4)
    for (let j = 0; j < 4; j++) {
      const dir = polar(((i + j) * PI) / 2, 1)
      const f = { x: lake.x - 15 * dir.x, z: lake.z - 15 * dir.z, dx: dir.x, dz: dir.z }
      if (min(distance(f, bossSpawn), distance(f, volcano), trail(f.x, f.z), distance(f, ridge)) < 32)
        continue
      fall = { ...f, y: between(25, 52), width: between(5, 14) }
      break
    }
  }
  const desert = dunes
    ? { ...spawn }
    : district((p) => min(distance(p, volcano) - 44, distance(p, lake) - 41, trail(p.x, p.z) - 27), 48, 89)
  desert.r = between(26, 44) + 18 * (1 - humidity)
  const can = phase(),
    cx = sin(can),
    cz = cos(can)
  const karst = district(
    (p) =>
      min(distance(p, desert) - 46, distance(p, volcano) - 41, distance(p, lake) - 18, trail(p.x, p.z) - 25),
    39,
    91
  )
  const hills = between(0.74, 1.21),
    forest = 1.1 - 1.95 * humidity
  const peaks = []
  function peak(x, z, w, h, kind) {
    peaks.push({ x, z, w, h, kind, radius: w * 1.45 })
  }
  const pinnacles = pick([0, 3, 7, 10, 17, 22])
  for (let i = 0; i < pinnacles; i++) {
    const t = phase(),
      r = between(6, 38)
    peak(karst.x + cos(t) * r, karst.z + sin(t) * r, between(8, 17), between(28, 69), 'karst')
  }
  const mesas = pick([2, 5, 7, 10, 13])
  for (let i = 0; i < mesas; i++) {
    const t = phase(),
      r = between(12, desert.r)
    peak(desert.x + cos(t) * r, desert.z + sin(t) * r, between(8, 18), between(13, 38), 'mesa')
  }
  const highlands = pick([10, 15, 20, 24])
  for (let i = 0; i < highlands; i++) {
    const t = phase(),
      r = between(39, 112)
    peak(cos(t) * r, sin(t) * r, between(13, 24), between(11, 29), 'hill')
  }
  if (fall)
    for (const dir of [-1, 1]) {
      const side = dir * between(14, 23),
        back = between(2, 12)
      peak(
        fall.x + side * fall.dz - back * fall.dx,
        fall.z - side * fall.dx - back * fall.dz,
        between(10, 16),
        fall.y + between(-9, 14),
        'karst'
      )
    }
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
  const heading = coastCamp
    ? bearing + PI + hand * between(0.65, 1.24)
    : cliff
      ? toward(spawn, volcano) + between(-0.22, 0.22)
      : marsh
        ? bearing + hand * between(0.55, 0.93)
        : region === 'meadow'
          ? toward(spawn, pick([ridge, karst, lake, volcano])) + between(-0.29, 0.29)
          : bearing + between(-0.97, 0.97)
  spawn.yaw = atan2(sin(heading), cos(heading))
  const fx = -sin(heading),
    fz = -cos(heading)
  const swampSize = between(13, 21),
    swampShift = between(-6, 6)
  const profile = pick([2, 3, 4, 5]),
    lobes = pick([5, 6, 7, 9]),
    bays = between(5, 18)
  const cutAngle = phase()
  const beachX = sin(bearing),
    beachZ = cos(bearing)
  const campWidth = between(19, 30)
  const geology = phase()
  const ridgeX = sin(ridge.axis),
    ridgeZ = cos(ridge.axis)
  function surface(x, z) {
    const r = hypot(x, z)
    if (r > 144) return [-3, 'water']
    const angle = atan2(z, x)
    const coast =
      126 +
      12 * sin(profile * angle + a) +
      8 * cos(lobes * angle + b) +
      4 * sin(11 * angle + c) +
      2 * cos(15 * angle + d) -
      bays * smooth(0.68, 1, cos(2 * angle + cutAngle)) +
      sin(x * 0.7) * cos(z * 0.62)
    const px = x - spawn.x,
      pz = z - spawn.z,
      playerDist = hypot(px, pz)
    const bossDist = hypot(x - bossSpawn.x, z - bossSpawn.z)
    const vx = x - volcano.x,
      vz = z - volcano.z,
      dist = hypot(vx, vz)
    const along = (x - wreck.x) * wx + (z - wreck.z) * wz
    const berth = abs((x - wreck.x) * wz - (z - wreck.z) * wx)
    const approach = trail(x, z)
    let shore = max(
      water.coast(x, z, coast, sin(0.23 * x + a) + cos(0.21 * z + d)),
      min(140 - r, 28 - dist),
      19 - approach,
      26 - bossDist
    )
    // Keep the spillway and its pool on the mainland even on deeply cut coasts.
    if (fall) shore = max(shore, 31 - hypot(x - fall.x, z - fall.z))
    shore = max(
      shore,
      lake.r + 13 - hypot(x - lake.x, z - lake.z),
      ridge.w + 11 - hypot(x - ridge.x, z - ridge.z)
    )
    if (coastCamp) shore = mix(shore, 10 - px * beachX - pz * beachZ, smooth(40, 16, playerDist))
    const landing = smooth(16, 5, berth) * smooth(-24, -11, along)
    shore = mix(shore, 0.74 - along, landing)
    if (shore < -4 || r > 140) return [-3, 'water']
    const wiggle =
      sin(0.18 * x + b) * cos(0.21 * z + c) + 0.6 * cos(0.36 * z + a) + 0.28 * sin(0.72 * x + 0.39 * z + d)
    const ripple = cos(0.085 * x + a) * sin(0.071 * z + c) + 0.46 * sin(0.145 * x - 0.12 * z + d)
    const dry = hypot(x - desert.x, 0.89 * (z - desert.z)) + 2 * wiggle + 4 * ripple
    const wet = water.wet(x, z, wiggle)
    const slope = smooth(7, 33, shore)
    let h = max(
      0.81,
      1.45 +
        slope * (4.15 + hills * (2.66 * ripple + 2.09 * sin(0.084 * z + b) + 1.5 * cos(0.065 * x + d))) +
        0.24 * wiggle
    )
    let type =
      shore < 10 + 2 * wiggle
        ? 'beach'
        : dry < desert.r
          ? 'desert'
          : wet < 7 + humidity * 11
            ? 'swamp'
            : sin(x * 0.066 + a) + cos(z * 0.061 + c) + ripple > forest
              ? 'jungle'
              : 'meadow'
    if (type === 'desert') h += 1.52 * smooth(desert.r, desert.r - 11, dry) * (1 + sin(0.23 * x + 0.21 * z))
    const local = bins.get(hash(x, z))
    if (local)
      for (const p of local) {
        const distance = hypot(x - p.x, z - p.z) + (0.46 + 0.58 * (1 - age)) * wiggle
        if (distance > p.radius) continue
        const k = distance / p.w
        if (p.kind === 'hill') h = max(h, p.h * smooth(1.43, 0, k) + 0.49 * wiggle)
        else {
          const table = p.kind === 'mesa'
          const mesa =
            p.h *
            (1 - 0.32 * age) *
            (0.68 * smooth(1.02 + age * 0.21, table ? 0.66 - 0.38 * age : 0.28, k) +
              0.32 * smooth(1.34, 0.86 - 0.48 * age, k))
          h = max(h, mesa + 0.42 * wiggle)
        }
      }
    const longitudinal = (x - desert.x) * cx + (z - desert.z) * cz
    const canyon =
      (x - desert.x) * cz -
      (z - desert.z) * cx -
      8 * sin(longitudinal * 0.093 + c) -
      3 * sin(longitudinal * 0.16 + a)
    h = mix(
      h,
      1.6 + 0.42 * wiggle,
      smooth(13, 4, abs(canyon) + 0.51 * wiggle) * smooth(desert.r + 9, desert.r - 12, dry)
    )
    h = mix(-1.58 + 0.15 * wiggle, h, smooth(-3.7, 8.5, wet))
    if (fall) {
      const dx = (x - fall.x) * fall.dz - (z - fall.z) * fall.dx
      const dz = (x - fall.x) * fall.dx + (z - fall.z) * fall.dz
      const shelf = smooth(28, 8, abs(dx) + 2 * wiggle) * smooth(-24, -7, dz)
      const face = smooth(6, 0, dz + 1.37 * wiggle)
      if (shelf * face > 0.001) h = max(h, (fall.y + 1.11 * wiggle) * shelf * face)
      if (dz >= -9 && dz <= 12 && abs(dx) < fall.width * 0.8) {
        const path =
          smooth(fall.width * 0.8, fall.width * 0.54, abs(dx)) * smooth(-9, -5, dz) * smooth(12, 7, dz)
        h = mix(h, fall.y * smooth(5, 0, dz) - smooth(4, 6, dz) * 1.58, path)
        type = 'swamp'
      }
    }
    // A spine of varying width and orientation masks the den. It can be
    // crossed along either shoulder instead of forcing a single approach.
    const rx = x - ridge.x,
      rz = z - ridge.z
    const spine = hypot(rx * ridgeX + rz * ridgeZ, (rx * ridgeZ - rz * ridgeX) * 0.77) + 0.56 * wiggle
    if (spine < ridge.w) h = max(h, ridge.y * smooth(ridge.w, 3, spine) + 0.24 * wiggle)
    if (wet < -4 && spine > ridge.w && (!fall || hypot(x - fall.x, z - fall.z) > 9)) h = min(h, -1.35)
    let melt = dist < volcano.rim
    if (dist < 68) {
      const theta = atan2(vz, vx)
      const flank =
        hypot(vx * ax, vz * az) +
        clamp((dist - 6) / 19) * rough * (2.46 * cos(6 * theta + a) + 1.97 * sin(9 * theta + b) + wiggle)
      for (let i = 0; i < arms.length && !melt; i++) {
        const delta = theta - arms[i] + 0.081 * sin(dist * 0.31 + i) + 0.032 * cos(dist * 0.66)
        const width = (i === 0 ? 2.26 : 1.75) + 0.35 * sin(dist * 0.7)
        if (dist < channels[i] && cos(delta) > 0 && abs(sin(delta) * dist) < width) melt = true
      }
      const summit = volcano.y + rough * (1.63 * sin(4 * theta + a) + 0.91 * cos(7 * theta + d))
      if (flank < volcano.radius) h = max(h, summit * (1 - smooth(1, volcano.radius, flank)) + 0.47 * wiggle)
      if (dist < volcano.rim) h = min(h, volcano.y - 5.2 + max(0, dist - volcano.rim + 2) * 1.65)
      if (flank < volcano.radius - 4 + wiggle || h > 23) type = 'basalt'
    }
    h = min(h, shore * 0.24 + 0.15 * wiggle + 0.08 * sin(x * 0.73 + z * 0.92) + smooth(7, 18, shore) * 92)
    const front = px * fx + pz * fz,
      across = px * fz - pz * fx
    // Region-specific camps blend into the wider biome. Only the first few
    // metres are nearly level, leaving an uncluttered line for the first run.
    if (playerDist < 56) {
      const plain = smooth(campWidth + 6, 10, playerDist)
      let start = spawnLevel + 0.14 * wiggle
      const hills = smooth(8, 19, playerDist)
      if (dunes) start += hills * (2 + 2.1 * sin(0.23 * front + 0.1 * across + geology) + 0.45 * wiggle)
      if (cliff) start -= min(10, max(0, front - 9) * 0.54)
      if (marsh) start -= hills * 0.45
      if (coastCamp) start = min(start, 0.17 * shore + 0.04 * wiggle)
      const view = smooth(16, 6, abs(across)) * smooth(4, 13, front) * smooth(49, 18, front)
      const ceiling = spawnLevel + 0.23 * max(0, front - 12) + 0.31 * wiggle
      h = mix(h, min(h, ceiling), view)
      h = mix(h, start, plain)
      if (playerDist < campWidth + 1.4 * wiggle) type = region
      if (marsh) {
        const marshPool =
          hypot((across - swampShift) * 0.78, front - 12 - swampSize) + wiggle * 0.63 - swampSize
        h = mix(-1.42 + 0.09 * wiggle, h, smooth(-2, 4, marshPool))
        if (marshPool < 9) type = 'swamp'
      }
      if (playerDist < 24) melt = false
    }
    if (bossDist < 28) {
      h = mix(bossLevel + 0.16 * wiggle, h, smooth(15, 28, bossDist))
      if (bossDist < 20) type = 'meadow'
      if (bossDist < 22) melt = false
    }
    if (approach < 12 && playerDist > 9) {
      const u = clamp((playerDist - 9) / (pathLength - 20))
      const camber = sin(PI * u) * (0.73 * sin(0.23 * x + 0.17 * z) + 0.26 * wiggle)
      const track = mix(spawnLevel, 1.85, u) + camber
      h = mix(h, track, smooth(12, 3.5, approach) * smooth(9, 14, playerDist))
      if (approach < 10) melt = false
    }
    // Wind strips the headland around the wreck. Vary the inland edge with
    // the seed, keeping wet sand along the water and the approach grade intact.
    const wreckDistance = hypot(x - wreck.x, z - wreck.z)
    if (wreckDistance < 42 && !melt) {
      const edge = wreck.dryRadius + 6 + 2 * wiggle + 2 * ripple
      if (wreckDistance < max(wreck.dryRadius + 2, edge)) {
        const beachLine = 5.8 + 1.3 * wiggle
        type = h < 0.72 || wreckDistance < beachLine ? 'beach' : 'desert'
        const wind = along * 0.57 + 0.68 * sin(berth * 0.32 + geology)
        const sand = smooth(5, 12, wreckDistance) * smooth(edge, 22, wreckDistance)
        const open = smooth(3.5, 8, approach) * smooth(0.4, 1.4, h)
        h += open * sand * (0.58 + 0.43 * sin(wind) + 0.13 * cos(wind * 2))
      }
    }
    if (landing > 0) {
      h = mix(h, min(2.4, 0.14 - 0.185 * along), landing)
      if (landing > 0.8) {
        type = along < -5.5 ? 'desert' : 'beach'
        melt = false
      }
    }
    if (melt) {
      type = 'lava'
      h -= 0.045
    }
    if (h < 0) type = 'water'
    return [h, type]
  }
  return {
    a,
    b,
    d,
    region,
    spawn,
    bossSpawn,
    volcano,
    lake,
    lakes,
    rivers,
    age,
    humidity,
    desert,
    fall,
    karst,
    peaks,
    surface,
    wreck,
    trail,
    ridge,
  }
}
