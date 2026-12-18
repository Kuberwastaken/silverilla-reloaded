import { Vector3, Quaternion } from 'three'
import { ease, mix, sin, PI, max, min } from './models-mesh.js'

export const arc = (phase, start, apex, end) => ease(phase, start, apex) * ease(phase, end, apex)
export const envelope = (phase, start, attack, release, end) =>
  ease(phase, start, attack) * ease(phase, end, release)

// Track distance in the moving character's frame instead of cycling the limbs
// against a global clock. A hunter strafing left moves the planted boot right.
export function gait(offset = 0) {
  let lastTime,
    lastX,
    lastZ,
    lastYaw,
    lastHealth,
    cycle = offset
  const state = { dt: 0, step: cycle, turn: 0, run: 0, x: 0, z: 1, damage: 0, hitSide: 1, travel: 0 }
  state.advance = (t, actor, speed, stride, pace) => {
    const dt = (state.dt = lastTime === undefined || t < lastTime || t - lastTime > 0.2 ? 0 : t - lastTime)
    lastTime = t
    let dx = 0,
      dz = speed * pace * dt
    const damping = dt ? 1 - Math.exp(-dt * 14) : 1
    if (actor) {
      if (dt > 0 && lastX !== undefined) {
        const heading = actor.yaw
        const x = actor.x - lastX,
          z = actor.z - lastZ
        dx = x * Math.cos(heading) - z * Math.sin(heading)
        dz = x * Math.sin(heading) + z * Math.cos(heading)
        const rate = Math.sin(heading - lastYaw) / dt
        state.turn = mix(state.turn, Math.max(-1, Math.min(1, rate * 0.18)), damping)
      }
      if (lastHealth !== undefined && actor.hp < lastHealth && dt > 0) {
        state.damage = 1
        state.hitSide *= -1
      } else state.damage = Math.max(0, state.damage - 4.8 * dt)
      lastX = actor.x
      lastZ = actor.z
      lastYaw = actor.yaw
      lastHealth = actor.hp
    }
    const distance = Math.hypot(dx, dz)
    if (speed > 0 && distance > 0.0001) {
      const steer = dt ? 1 - Math.exp(-dt * 21) : 1
      state.x = mix(state.x, dx / distance, steer)
      state.z = mix(state.z, dz / distance, steer)
      cycle += Math.min(distance / stride, dt * 3.6)
    }
    state.step = cycle % 1
    state.run = mix(state.run, speed, damping)
    state.travel = dt ? distance / dt : 0
    return state
  }
  return state
}

// Constant-speed contact, followed by toe-off, foot clearance and heel strike.
// A contact occupying 40% of the cycle sweeps back exactly 40% of the stride.
export function paw() {
  return {
    shift: 0,
    lift: 0,
    roll: 0,
    load: 0,
    step(cycle, contact = 0.4) {
      const phase = cycle % 1
      if (phase < contact) {
        this.shift = contact * 0.5 - phase
        this.lift = 0
        this.roll = 0.48 * ease(phase / contact, 0.68, 1)
        this.load = sin((PI * phase) / contact)
      } else {
        const u = (phase - contact) / (1 - contact)
        this.shift = contact * (ease(u, 0.06, 0.9) - 0.5)
        this.lift = sin(PI * u) ** 1.5
        this.roll = 0.48 + 0.58 * arc(u, 0, 0.25, 0.55) - 0.63 * ease(u, 0.22, 0.68) + 0.15 * ease(u, 0.7, 1)
        this.load = 0
      }
      return this
    },
  }
}

const down = new Vector3(0, -1, 0),
  upper = new Quaternion(),
  lower = new Quaternion()
// Two-bone contact solve in the body's moving frame. Poles bend the
// elbows outward/back and the knees forward as the silverback changes stance.
const target = new Vector3(),
  pole = new Vector3(),
  axis = new Vector3(),
  local = new Quaternion()
export function plant(body, a, b, c, x, y, z, poleX, poleZ, power) {
  if (power <= 0) return
  const lengthA = -b.position.y,
    lengthB = -c.position.y
  local.copy(body.quaternion).invert()
  target.set(x, y, z).sub(body.position).applyQuaternion(local).sub(a.position)
  const d = max(0.01, min(target.length(), lengthA + lengthB - 0.002))
  target.normalize()
  pole.set(poleX, 0, poleZ).applyQuaternion(local)
  pole.addScaledVector(target, -target.dot(pole)).normalize()
  const projection = (d * d + lengthA * lengthA - lengthB * lengthB) / (2 * d)
  axis
    .copy(target)
    .multiplyScalar(projection)
    .addScaledVector(pole, Math.sqrt(max(0, lengthA * lengthA - projection * projection)))
  lower.setFromUnitVectors(down, target.multiplyScalar(d).sub(axis).normalize())
  upper.setFromUnitVectors(down, axis.normalize())
  a.quaternion.slerp(upper, power)
  b.quaternion.slerp(aimRotation.copy(upper).invert().multiply(lower), power)
  c.quaternion.slerp(lower.invert().multiply(local), power)
}
const aimRotation = new Quaternion()
