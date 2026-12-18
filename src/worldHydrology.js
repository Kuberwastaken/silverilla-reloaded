// Geological scale and topology vary independently of the starting biome.
// Uplift builds overlapping headlands. Flooded cuts, channel width and
// prevailing humidity decide which lowlands become peninsulas or marsh.
const { sin, cos, abs, min, max, hypot, atan2, floor } = Math
const tau = Math.PI * 2
export function hydrology(rand, { lake, district, spawn, bossSpawn, trail, volcano, ridge }) {
  const between = (low, high) => low + rand() * (high - low)
  const angle = () => rand() * tau
  const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
  const age = rand(),
    humidity = rand()
  const axis = angle(),
    ux = sin(axis),
    uz = cos(axis)
  const eccentricity = between(0.78, 1.31)
  const lift = []
  const plates = 2 + floor(rand() * 5)
  for (let i = 0; i < plates; i++) {
    const t = angle(),
      r = between(65, 107)
    lift.push({ x: sin(t) * r, z: cos(t) * r, r: between(31, 58) })
  }
  const fjords = []
  const count = 1 + floor(rand() * 4)
  for (let i = 0; i < count; i++) {
    const t = axis + (i * tau) / count + between(-0.47, 0.47)
    fjords.push({
      x: sin(t),
      z: cos(t),
      entry: between(63, 105),
      width: between(11, 30),
      curve: between(-0.5, 0.5),
    })
  }
  function coast(x, z, base, detail) {
    const u = x * ux + z * uz,
      v = x * uz - z * ux
    let edge = base - hypot(u / eccentricity, v * eccentricity)
    for (const p of lift) edge = max(edge, p.r - hypot(x - p.x, z - p.z) + detail * 1.5)
    for (const f of fjords) {
      const d = x * f.x + z * f.z - f.entry
      if (d < -27) continue
      const w = abs(x * f.z - z * f.x - d * f.curve + 4 * sin(0.07 * d) + detail)
      const bay = hypot(min(0, d), w) - f.width
      edge = min(edge, bay)
    }
    return min(140 - hypot(x, z), edge)
  }
  const lakes = [lake]
  const total = 1 + floor(rand() ** 1.1 * 4)
  for (let i = 1; i < total; i++) {
    const basin = district(
      (p) =>
        min(
          distance(p, volcano) - 47,
          trail(p.x, p.z) - 27,
          distance(p, bossSpawn) - 32,
          distance(p, ridge) - 29,
          97 - hypot(p.x, p.z),
          ...lakes.map((o) => distance(p, o) - o.r - 16)
        ),
      21,
      80
    )
    lakes.push({ ...basin, r: between(7, 16), axis: angle() })
  }
  const rivers = []
  function drain(p, to) {
    const theta = to ? atan2(to.x - p.x, to.z - p.z) : atan2(p.x, p.z) + between(-0.52, 0.52)
    rivers.push({
      x: p.x,
      z: p.z,
      len: to ? distance(to, p) : 171,
      dx: sin(theta),
      dz: cos(theta),
      bend: between(4, 11),
      speed: between(0.043, 0.127),
      width: between(2.6, 4.1) + humidity * 1.8,
    })
  }
  for (let i = 0; i < lakes.length; i++) {
    const p = lakes[i]
    p.dx = sin(p.axis)
    p.dz = cos(p.axis)
    p.aspect = between(0.62, 1.17)
    // Link only to earlier nodes so closed basins and tributaries both occur.
    const target = i && rand() < 0.38 ? lakes[floor(rand() * i)] : null
    if (target || rand() < 0.34 + humidity * 0.54) drain(p, target)
  }
  function wet(x, z, detail) {
    let d = Infinity
    for (const p of lakes) {
      const dx = x - p.x,
        dz = z - p.z
      if (abs(dx) > 44 || abs(dz) > 44) continue
      const v = dx * p.dx + dz * p.dz,
        u = (dx * p.dz - dz * p.dx) * p.aspect
      d = min(d, hypot(u, v) + detail * 0.94 + sin(v * 0.35) * cos(u * 0.28) * 1.6 - p.r)
    }
    for (const p of rivers) {
      const dx = x - p.x,
        dz = z - p.z
      const v = dx * p.dx + dz * p.dz
      if (v < -6 || v > p.len + 5) continue
      const u = dx * p.dz - dz * p.dx
      if (abs(u) > 36) continue
      const winding = p.bend * sin(v * p.speed) + 2 * sin(v * 0.23)
      d = min(d, max(abs(u - winding) - p.width + 0.57 * detail, -v, v - p.len))
    }
    return d
  }
  return { lakes, rivers, coast, wet, age, humidity, axis }
}
