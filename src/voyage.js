import { MathUtils } from 'three'
const { sin, cos, atan2, hypot, min, max, PI } = Math
const { clamp, lerp, damp } = MathUtils

// Fitting planks at the wreck also works straight from logs: no inventory
// juggling required once you reach shore. Extra provisions stay in the bag.
export const bill = { planks: 36, iron: 3, berries: 3 }
export function provision(p) {
  const fitted = p.fitted
  const planks = min(bill.planks - fitted.planks, p.planks)
  const wood = min(p.wood, Math.ceil((bill.planks - fitted.planks - planks) / 2))
  const iron = min(p.iron, bill.iron - fitted.iron)
  const food = min(p.berries, bill.berries - fitted.berries)
  if (!wood && !planks && !iron && !food) return false
  p.planks -= planks
  p.wood -= wood
  p.iron -= iron
  p.berries -= food
  fitted.planks += planks + 2 * wood
  fitted.iron += iron
  fitted.berries += food
  return true
}
export function completeness(p) {
  const f = p.fitted
  return ((2 * f.planks) / bill.planks + f.iron / bill.iron + f.berries / bill.berries) / 4
}
export function atWreck(p, wreck) {
  return !p.boat && Math.abs(p.y - wreck.y) < 4 && Math.hypot(p.x - wreck.x, p.z - wreck.z) < 7.4
}

// Integrate the route in metres. The first bend clears the shoals, the long
// section follows the coast and the final bend turns through the outer gate.
export function chart(wreck, seed) {
  const start = hypot(wreck.x, wreck.z)
  const coast = 145 - start
  let angle = atan2(wreck.x, wreck.z),
    radius = start
  const points = []
  for (let i = 0; i <= 275; i++) {
    const turn = MathUtils.smoothstep(i, coast, coast + 22) * (1 - MathUtils.smoothstep(i, 220, 244))
    const a = angle + turn * PI * 0.5
    points.push({ x: sin(angle) * radius, z: cos(angle) * radius, a })
    radius += cos(turn * PI * 0.5)
    angle += sin(turn * PI * 0.5) / radius
  }
  const length = 260
  function sample(s, offset = 0) {
    const i = clamp(Math.floor(s), 0, points.length - 2),
      t = clamp(s - i, 0, 1)
    const p = points[i],
      q = points[i + 1],
      a = lerp(p.a, q.a, t)
    return { x: lerp(p.x, q.x, t) - cos(a) * offset, z: lerp(p.z, q.z, t) + sin(a) * offset, a }
  }
  const gates = []
  const sign = seed % 2 === 0 ? 1 : -1
  for (let i = 0; i < 6; i++) {
    const s = coast + 30 + i * 32
    const lane = sign * (i % 2 === 0 ? -1 : 1) * (5 + ((seed >>> (i * 4)) % 4))
    gates.push({ s, lane, ...sample(s, lane), state: 0 })
  }
  return { length, sample, gates, coast }
}
export function sailing(p, wreck, route) {
  let lateral = 0,
    offset = 0,
    turbo = 0,
    boost = false,
    speed = 0
  const mode = {
    progress: 0,
    passed: 0,
    steer: 0,
    offset: 0,
    heading: wreck.yaw,
    turbo: 0,
    course: route,
    age: 0,
  }
  function launch() {
    p.boat = true
    p.lit = false
    p.hull = 100
    p.x = wreck.x
    p.z = wreck.z
    p.y = 1.4
    p.vx = p.vz = p.vy = 0
    p.grounded = true
    p.yaw = wreck.yaw + PI
    p.dashCool = 0
    p.voyage = mode
  }
  function advance(dt, input) {
    dt = max(dt, 0.00001)
    mode.age += dt
    p.dashCool = max(0, p.dashCool - dt)
    if (boost && !p.dashCool) {
      turbo = 0.68
      p.dashCool = 3.8
    }
    boost = false
    turbo = max(0, turbo - dt)
    const turn = clamp(input.x + (input.rudder || 0), -1, 1)
    const throttle = turbo ? 17.3 : 10.8 + clamp(input.z, -1, 1) * 2.6
    speed = damp(speed, throttle * (p.charms.includes('wind') ? 1.12 : 1), 3.6, dt)
    mode.progress = min(route.length, mode.progress + speed * dt)
    const sub = route.sample(mode.progress)
    const width =
      1.9 * MathUtils.smoothstep(mode.progress, 0, 6) +
      9.1 * MathUtils.smoothstep(mode.progress, route.coast - 4, route.coast + 18)
    lateral = damp(lateral, turn * 10.25, 8, dt)
    offset = clamp(offset + lateral * dt, -width, width)
    if (Math.abs(offset) >= width) lateral = 0
    const pos = route.sample(mode.progress, offset)
    p.vx = (pos.x - p.x) / dt
    p.vz = (pos.z - p.z) / dt
    p.x = pos.x
    p.z = pos.z
    p.yaw = pos.a + PI - atan2(lateral, max(speed, 6))
    p.speed = speed / 11
    mode.steer = lateral / 10.25
    mode.turbo = turbo
    mode.heading = sub.a
    mode.offset = offset
    let reward = 0,
      crossed = false
    for (const g of route.gates)
      if (!g.state && mode.progress >= g.s) {
        g.state = Math.abs(offset - g.lane) < 4.5 ? 1 : -1
        if (g.state === 1) {
          mode.passed++
          reward = min(18, 100 - p.hull)
          p.hull += reward
        } else reward = -1
      }
    return { reward, crossed, finished: mode.progress >= route.length }
  }
  return {
    launch,
    advance,
    boost() {
      boost = true
    },
  }
}
