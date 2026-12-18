import { Group, MathUtils } from 'three'
import { createForearm, createWeapon } from './models-weapons.js'
import { weapons } from './rules.js'

// A low, mirrored carry keeps the off-hand blade below the aiming line.
// The elbow, grip, nocked arrow and enchanted particles move as one unit.
export function createSpare() {
  const root = new Group()
  const wrist = createForearm()
  wrist.scale.set(-0.83, 0.83, 0.83)
  const grip = new Group()
  grip.position.set(-0.035, 0.059, -0.133)
  wrist.add(grip)
  root.add(wrist)
  root.visible = false

  const rack = new Map()
  let current,
    held,
    previous,
    pace = 0,
    flight = 0,
    stride = 0,
    draw = 0
  function equip(kind) {
    grip.clear()
    current = kind
    held = rack.get(kind)
    if (!held) {
      held = createWeapon(kind)
      held.traverse((o) => {
        o.castShadow = false
      })
      if (weapons[kind].bow) held.rotation.set(-0.42, 0.46, -0.16)
      else if (kind === 'rock') {
        held.scale.setScalar(0.84)
        held.rotation.set(-0.65, 0.16, 0.07)
      } else if (kind === 'spear') held.rotation.set(-1.13, -0.81, -0.084)
      else if (kind.endsWith('Sword')) held.rotation.set(-0.98, 0.52, 0.08)
      else held.rotation.set(-0.88, 0.66, 0.085)
      rack.set(kind, held)
    }
    grip.add(held)
  }

  root.userData.update = (t, p) => {
    const kind = p.offhand
    const reset = previous === undefined || t < previous
    const dt = reset ? 0 : Math.min(0.1, t - previous)
    previous = t
    if (!kind || kind === 'torch' || kind === 'hand' || kind === p.weapon || !weapons[kind]) {
      root.visible = false
      return
    }
    if (!root.visible || reset || kind !== current) {
      if (kind !== current) equip(kind)
      root.visible = true
      draw = reset ? 0 : 1
      pace = flight = stride = 0
    }

    const weight = !p.boat && p.grounded !== false ? p.speed || 0 : 0
    pace = MathUtils.damp(pace, weight, 12, dt)
    flight = MathUtils.damp(flight, MathUtils.clamp((p.vy || 0) / 9, -1, 1), 13, dt)
    stride += dt * (7.9 + 3.9 * pace)
    draw = Math.max(0, draw - dt * 4.6)
    const lower = draw * draw * (3 - 2 * draw)
    const swing = Math.sin(stride) * pace
    const breath = Math.sin(t * 2.44)
    const bounce = Math.sin(2 * stride - 0.35) * pace
    wrist.position.set(
      -0.495 + 0.023 * swing,
      -0.389 + 0.006 * breath + 0.024 * bounce - 0.04 * flight - 0.29 * lower,
      -0.697 - 0.034 * swing + 0.044 * lower
    )
    wrist.rotation.set(
      0.02 * breath + 0.047 * bounce - 0.054 * flight - 0.56 * lower,
      -0.054 + 0.071 * swing,
      0.048 + 0.049 * pace + 0.12 * lower
    )
    held.userData.animate?.(t, 0, false)
  }
  return root
}
