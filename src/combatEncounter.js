// A sighting is separate from combat. The animal's own movement never
// contributes to the distance the player has deliberately closed.
const { sin, cos, abs, hypot, min, max } = Math

export function createEncounter(world, player, boss, humans, events) {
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
    for (const offset of [0, 0.14, -0.14, 0.29, -0.29, 0.45, -0.45, 0.57, -0.57]) {
      const angle = yaw + offset
      for (const delta of [0, -4, 4, -8, -13, -18, -22, -28, -34]) {
        const d = preferred + delta
        if (d < 7 + size * 2.7 || d > 48) continue
        const tx = x - sin(angle) * d,
          tz = z - cos(angle) * d
        const y = elevation(tx, tz)
        const chest = y + 4.2 * size
        let cost = abs(delta) * 0.28 + abs(offset) * 10 + abs(y - eye) * 0.22
        if (!visible(x, z, eye, tx, tz, chest)) cost += visible(x, z, eye, tx, tz, y + 6.7 * size) ? 19 : 100
        if (abs(delta) > 4) cost += 11
        // Keep the crest inside a typical first-person vertical field of view.
        cost += max(0, y + size * 8.5 - eye - d * 0.71) * 0.9
        if (world.biome(tx, tz) === 'lava') cost += 15
        if (y === 0) cost += 4
        const slope = abs(y - elevation(tx + 2, tz)) + abs(y - elevation(tx, tz + 2))
        cost += min(slope, 8)
        let opponents = 0
        for (const h of humans) {
          if (h.hp > 0 && (h.x - tx) ** 2 + (h.z - tz) ** 2 < 400 && ++opponents === 4) break
        }
        cost -= opponents * 0.68
        if (cost < best) {
          best = cost
          place = { x: tx, z: tz, bearing: angle + (offset < 0 ? -0.96 : 0.96) }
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
