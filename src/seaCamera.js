import * as T from 'three'

const { sin, cos, atan2, min, max } = Math
const { smoothstep, damp } = T.MathUtils

// Lead the next bend of the chart rather than spinning the horizon through
// the full range of the rudder. The offset eases toward the active gate.
export function chaseCamera(camera, settings) {
  const target = new T.Vector3()
  let previous = -1,
    heading = 0,
    turn = 0,
    turbo = 0,
    danger = 0,
    hull = 100,
    hit = 0
  function reset() {
    previous = -1
  }
  function update(p, battle) {
    const v = p.voyage
    const dt = previous < 0 ? 0 : min(0.12, max(0, v.age - previous))
    const motion = settings.motion !== false
    const intro = motion ? 1 - smoothstep(v.age, 0.32, 2.32) : 0
    const lead = v.course.sample(v.progress + 4)
    const gate = v.course.gates.find((g) => !g.state)
    const threat =
      ['banana', 'boulder'].includes(battle?.boss?.telegraph?.type) ||
      battle?.sharks?.some((s) => s.telegraph?.type === 'bite')
    if (previous < 0) {
      heading = v.heading
      turbo = turn = danger = hit = 0
      hull = p.hull
    }
    previous = v.age
    if (p.hull < hull) hit = 1
    hull = p.hull
    hit = damp(hit, 0, 6.8, dt)
    turbo = damp(turbo, smoothstep(v.turbo, 0, 0.41), 11, dt)
    danger = damp(danger, threat ? 1 : 0, 8, dt)
    turn = damp(turn, v.steer, 5.8, dt)
    const targetAngle = lead.a - (motion ? 0.14 : 0) * turn
    const delta = atan2(sin(targetAngle - heading), cos(targetAngle - heading))
    heading += damp(0, delta, 7, dt)
    const wide = smoothstep(camera.aspect, 1.72, 2.2)
    const radius = 13.4 + wide * 0.63 + (motion ? turbo * 0.66 : 0)
    const offset = 3.02 + intro * 3.5 + wide * 0.35
    const height = 9.42 + danger * 1.19 - intro * 2.15
    const sx = sin(heading),
      sz = cos(heading)
    const shake = motion ? hit * sin(v.age * 71) * 0.18 : 0
    camera.position.set(p.x - radius * sx - offset * sz, height + shake, p.z - radius * sz + offset * sx)
    const distance = 8.5 + intro * 1.4
    // Bias slightly toward the upcoming repair lane, but keep the stern
    // above the bottom HUD even on very short landscape screens.
    const guide = gate ? smoothstep(gate.s - v.progress, 4, 16) * 0.24 : 0
    const lane = v.offset * 0.69 + (gate ? gate.lane * guide : 0)
    const ahead = v.course.sample(v.progress + distance, lane)
    target.set(ahead.x, 2.1 - wide * 0.92 + intro * 0.99, ahead.z)
    camera.lookAt(target)
    if (motion) camera.rotateZ(0.026 * turn + shake * 0.074)
    camera.fov = 72 + wide * 2 + (motion ? turbo * 7 + hit * 2 : 0)
    camera.updateProjectionMatrix()
    return { turn, turbo, danger, hit }
  }
  return { reset, update }
}
