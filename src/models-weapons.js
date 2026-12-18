import { Sculpt, group, mesh, PI, sin, cos, tint, ease } from './models-mesh.js'

const leather = 0x793d26,
  hide = 0xad6033,
  wood = 0xbb7140,
  twine = 0xe1ba75
const steel = 0x91a3ba,
  edge = 0xdfebff,
  flint = 0x454057
const cache = new Map()

// All weapons have their grip at the origin and point up.
function forge(kind, compact) {
  const b = new Sculpt()
  if (compact) {
    if (kind === 'rock') b.oval(0x797887, 0, 0.117, 0, 0.168, 0.166, 0.182, 0, 0.211, 0.527, 5)
    if (kind === 'spear') {
      b.box(wood, 0, 0.177, 0, 0.081, 1.92, 0.081)
        .shard(steel, [0, 1.11, 0], [0, 1.56, 0], 0.063, 0.137)
        .shard(0xde3421, [0, 1.072, 0], [0, 0.864, 0.23], 0.061, 0.04)
    }
    if (kind === 'axe') {
      b.box(wood, 0, 0.177, 0, 0.088, 0.998, 0.088)
        .box(flint, 0, 0.588, -0.057, 0.147, 0.216, 0.515)
        .box(steel, 0, 0.559, -0.267, 0.086, 0.261, 0.166, 0, -0.261)
    }
    if (kind === 'sword') {
      b.box(leather, 0, 0, 0, 0.077, 0.432, 0.081)
        .box(0xffac34, 0, 0.184, 0, 0.109, 0.126, 0.426)
        .box(steel, 0, 0.659, 0, 0.079, 0.939, 0.171)
        .shard(edge, [0, 1.126, 0], [0, 1.283, 0], 0.041, 0.088)
    }
    return b.geometry()
  }
  if (kind === 'rock') {
    b.shape(
      0x64606b,
      [
        [-0.054, 0.101, 0.116, 0.018],
        [0.045, 0.191, 0.18],
        [0.174, 0.199, 0.177, -0.03],
        [0.247, 0.141, 0.136, -0.026, 0.016],
        [0.297, 0.101, 0.075, -0.028, 0.041],
      ],
      8,
      null,
      0.339
    )
      .oval(0x7c7780, -0.067, 0.171, 0.049, 0.107, 0.1, 0.112, 0, -0.272, 0.146)
      .shard(0xb7aa99, [-0.067, 0.116, 0.156], [-0.088, 0.25, 0.112], 0.014, 0.009)
      .shard(0xb7aa99, [-0.146, 0.106, 0.112], [-0.055, 0.13, 0.159], 0.012, 0.008)
      .shard(0x46404c, [-0.109, 0.136, 0.152], [-0.087, 0.221, 0.134], 0.009, 0.007)
    for (let i = 0; i < 12; i++) {
      const x = b.rand() * 0.176 - 0.098,
        y = 0.015 + b.rand() * 0.133
      b.oval(tint(0xa39d96, 0.346 + b.rand()), x, y, 0.163 - x * x * 1.618, 0.009, 0.006, 0.007, 0, 0, 0, 4)
    }
  } else if (kind === 'sword') {
    b.box(leather, 0, 0, 0, 0.075, 0.419, 0.088, 0.35)
      .box(0x875330, 0, 0.171, 0, 0.123, 0.09, 0.439, 0.29)
      .box(0xffc659, 0, 0.216, 0, 0.129, 0.053, 0.483, 0.34)
      .box(0xf49039, 0, 0.21, 0, 0.153, 0.157, 0.169, 0.26)
      .box(0x3dfff1, 0, 0.218, 0, 0.168, 0.091, 0.086, 0.26)
      .box(0xffc659, 0, -0.224, 0, 0.116, 0.103, 0.108, 0.29)
      .box(steel, 0, 0.718, 0, 0.068, 0.899, 0.164, 0.17)
      .box(flint, 0, 0.593, 0, 0.073, 0.57, 0.039)
    for (const s of [-1, 1]) {
      b.box(edge, 0, 0.69, s * 0.089, 0.04, 0.845, 0.039).box(
        edge,
        0,
        1.175,
        s * 0.052,
        0.046,
        0.195,
        0.037,
        0,
        -s * 0.351
      )
      for (let i = 0; i < 2; i++) b.box(twine, 0, (0.036 + i * 0.071) * s, 0, 0.081, 0.025, 0.094, 0.29)
    }
    b.box(edge, 0, 1.197, 0, 0.043, 0.155, 0.047)
  } else {
    const spear = kind === 'spear'
    b.box(wood, 0, 0.175, 0, 0.083, spear ? 1.911 : 0.939, 0.078, 0.31).box(
      hide,
      0,
      0.048,
      0,
      0.093,
      0.381,
      0.091,
      0.22
    )
    for (let i = 0; i < 3; i++) {
      b.box(leather, 0, 0.128 - 0.102 * i, 0, 0.098, 0.042, 0.096, 0.25, -0.2).box(
        twine,
        0,
        (spear ? 1.07 : 0.595) - 0.058 * i,
        0,
        0.116,
        0.056,
        0.123,
        0.21,
        i * 0.18
      )
    }
    for (let i = 0; i < 10; i++) {
      const x = -0.036 + b.rand() * 0.051,
        y = 0.212 + b.rand() * (spear ? 0.612 : 0.19)
      b.shard(tint(hide, 0.57 + b.rand()), [x, y, 0.037], [x + 0.004, y + 0.111, 0.037], 0.006, 0.004)
    }
    if (spear) {
      b.shape(
        steel,
        [
          [1.052, 0.057, 0.038],
          [1.214, 0.069, 0.162],
          [1.546, 0.001, 0.001],
        ],
        6
      )
        .shard(flint, [0, 1.128, 0], [0, 1.506, 0], 0.081, 0.037, 6)
        .box(0xe14429, 0, 0.925, 0, 0.115, 0.075, 0.108, 0.18)
        .shard(0xda3524, [0, 0.941, 0], [0.213, 0.709, 0.141], 0.073, 0.038)
        .shard(0xfb5425, [0, 0.942, 0], [0.248, 0.758, 0.105], 0.058, 0.024)
      for (const s of [-1, 1]) b.shard(edge, [0, 1.202, s * 0.136], [0, 1.552, 0], 0.025, 0.033)
    } else {
      b.box(flint, 0, 0.57, 0, 0.158, 0.213, 0.423, 0.36)
        .box(steel, 0, 0.539, -0.212, 0.121, 0.278, 0.219, 0.4, -0.178)
        .box(edge, 0, 0.507, -0.307, 0.071, 0.301, 0.078, 0.26, -0.201)
        .box(0x685e67, 0, 0.561, 0.162, 0.172, 0.127, 0.185, 0.26)
        .box(twine, 0, 0.584, 0, 0.174, 0.103, 0.097, 0.19, 0.12)
    }
  }
  return b.geometry()
}

