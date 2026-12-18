import * as T from 'three'
import { ease, mix, sin, cos, PI } from './models-mesh.js'
import { arc, envelope } from './models-motion.js'

// Phase, wrist position delta, elbow-to-hand rotation delta, and grip tilt.
// Every melee action passes through the reticle at the 44% simulation cue.
// The other hand is animated separately against the actual moving bow nock.
const rest = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
const settle = [1, ...rest.slice(1)]
const jab = [
  rest,
  [0.18, 0.045, -0.028, 0.094, 0.152, -0.096, -0.13, 0, 0, 0],
  [0.283, 0.041, 0.02, 0.062, 0.032, -0.042, 0.134, 0, 0, 0],
  [0.44, -0.268, 0.209, -0.292, -0.279, 0.381, 0.819, 0, 0, 0],
  [0.502, -0.281, 0.192, -0.274, -0.296, 0.43, 0.86, 0, 0, 0],
  [0.691, -0.198, 0.028, -0.057, -0.152, 0.295, 0.468, 0, 0, 0],
  [0.876, 0.01, -0.016, 0.044, 0.068, -0.023, -0.033, 0, 0, 0],
  settle,
]
const hook = [
  rest,
  [0.22, 0.116, 0.068, 0.087, 0.095, -0.205, 0.318, 0, 0, 0],
  [0.34, 0.054, 0.139, -0.077, -0.164, 0.079, 0.683, 0, 0, 0],
  [0.445, -0.298, 0.192, -0.156, -0.271, 0.623, 1.22, 0, 0, 0],
  [0.54, -0.431, 0.09, -0.092, -0.411, 0.831, 1.43, 0, 0, 0],
  [0.773, -0.174, -0.077, 0.049, 0.064, 0.282, 0.617, 0, 0, 0],
  settle,
]
const crush = [
  rest,
  [0.16, 0.081, 0.047, 0.076, 0.256, -0.123, -0.18, 0.123, 0, -0.072],
  [0.263, 0.061, 0.167, 0.047, 0.466, -0.094, -0.31, 0.274, 0, 0.017],
  [0.434, -0.238, 0.127, -0.231, -0.214, 0.327, 0.448, -0.27, 0.062, 0.077],
  [0.537, -0.321, -0.014, -0.208, -0.381, 0.509, 0.746, -0.399, 0.129, 0.191],
  [0.682, -0.251, -0.089, -0.071, -0.19, 0.39, 0.503, -0.311, 0, 0.094],
  [0.872, -0.033, -0.019, 0.021, 0.041, 0.048, 0.154, -0.029, 0, 0.018],
  settle,
]
const cleave = [
  rest,
  [0.183, 0.084, 0.113, 0.071, 0.504, -0.084, -0.427, 0.149, 0.123, -0.233],
  [0.293, 0.088, 0.188, -0.011, 0.753, -0.086, -0.473, 0.385, 0.147, -0.217],
  [0.435, -0.161, 0.027, -0.261, -0.238, 0.223, 0.413, -0.252, -0.012, 0.176],
  [0.557, -0.251, -0.073, -0.146, -0.487, 0.49, 0.612, -0.594, -0.024, 0.227],
  [0.702, -0.153, -0.091, -0.026, -0.19, 0.381, 0.261, -0.281, 0, 0.162],
  [0.901, 0.014, -0.003, 0.044, 0.128, 0.046, 0.026, 0.074, 0, -0.042],
  settle,
]
const slash = [
  rest,
  [0.151, 0.079, 0.012, 0.042, 0.173, -0.226, -0.624, 0.052, -0.159, -0.313],
  [0.262, 0.111, 0.098, 0.015, 0.246, -0.231, -0.769, 0.131, -0.236, -0.413],
  [0.417, -0.097, 0.091, -0.251, -0.128, 0.093, 0.262, -0.308, -0.143, 0.031],
  [0.535, -0.374, -0.01, -0.191, -0.361, 0.777, 1.097, -0.537, 0.064, 0.072],
  [0.68, -0.36, -0.081, -0.104, -0.122, 1.016, 1.346, -0.261, 0.141, 0.166],
  [0.867, -0.043, -0.013, 0.061, 0.148, 0.137, 0.17, 0.091, 0.051, -0.179],
  settle,
]
const riposte = [
  rest,
  [0.154, -0.27, -0.036, 0.036, -0.113, 0.612, 1.04, -0.281, 0.235, 0.311],
  [0.259, -0.389, 0.043, -0.013, -0.133, 0.81, 1.341, -0.262, 0.327, 0.341],
  [0.437, -0.192, 0.068, -0.287, -0.189, 0.072, 0.198, -0.289, 0.033, -0.277],
  [0.548, 0.063, 0.085, -0.181, -0.062, -0.201, -0.527, -0.105, -0.24, -0.351],
  [0.704, 0.131, 0.113, -0.039, 0.143, -0.26, -0.884, 0.123, -0.404, -0.531],
  [0.871, 0.036, -0.022, 0.047, 0.079, -0.051, 0.018, 0.053, -0.04, 0.036],
  settle,
]
const thrust = [
  rest,
  [0.211, 0.052, -0.002, 0.143, 0.081, -0.071, -0.139, -0.014, -0.081, -0.031],
  [0.328, -0.057, 0.049, -0.023, -0.052, 0.059, 0.029, -0.143, 0, 0.014],
  [0.446, -0.252, 0.16, -0.388, -0.111, 0.139, 0.146, -0.398, -0.118, -0.032],
  [0.55, -0.258, 0.157, -0.346, -0.124, 0.158, 0.163, -0.415, -0.099, -0.012],
  [0.81, -0.048, 0.051, 0.076, 0.021, 0.097, 0.053, -0.064, -0.028, 0.149],
  settle,
]
const toss = [
  rest,
  [0.243, 0.081, 0.113, 0.121, 0.427, -0.101, -0.248, 0.241, 0.21, -0.323],
  [0.346, 0.067, 0.172, 0.029, 0.346, 0.051, -0.231, -0.035, 0.258, -0.173],
  [0.449, -0.216, 0.183, -0.302, -0.184, 0.141, 0.107, -0.381, -0.036, -0.172],
  [0.543, -0.236, 0.063, -0.28, -0.369, 0.46, 0.227, -0.317, 0, 0],
  [0.709, 0.042, -0.099, 0.074, 0.217, 0.061, -0.06, 0.058, 0, 0],
  [0.851, 0.02, 0.092, -0.032, 0.186, -0.086, -0.086, 0.066, 0, 0.012],
  [0.92, -0.028, 0.027, 0.082, 0.121, 0.046, 0.08, 0.073, 0, 0.068],
  settle,
]
const loose = [
  rest,
  [0.173, -0.117, 0.063, -0.036, -0.061, 0.027, 0.094, 0.032, -0.043, 0.079],
  [0.337, -0.206, 0.129, -0.151, -0.151, 0.062, 0.24, 0.167, -0.178, 0.077],
  [0.442, -0.22, 0.138, -0.17, -0.159, 0.064, 0.237, 0.175, -0.188, 0.058],
  [0.508, -0.189, 0.163, -0.219, -0.059, 0.098, 0.141, 0.131, -0.091, 0.093],
  [0.659, -0.154, 0.023, -0.091, -0.02, 0.086, 0.017, -0.054, -0.051, -0.042],
  [0.813, -0.064, -0.054, 0.021, 0.066, 0.003, -0.07, -0.133, 0.049, -0.128],
  settle,
]

