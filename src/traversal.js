import { MathUtils } from 'three'

const { hypot, min, max, abs, sin, cos, atan2, PI } = Math
const { clamp, damp } = MathUtils
const dashLength = 0.235
// Rise per metre of horizontal travel. Ordinary slopes slow the runner
// progressively. Steeper slopes require holding jump, on stick or keyboard.
const hikeGrade = 1.38,
  climbGrade = 3.35
export const dashCost = 18,
  jumpCost = 8
export function fallDamage(distance, depth = 0) {
  const drop = max(0, distance - 7)
  const cushion = clamp(1 - depth / 1.45, 0, 1)
  return Math.round(drop * (3 + min(5, drop * 0.39)) * cushion)
}

// Distances are in metres. Subdivide travel, not camera interpolation, so a
// fast dash can't skip a thin trunk or a ledge when rendering gets expensive.
export function runner(p, world, boss, camera, settings, audio, damage) {
  let yaw = world.spawn?.yaw ?? 0
  let pitch = -0.075,
    roll = 0,
    run = 0,
    crouch = 0,
    stride = 0,
    kick = 0
  // Ease the lens up as the giant lands for the first time. Any look input
  // gives the player immediate control of the framing again.
  let glance = 0,
    glanceZoom = 0,
    lookedAway = false
  let jumpBuffer = 0,
    coyote = 0.115,
    dash = 0,
    dashX = 0,
    dashZ = 0,
    queued = false
  let vault = 0,
    wet = false,
    step = 0,
    lag = 0
  const pose = {}
  p.dashCool = 0
  p.stamina ??= 100
  let rest = 0,
    apex = p.y
  function spend(cost) {
    p.stamina = max(0, p.stamina - cost)
    rest = 0.62
    if (!p.stamina && !p.exhausted) {
      p.exhausted = true
      audio.fx('winded', 0.56)
    }
  }
  function move(dt, t, input, pain, shake) {
    yaw -= input.dx
    pitch = clamp(pitch - input.dy, -1.45, 1.44)
    p.yaw = yaw
    p.pitch = pitch
    const mag = hypot(input.x, input.z)
    if (p.stamina >= 28) p.exhausted = false
    const sprint = !input.walk && mag > 0.68 && !p.boat && !wet && !p.exhausted
    run = damp(run, sprint ? 1 : 0, 8, dt)
    const lateral = input.x / max(1, mag),
      forward = input.z / max(1, mag)
    const x = cos(yaw) * lateral - sin(yaw) * forward,
      z = -sin(yaw) * lateral - cos(yaw) * forward
    const wind = p.charms.includes('wind') ? 1.25 : 1
    const speed = (wet ? 4.8 : 6.8 + run * 4.7) * wind
    p.dashCool = max(0, p.dashCool - dt)
    if (queued && !p.dashCool && !p.exhausted && p.stamina >= dashCost) {
      spend(dashCost)
      dash = dashLength
      p.dashCool = 1.45
      dashX = mag > 0.15 ? x / min(1, mag) : -sin(yaw)
      dashZ = mag > 0.15 ? z / min(1, mag) : -cos(yaw)
      audio.fx('dash', 0.78)
      if (!p.boat && !wet && p.grounded) {
        p.vy = 2.4
        p.grounded = false
      }
    }
    queued = false
    const sub = max(1, Math.ceil(dt * 100)),
      h = dt / sub
    let moved = 0
    p.climbing = false
    for (let i = 0; i < sub; i++) {
      const boost = dash > 0
      const power = 26 * (0.69 + (0.31 * dash) / dashLength)
      const accel = boost ? 40 : p.grounded ? 17 : mag > 0.1 ? 7 : 2.7
      p.vx = damp(p.vx, boost ? dashX * power : x * speed, accel, h)
      p.vz = damp(p.vz, boost ? dashZ * power : z * speed, accel, h)
      dash = max(0, dash - h)
      vault = max(0, vault - h)
      const oldX = p.x,
        oldZ = p.z
      p.x += p.vx * h
      p.z += p.vz * h
      const clearance = 3.53 * (boss.size || 1)
      if (dist(boss, p) < clearance && boss.y - p.y < 2.55 && boss.hp > 0) {
        const a = atan2(p.x - boss.x, p.z - boss.z)
        p.x = boss.x + clearance * sin(a)
        p.z = boss.z + clearance * cos(a)
      }
      const bound = max(1, hypot(p.x, p.z) / 146)
      p.x /= bound
      p.z /= bound
      for (const a of world.trees) {
        if (a.removed || abs(p.x - a.x) > 3 || abs(p.z - a.z) > 3) continue
        const d = dist(a, p),
          r = a.r + 0.36
        if (d < r) {
          p.x = a.x + ((p.x - a.x) * r) / (d || 0.01)
          p.z = a.z + ((p.z - a.z) * r) / (d || 0.01)
        }
      }
      // The wreck stays solid while under repair. Sliding around the hull
      // leaves a generous interaction radius on the entire shoreline.
      const hull = world.wreck
      if (hull && hypot(p.x - hull.x, p.z - hull.z) < 5) {
        const a = hull.yaw,
          dx = p.x - hull.x,
          dz = p.z - hull.z
        const u = cos(a) * dx - sin(a) * dz,
          v = sin(a) * dx + cos(a) * dz
        const d = hypot(u / 1.96, v / 4.83)
        if (d < 1) {
          p.x = hull.x + dx / (d || 0.001)
          p.z = hull.z + dz / (d || 0.001)
        }
      }
      const ground = world.height(p.x, p.z)
      const travel = hypot(p.x - oldX, p.z - oldZ)
      const grade = (ground - world.height(oldX, oldZ)) / max(travel, 0.00001)
      // Check the terrain gradient, not just the elevation change in this
      // frame. Short joystick steps and diagonal dashes cannot scale a wall.
      if (travel > 0.00001 && grade > 0.08) {
        const gx = (world.height(p.x + 0.1, p.z) - world.height(p.x - 0.1, p.z)) * 5
        const gz = (world.height(p.x, p.z + 0.1) - world.height(p.x, p.z - 0.1)) * 5
        const slope = max(grade, hypot(gx, gz))
        const cliff = slope > climbGrade
        const ahead = world.height(p.x + ((p.x - oldX) / travel) * 0.6, p.z + ((p.z - oldZ) / travel) * 0.6)
        const above = p.y > max(ground, ahead) + 0.03

        const steep = grade > hikeGrade
        const gripping = input.jump && mag > 0.16 && !boost && !p.exhausted && p.stamina > 0
        if (!above && (cliff || (steep && !gripping))) {
          // Keep the across-slope part of the step. A diagonal approach
          // should slide along rock until it finds a passable shoulder.
          const tangent = ((p.z - oldZ) * gx - (p.x - oldX) * gz) / max(0.001, gx * gx + gz * gz)
          const tx = oldX - gz * tangent,
            tz = oldZ + gx * tangent
          const clear = world.height(tx, tz) <= world.height(oldX, oldZ) + 0.00001
          p.x = clear ? tx : oldX
          p.z = clear ? tz : oldZ
          if (mag > 0.16) p.climbing = cliff ? 'cliff' : 'ready'
        } else if (!above && ground > p.y && grade > 0.74) {
          if (steep) {
            if (!vault) {
              vault = 0.5
              audio.fx('grunt', 0.23)
            }
            p.climbing = true
          }
          const rise = steep ? 5.35 : 7.5
          const fraction = min(1, (rise * h) / max(ground - p.y, 0.001))
          p.x = oldX + (p.x - oldX) * fraction
          p.z = oldZ + (p.z - oldZ) * fraction
        }
      }
      const base = world.height(p.x, p.z)
      const floor = max(-0.83, base)
      wet = floor < -0.35
      coyote = p.grounded ? 0.11 : max(0, coyote - h)
      if (p.grounded) apex = p.y
      if (jumpBuffer > 0 && coyote > 0 && !p.exhausted && p.stamina >= jumpCost) {
        spend(jumpCost)
        p.vy = 9.3
        coyote = jumpBuffer = 0
        p.grounded = false
        audio.fx(wet ? 'splash' : 'leap', 0.46)
      }
      jumpBuffer = max(0, jumpBuffer - h)
      p.vy -= 25 * h
      p.y += p.vy * h
      apex = max(apex, p.y)
      // Follow descending ramps. A genuine ledge breaks contact and starts
      // a fall, measured from the highest point until the next landing.
      const follow = p.grounded && p.vy <= 0 && p.y - floor <= 3.55 * travel
      if ((p.y <= floor + 0.014 || follow) && p.vy <= 0) {
        if (!p.grounded && p.vy < -5) {
          kick = min(0.29, -p.vy * 0.015)
          const impact = fallDamage(apex - max(0, floor), max(0, -base))
          if (impact > 0) damage(impact, 'Fall damage')
          audio.fx(wet ? 'splash' : 'land', 0.86, 0, world.biome(p.x, p.z), run)
        }
        if (floor > p.y) lag = max(-0.35, lag - (floor - p.y) * 0.7)
        p.grounded = true
        p.y = floor
        p.vy = 0
      } else p.grounded = false
      moved += hypot(p.x - oldX, p.z - oldZ)
      if (p.grounded && world.biome(p.x, p.z) === 'lava') damage(14, 'Lava')
    }
    if (p.climbing === true) spend(dt * 14)
    else if (sprint && moved > dt * 2 && p.grounded) spend(dt * 9.5)
    else {
      rest = max(0, rest - dt)
      if (!rest && p.grounded) p.stamina = min(100, p.stamina + dt * (mag > 0.2 ? 18 : 26))
    }
    p.speed = damp(p.speed, min(1, moved / max(0.001, dt) / 8), 12, dt)
    step -= dt
    if (step <= 0 && mag > 0.28 && (p.grounded || p.boat) && (p.speed > 0.23 || p.boat)) {
      audio.fx('step', 0.48 + 0.21 * run, 0, wet ? 'water' : world.biome(p.x, p.z), run)
      step = (wet ? 0.46 : 0.35 - 0.105 * run) * (0.96 + Math.random() * 0.08)
    }
    stride += moved * 1.36
    kick = damp(kick, 0, 12, dt)
    lag = damp(lag, 0, 17, dt)
    const bob = sin(2 * stride) * 0.032 * p.speed * (p.grounded ? 1 : 0.22) - kick
    const pulse = sin((PI * dash) / dashLength)
    crouch = damp(crouch, 0.23 * pulse, 16, dt)
    roll = damp(roll, -lateral * (0.027 + 0.065 * pulse) - input.dx * 0.16, 9, dt)
    const jiggle = settings.motion ? shake : 0
    camera.position.set(
      p.x,
      p.y + 1.62 + lag + (settings.motion ? bob - crouch : 0) + jiggle * 0.18 * sin(t * 48),
      p.z
    )
    const shore = boss.telegraph
    if (shore?.shoreReveal && settings.motion && !lookedAway) {
      const bearing = atan2(p.x - shore.x, p.z - shore.z)
      const angle = atan2(sin(bearing - yaw), cos(bearing - yaw))
      if (abs(input.dx) > 0.015) lookedAway = true
      else yaw += angle * (1 - Math.exp(-dt * 3.5))
    }
    const firstLeap = boss.telegraph?.reveal ? boss.telegraph : null
    const since = boss.sightTime == null ? Infinity : t - boss.sightTime
    const nearReveal = (firstLeap && firstLeap.left < 0.85) || since < 4
    if (nearReveal && (Math.abs(input.dy) > 0.008 || Math.abs(input.dx) > 0.035)) lookedAway = true
    const frameReveal = nearReveal && !boss.engaged && !lookedAway && !p.boat && settings.motion
    let target = 0
    if (frameReveal) {
      const anchor = firstLeap || boss,
        size = boss.size || 1
      const d = hypot(anchor.x - p.x, anchor.z - p.z)
      const eye = atan2(anchor.y + 6.55 * size - camera.position.y, max(4, d - size * 3.6))
      const facing = (-sin(yaw) * (anchor.x - p.x) - cos(yaw) * (anchor.z - p.z)) / max(d, 1)
      if (facing > 0.7) target = clamp(eye - 0.26 - pitch, 0, 0.65)
    }
    glance = damp(glance, target, target > 0 ? 6 : 3.8, dt)
    glanceZoom = damp(glanceZoom, frameReveal ? 9 : 0, 5, dt)
    camera.rotation.set(
      pitch + glance + jiggle * 0.085 * sin(55 * t),
      yaw + jiggle * 0.048 * cos(51 * t),
      (settings.motion ? roll : 0) + jiggle * 0.053 * sin(t * 38),
      'YXZ'
    )
    camera.fov = damp(
      camera.fov,
      settings.fov + glanceZoom + (settings.motion ? run * 5 + pulse * 10 : 0),
      12,
      dt
    )
    camera.updateProjectionMatrix()
    Object.assign(pose, {
      sprint,
      dash: dash > 0 ? 1 - dash / dashLength : 0,
      vault: vault > 0 ? 1 - vault / 0.5 : 0,
      vy: p.vy,
      grounded: p.grounded,
      strafe: lateral,
      dx: input.dx,
      dy: input.dy,
      pain,
      motion: settings.motion,
      torch: !!p.offhand,
    })
    input.dx = input.dy = 0
    return pose
  }
  camera.fov = settings.fov
  return {
    move,
    jump() {
      if (!p.boat) jumpBuffer = 0.16
    },
    dash() {
      queued = true
    },
    get wet() {
      return wet
    },
  }
}
function dist(a, b) {
  return hypot(a.x - b.x, a.z - b.z)
}