export function createWeapon(kind = 'rock', compact = false) {
  const g = group()
  const key = compact ? 'npc-' + kind : kind
  if (!cache.has(key)) cache.set(key, forge(kind, compact))
  mesh(g, cache.get(key))
  return g
}

export function createForearm() {
  const arm = group()
  const skin = 0xc7784e,
    lit = 0xe39862,
    crease = 0x9f593c
  const b = new Sculpt()
  b.oval(skin, 0.067, -0.144, 0.366, 0.128, 0.128, 0.388, -0.156, 0.414, 0.235, 11)
    .oval(crease, 0.042, -0.077, 0.235, 0.137, 0.138, 0.169, -0.153, 0.392, 0.236, 11)
    .box(leather, 0.041, -0.071, 0.214, 0.243, 0.254, 0.203, 0.629, 0.401, 0.167, -0.15)
    .box(hide, 0.023, -0.031, 0.142, 0.243, 0.248, 0.062, 0.574, 0.41, 0.16, -0.15)
    .box(twine, 0.013, -0.004, 0.085, 0.221, 0.209, 0.034, 0.488, 0.41, 0.16, -0.15)
    .oval(skin, 0.042, 0.022, -0.061, 0.099, 0.111, 0.091, 0, 0.066, 0.094)
  for (let i = 0; i < 4; i++) {
    b.oval(
      i === 0 ? lit : skin,
      -0.024,
      0.094 - i * 0.045,
      -0.096,
      0.083,
      0.027,
      0.059,
      0.048,
      0,
      0.111
    ).oval(i === 0 ? lit : skin, -0.071, 0.09 - i * 0.045, -0.069, 0.029, 0.027, 0.059, 0.096, -0.113, 0.126)
  }
  for (let i = 0; i < 4; i++) {
    const z = 0.144 + i * 0.048,
      x = 0.023 + i * 0.009,
      y = -0.031 - i * 0.019
    b.box(
      [hide, 0x552e23, 0x8f462a, twine][i],
      x,
      y,
      z,
      0.276,
      0.279,
      0.049,
      0.406,
      0.42,
      0.162,
      -0.155
    ).oval(0xe9a743, x - 0.076, y + 0.134, z + 0.041, 0.013, 0.011, 0.012)
  }
  for (let i = 0; i < 3; i++) {
    const z = 0.321 + i * 0.024
    b.shard(0xdb9379, [-0.034, -0.071 - i * 0.009, z], [0.043, -0.015 - i * 0.012, z + 0.04], 0.007, 0.008)
  }
  b.oval(lit, -0.074, 0.065, -0.021, 0.038, 0.044, 0.079, 0, 0.516, -0.32).oval(
    0xf3b97d,
    -0.095,
    0.09,
    -0.04,
    0.019,
    0.016,
    0.031,
    0,
    0.431,
    -0.308
  )
  b.build(arm).castShadow = false
  return arm
}