// Cubic Hermite interpolation with limited tangents. At a reversal the
// velocity passes through zero. Between adjacent poses the wrist follows
// through without pausing on every keyframe.
function pose(keys, p, out) {
  let i = 1
  while (i < keys.length - 1 && p > keys[i][0]) i++
  const a = keys[i - 1],
    b = keys[i],
    before = keys[i - 2] || a,
    after = keys[i + 1] || b
  const h = b[0] - a[0],
    u = (p - a[0]) / h,
    v = 1 - u
  for (let j = 1; j < 10; j++) {
    const delta = b[j] - a[j]
    const m0 = (a[j] - before[j]) * delta <= 0 ? 0 : ((b[j] - before[j]) * h) / (b[0] - before[0])
    const m1 = (after[j] - b[j]) * delta <= 0 ? 0 : ((after[j] - a[j]) * h) / (after[0] - a[0])
    out[j] = a[j] + delta * u * u * (3 - 2 * u) + v * u * (v * m0 - u * m1)
  }
}

// Sample the blade's actual swept surface in view space. An abrupt change of
// weapons or unusually slow frame clears the strip instead of drawing a jump.
function trail(root) {
  const count = 7,
    geometry = new T.BufferGeometry(),
    indices = []
  const points = new T.BufferAttribute(new Float32Array(count * 6), 3)
  const colors = new T.BufferAttribute(new Float32Array(count * 8), 4)
  for (let i = 0; i < count; i++) {
    const a = 2 * i
    const intensity = (1 - i / count) ** 2
    colors.setXYZW(a, 1, 1, 1, intensity * 0.04)
    colors.setXYZW(a + 1, 1, 1, 1, intensity * 0.65)
    if (i > 0) indices.push(a - 2, a - 1, a, a, a - 1, a + 1)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', points)
  geometry.setAttribute('color', colors)
  const m = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  )
  m.material.forceSinglePass = true
  m.frustumCulled = false
  root.add(m)
  const v = new T.Vector3()
  const local = new T.Matrix4()
  let n = 0
  return (weapon, kind, p, dt) => {
    if (!weapon || p < 0.253 || p > 0.764 || dt > 0.112) {
      n = 0
      m.visible = false
      return
    }
    weapon.updateWorldMatrix(true, false)
    local.copy(root.matrixWorld).invert().multiply(weapon.matrixWorld)
    const axe = kind === 'axe' || kind === 'enchantedAxe' || kind === 'pickaxe'
    const len = kind === 'woodSword' ? 1.044 : kind === 'stoneSword' ? 1.124 : 1.321
    points.array.copyWithin(6, 0, points.array.length - 6)
    v.set(0, axe ? 0.479 : 0.391, 0)
      .applyMatrix4(local)
      .toArray(points.array)
    v.set(0, axe ? 0.666 : len, axe ? -0.336 : 0)
      .applyMatrix4(local)
      .toArray(points.array, 3)
    n = Math.min(n + 1, count)
    points.needsUpdate = true
    m.visible = n > 1
    geometry.setDrawRange(0, (n - 1) * 6)
    m.material.opacity = envelope(p, 0.267, 0.427, 0.497, 0.751) * (kind.startsWith('enchanted') ? 1 : 0.55)
    m.material.color.set(kind === 'enchantedSword' ? 0xff8445 : kind === 'enchantedAxe' ? 0x6efbff : 0xffffff)
  }
}

