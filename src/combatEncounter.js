// A sighting is separate from combat. The animal's own movement never
// contributes to the distance the player has deliberately closed.
const { sin, cos, abs, hypot, min, max } = Math

// Sea and inland pools share the zero-height water surface. Test terrain,
// not distance from the island center: bays can cut deeply into the coast.
export function createFooting(world) {
  const { height, biome } = world
  function dry(x, z) {
    return height(x, z) > 0.18 && biome(x, z) !== 'water'
  }
  function supports(x, z, r) {
    if (!dry(x, z)) return false
    if (!r) return true
    // Keep the center, hind feet and forward knuckles clear of the surf.
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      if (!dry(x + sin(a) * r, z + cos(a) * r)) return false
      if (r > 6 && i % 2 === 0 && !dry(x + sin(a) * r * 0.52, z + cos(a) * r * 0.52)) return false
    }
    return true
  }
  // Check the whole swept segment, including displacements caused by trunk
  // collisions. A narrow inlet can't be crossed by a charge with dry ends.
  function path(from, to, margin) {
    const dx = to.x - from.x,
      dz = to.z - from.z
    const n = max(1, Math.ceil(hypot(dx, dz) / 0.42))
    for (let i = 1; i <= n; i++) {
      if (!supports(from.x + (dx * i) / n, from.z + (dz * i) / n, margin)) return false
    }
    return true
  }
  // Search outward from a desired landing. Facing the center first resolves
  // ties predictably on a shore. No simulation RNG is spent on corrections.
  function nearest(x, z, margin, range, step = 2) {
    const angle = Math.atan2(-x, -z)
    for (let r = 0; r <= range; r += step) {
      const samples = r === 0 ? 1 : max(12, Math.ceil((r * 2 * Math.PI) / (step * 1.34)))
      let best,
        score = Infinity
      for (let i = 0; i < samples; i++) {
        const a = angle + (i * 2 * Math.PI) / samples
        const u = x + r * sin(a),
          v = z + r * cos(a)
        if (!supports(u, v, margin) || biome(u, v) === 'lava') continue
        const y = height(u, v)
        const slope = abs(height(u + 1, v) - y) + abs(height(u, v + 1) - y)
        const penalty = slope + max(0, y - 9) * 0.13
        if (penalty < score) {
          best = { x: u, z: v }
          score = penalty
        }
      }
      if (best) return best
    }
    return null
  }
  return { dry, supports, path, nearest }
}

export function createEncounter(world, player, boss, humans, events, footing) {
  boss.engaged = false
  boss.sightTime = null
  boss.sighted = false
  boss.size = 1
  let px = player.x,
    pz = player.z,
    approach = 0,
    next = 26,
    linger = 0,
    check = 0
  const elevation = (x, z) => max(0, world.height(x, z))
  function visible(x, z, eye, tx, tz, target) {
    const dx = tx - x,
      dz = tz - z
    const samples = Math.ceil(hypot(dx, dz))
    for (let i = 1; i < samples; i++) {
      const u = i / samples
      if (elevation(x + u * dx, z + u * dz) + 0.28 > eye + (target - eye) * u) return false
    }
    return true
  }

  // Evaluate a fan in front of the projected camera. Prefer terrain near
  // eye level and other contestants, with the chest and head above the ridge.
  function landing() {
    const vx = player.vx || 0,
      vz = player.vz || 0
    const predict = 1.7 * min(1, 10 / max(1, hypot(vx, vz)))
    const x = player.x + vx * predict,
      z = player.z + vz * predict
    const eye = elevation(x, z) + 1.62
    const size = boss.raging && boss.rageLeft > 2.5 ? 4 : 1
    const preferred = size === 4 ? 48 : 28
    const yaw = player.yaw || 0
    let best = Infinity,
      place
    // Start in the player's forward cone. If they're looking out to sea,
    // sweep around the sides toward visible ground for the camera assist.
    for (const offset of [
      0,
      0.14,
      -0.14,
      0.29,
      -0.29,
      0.45,
      -0.45,
      0.57,
      -0.57,
      0.81,
      -0.81,
      1.17,
      -1.17,
      1.57,
      -1.57,
      2,
      -2,
      2.38,
      -2.38,
      2.79,
      -2.79,
      Math.PI,
    ]) {
      const shoreReveal = abs(offset) > 0.57
      if (shoreReveal && best < 72) break
      const angle = yaw + offset
      for (const delta of [0, -4, 4, -8, -13, -18, -22, -28, -34]) {
        const d = preferred + delta
        if (d < 7 + size * 2.7 || d > 48) continue
        const tx = x - sin(angle) * d,
          tz = z - cos(angle) * d
        if (!footing.supports(tx, tz, 3.8 * size)) continue
        const y = elevation(tx, tz)
        const chest = y + 4.2 * size
        let cost = abs(delta) * 0.28 + abs(offset) * 10 + abs(y - eye) * 0.22
        if (!visible(x, z, eye, tx, tz, chest)) cost += visible(x, z, eye, tx, tz, y + 6.7 * size) ? 19 : 100
        if (abs(delta) > 4) cost += 11
        // Keep the crest inside a typical first-person vertical field of view.
        cost += max(0, y + size * 8.5 - eye - d * 0.71) * 0.9
        if (world.biome(tx, tz) === 'lava') cost += 15
        if (shoreReveal) cost += 72
        const slope = abs(y - elevation(tx + 2, tz)) + abs(y - elevation(tx, tz + 2))
        cost += min(slope, 8)
        let opponents = 0
        for (const h of humans) {
          if (h.hp > 0 && (h.x - tx) ** 2 + (h.z - tz) ** 2 < 400 && ++opponents === 4) break
        }
        cost -= opponents * 0.68
        if (cost < best) {
          best = cost
          place = { x: tx, z: tz, shoreReveal, bearing: angle + (offset < 0 ? -0.96 : 0.96) }
        }
      }
    }
    return place
  }
  function observe(t, dt) {
    if (events.demo || !player.hp) return
    const dx = boss.x - player.x,
      dz = boss.z - player.z,
      d = hypot(dx, dz)
    const closing = hypot(boss.x - px, boss.z - pz) - d
    px = player.x
    pz = player.z
    if (player.boat) return
    if (!boss.engaged) {
      const near = d < 11 + 3.8 * boss.size
      // Running past a landing, backing up and being pushed by the
      // growing collision volume are not requests to start a fight.
      const facing = player.yaw === undefined || -sin(player.yaw) * dx - cos(player.yaw) * dz > d * 0.45
      const advancing = player.speed === undefined || (player.speed > 0.1 && facing)
      if (near && advancing && !boss.telegraph?.reveal && t >= linger) {
        approach = max(0, approach + closing - dt * 0.41)
        if (approach > 1.22) boss.engaged = true
      } else approach = 0
    }
    if (
      boss.sighted ||
      t < check ||
      d < 1 ||
      d > 33 + 5 * boss.size ||
      boss.y > elevation(boss.x, boss.z) + 3
    )
      return
    check = t + 0.1
    const a = player.yaw || 0
    if ((-sin(a) * dx - cos(a) * dz) / d < 0.81) return
    if (!visible(player.x, player.z, player.y + 1.62, boss.x, boss.z, boss.y + 6.4 * boss.size)) return
    boss.sighted = true
    boss.sightTime = t
    events.fx('sighting', boss.x, boss.y, boss.z)
  }
  function plan(t) {
    if (events.demo || !player.hp || player.boat || boss.sighted || t < next || t > 57) return null
    next = t + 6.5
    const spot = landing()
    linger = t + 2.05
    return spot
  }
  return { observe, plan }
}