export function createHands() {
  const root = group(),
    arm = createForearm()
  root.add(arm)
  const grip = group(arm, 0, 0.004, -0.059)
  let weapon, item
  root.userData.equip = (kind) => {
    if (item === kind) return
    item = kind
    grip.clear()
    weapon = null
    if (!kind) return
    weapon = createWeapon(kind)
    grip.add(weapon)
    weapon.traverse((o) => (o.castShadow = false))
    weapon.position.set(-0.035, 0.055, -0.074)
    weapon.rotation.x = kind === 'spear' ? -0.809 : kind === 'rock' ? -0.718 : -0.774
    weapon.rotation.z = kind === 'sword' ? 0.22 : kind === 'spear' ? -0.018 : 0.079
    weapon.rotation.y = kind === 'axe' ? 0.47 : kind === 'spear' ? -0.83 : 0
    weapon.scale.setScalar(kind === 'rock' ? 0.84 : 1)
  }
  root.userData.animate = (t, action = 'idle', phase = 0, speed = 0) => {
    const arch = sin(phase * PI),
      step = t * 10.4
    const run = action === 'run' ? speed : 0
    const attack = action === 'attack',
      spear = item === 'spear' && attack
    const wind = attack || action === 'throw' ? ease(phase, 0, 0.26) * ease(phase, 0.478, 0.26) : 0
    const swing = attack && !spear ? ease(phase, 0.236, 0.51) * ease(phase, 1, 0.612) : 0
    const stab = spear ? ease(phase, 0.176, 0.45) * ease(phase, 0.986, 0.498) : 0
    const toss = action === 'throw' ? ease(phase, 0.266, 0.462) * ease(phase, 1, 0.566) : 0
    const hurt = action === 'hurt' ? arch : 0
    const drop = action === 'dead' ? phase : 0
    const bob = sin(t * 2.3)
    arm.position.set(
      0.377 + 0.018 * run * cos(step) - 0.244 * swing - 0.155 * stab - 0.124 * toss + 0.079 * wind,
      -0.317 +
        0.031 * run * sin(step * 2) +
        0.007 * bob +
        0.112 * wind -
        0.104 * swing +
        0.099 * stab +
        0.101 * toss -
        0.148 * hurt -
        0.744 * drop,
      -0.646 + 0.042 * run * sin(step) + 0.095 * wind - 0.184 * swing - 0.399 * stab - 0.238 * toss
    )
    arm.rotation.set(
      0.037 * bob + 0.118 * run * sin(step) + 0.617 * wind - 0.544 * swing - 0.267 * stab - 0.76 * toss,
      0.079 + 0.203 * run * cos(step) + 0.179 * stab + 0.774 * swing,
      -0.046 + 0.049 * bob - 0.156 * run - 0.33 * wind + 0.918 * swing - 0.223 * toss
    )
    if (weapon) weapon.visible = action !== 'throw' || phase < 0.434 || phase > 0.885
  }
  root.userData.equip('rock')
  root.userData.animate(0)
  return root
}