const empty = {}
const heldAngles = {
  wood: [0.387, -0.429, 0.323],
  planks: [-0.453, -0.571, 0.287],
  stone: [0.352, -0.843, 0.009],
  iron: [0.354, -0.637, 0.082],
  berries: [-0.243, -0.128, 0.061],
}
export function armMotion(root, arm, grip, freeHand) {
  const sweep = trail(root)
  const q = new Float32Array(10)
  let last = -1,
    lastAction = '',
    previous = 0,
    variant = 0,
    comboUntil = 0,
    grounded = true
  let cycle = 0,
    pace = 0,
    weight = 0,
    land = 0,
    kick = 0,
    power = 0,
    equipTime = 0,
    turnX = 0,
    turnY = 0
  let weapon, kind, blade, spear, archer, axe, baseX, baseY, baseZ
  function set(next, mesh) {
    weapon = mesh
    kind = next || 'hand'
    blade = kind.endsWith('Sword') || kind === 'sword'
    axe = kind === 'axe' || kind === 'enchantedAxe' || kind === 'pickaxe'
    archer = kind === 'bow' || kind === 'enchantedBow'
    spear = kind === 'spear'
    baseX = archer ? 0.124 : spear ? -0.809 : kind === 'rock' ? -0.502 : -0.774
    baseY = archer ? 0.284 : axe ? 0.67 : spear ? -0.83 : blade ? 0.54 : kind === 'rock' ? 0.097 : 0
    baseZ = archer ? -0.442 : blade ? 0.22 : spear ? -0.018 : 0.079
    if (heldAngles[kind]) [baseX, baseY, baseZ] = heldAngles[kind]
    equipTime = last > 0 ? 1 : 0
    variant = 0
    comboUntil = 0
  }
  root.userData.impact = (intensity = 1) => {
    kick = 1
    power = Math.min(1.3, intensity)
  }
  root.userData.reset = () => {
    last = -1
    lastAction = ''
    previous = 0
    comboUntil = 0
    variant = 0
    grounded = true
    cycle = pace = weight = land = kick = equipTime = turnX = turnY = 0
    freeHand.visible = false
  }
  root.userData.animate = (t, action = 'idle', phase = 0, speed = 0, opts = empty) => {
    const dt = last < 0 || t < last ? 0 : Math.min(0.1, t - last)
    last = t
    const gain = opts.motion === false ? 0.25 : 1
    const attack = action === 'attack',
      shot = action === 'shoot',
      throwing = action === 'throw'
    const p = attack || shot || throwing ? Math.max(0, Math.min(1, phase)) : 0
    if (attack && (lastAction !== action || p < previous)) {
      variant = comboUntil > t ? 1 - variant : 0
      comboUntil = t + 0.807
    }
    previous = p
    lastAction = action
    const skip = shot || attack || throwing
    const moving = skip ? 0.21 : 1
    const down = opts.grounded !== false
    const sprint = opts.sprint ? 1 : 0
    if (down && !grounded) land = 1
    grounded = down
    const strafe = opts.strafe || 0
    const damp = dt ? 1 - Math.exp(-dt * 15) : 1
    pace = mix(pace, down ? speed : 0.161, damp)
    weight = mix(weight, down ? 0 : Math.max(-1, Math.min(1, (opts.vy || 0) / 8)), damp)
    cycle += dt * (7.94 + sprint * 3.91) * (0.71 + 0.29 * pace)
    const run = pace * gain * moving
    const armSwing = sin(cycle) * run
    const lift = sin(cycle * 2 - 0.35) * run
    const breathing = sin(2.44 * t) * gain * moving
    const shake = (opts.pain || 0) * gain
    turnX = mix(
      turnX,
      Math.max(-0.153, Math.min(0.153, ((opts.dx || 0) * 0.024) / Math.max(0.008, dt))),
      damp
    )
    turnY = mix(turnY, Math.max(-0.12, Math.min(0.12, ((opts.dy || 0) * 0.022) / Math.max(0.008, dt))), damp)
    const dash = sin(PI * (opts.dash || 0)) * gain * moving
    const vault = sin(PI * (opts.vault || 0)) * moving
    const rebound = arc(1 - land, 0.048, 0.283, 1) * gain
    const recoil = kick * power * gain
    const draw = equipTime * moving
    const ready = archer ? 1 : 0
    const sequence = shot
      ? loose
      : throwing
        ? toss
        : spear
          ? thrust
          : blade
            ? variant
              ? riposte
              : slash
            : axe
              ? cleave
              : kind === 'rock'
                ? variant
                  ? hook
                  : crush
                : variant
                  ? hook
                  : jab
    pose(sequence, p, q)
    arm.position.set(
      0.377 +
        q[1] +
        0.042 * armSwing +
        0.013 * lift -
        0.049 * strafe * run +
        0.092 * dash -
        0.094 * vault -
        turnX * 0.34 * gain +
        0.043 * recoil,
      -0.317 +
        q[2] +
        0.041 * lift +
        0.008 * breathing -
        0.03 * run * sprint -
        0.137 * dash -
        0.129 * vault -
        0.074 * weight -
        0.119 * rebound -
        0.218 * draw -
        0.095 * shake +
        0.022 * turnY +
        0.029 * recoil -
        0.012 * ready,
      -0.646 +
        q[3] -
        0.134 * ready +
        0.071 * armSwing -
        0.046 * run * sprint +
        0.098 * dash +
        0.098 * vault +
        0.062 * draw +
        0.044 * weight +
        0.082 * recoil
    )
    arm.rotation.set(
      q[4] +
        0.036 * breathing +
        0.085 * lift +
        0.069 * armSwing -
        0.112 * dash -
        0.323 * vault -
        0.166 * weight -
        0.19 * rebound -
        0.478 * draw +
        0.141 * recoil +
        0.069 * shake * sin(t * 31),
      0.079 +
        q[5] +
        0.184 * armSwing +
        0.128 * run * sprint +
        0.251 * vault +
        0.174 * strafe * run -
        0.156 * draw -
        turnX * gain,
      -0.046 +
        q[6] +
        0.041 * breathing -
        0.245 * run -
        0.425 * run * sprint -
        0.638 * dash +
        0.304 * vault +
        0.242 * draw +
        0.171 * recoil
    )
    grip.rotation.set(
      q[7] + 0.041 * armSwing + 0.097 * weight + 0.049 * recoil + turnY * gain,
      q[8] + 0.076 * lift,
      q[9] - 0.091 * strafe * run
    )
    if (weapon) {
      weapon.rotation.set(baseX, baseY, baseZ)
      weapon.visible = !throwing || p < 0.439 || p > 0.858
      const string = shot ? envelope(p, 0.032, 0.388, 0.449, 0.507) : 0
      weapon.userData.animate?.(t, string, shot && p > 0.446 && p < 0.807)
    }
    freeHand.visible = shot && !opts.torch && p > 0.011 && p < 0.684
    if (freeHand.visible) {
      const nock = weapon?.getObjectByName('nock')
      if (nock) {
        nock.getWorldPosition(freeHand.position)
        root.worldToLocal(freeHand.position)
        const pull = envelope(p, 0.011, 0.239, 0.44, 0.684)
        freeHand.position.x -= 0.078 + 0.64 * (1 - pull)
        freeHand.position.y -= 0.052 + 0.559 * (1 - pull)
        freeHand.position.z += 0.05 + 0.226 * arc(p, 0.452, 0.513, 0.679)
        freeHand.rotation.set(0.83, -1.13, -0.094)
      }
    }
    sweep(weapon, kind, gain > 0.5 && attack && (blade || axe) ? p : 0, dt)
    land = Math.max(0, land - dt * 3.57)
    kick = Math.max(0, kick - dt * 7.6)
    equipTime = Math.max(0, equipTime - dt * 4.42)
  }
  return set
}
