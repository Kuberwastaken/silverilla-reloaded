import { armMotion } from './models-first-person.js'
import { sword, pick, cursedAxe, arrow, bow, stringBow, enchant } from './models-arsenal.js'
import { Sculpt, group, mesh, tint } from './models-mesh.js'

const leather = 0x793d26,
  hide = 0xad6033,
  wood = 0xbb7140,
  twine = 0xe1ba75
const steel = 0x91a3ba,
  edge = 0xdfebff,
  flint = 0x454057
const cache = new Map()

// A hand-sized split flint. Only the exposed voxel faces go into the mesh.
// The quartz vein and the dark edge underneath it follow the chipped surface.
function stone(b) {
  const size = 0.041
  const inside = (x, y, z) => {
    const dx = x - 0.204 * y + 0.092 * z,
      dy = y + 0.176 * z,
      dz = z + 0.06 * x
    return (
      (dx * dx) / 23 + (dy * dy) / 14 + (dz * dz) / 18 <= 1 &&
      y + x < 6 &&
      z - x < 6 &&
      x + z < 6 &&
      x - y < 6 &&
      y - z < 5
    )
  }
  for (let x = -5; x <= 5; x++)
    for (let y = -4; y <= 4; y++)
      for (let z = -4; z <= 4; z++) {
        if (!inside(x, y, z)) continue
        const seam = x + Math.floor((y + z) * 0.55)
        let shade = 0.94 + 0.12 * y + 0.07 * z + 0.29 * (b.rand() - 0.5)
        if (seam === 0 && z > 0 && y > -2) shade *= 1.8
        if (seam === 1 && z > 1) shade *= 0.58
        const stone = tint(b.rand() > 0.87 ? 0x958a91 : 0x868398, shade)
        for (let axis = 0; axis < 3; axis++)
          for (const side of [-1, 1]) {
            const n = [x, y, z]
            n[axis] += side
            if (inside(...n)) continue
            const light = axis === 1 ? (side === 1 ? 1.22 : 0.72) : axis === 2 ? 1.01 : 0.87
            const base = b.positions.length / 3
            for (const [u, v] of [
              [-0.5, -0.5],
              [0.5, -0.5],
              [0.5, 0.5],
              [-0.5, 0.5],
            ]) {
              const vertex = [x, y, z]
              vertex[axis] += 0.5 * side
              vertex[(axis + 1) % 3] += u * side
              vertex[(axis + 2) % 3] += v
              b.positions.push(vertex[0] * size, vertex[1] * size + 0.12, vertex[2] * size - 0.014)
              b.colors.push(stone.r * light, stone.g * light, stone.b * light)
            }
            b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
          }
      }
  return b.geometry()
}

// All weapons have their grip at the origin and point up.
function forge(kind, compact) {
  const b = new Sculpt()
  if (kind === 'arrow') return arrow()
  if (kind === 'bow' || kind === 'enchantedBow') return bow(kind === 'enchantedBow')
  if (kind === 'pickaxe') return pick()
  if (kind === 'enchantedAxe') return cursedAxe()
  if (kind.endsWith('Sword')) return sword(kind)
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
  if (kind === 'rock') return stone(b)
  if (kind === 'sword') return sword('ironSword')
  else {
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
  if (!kind || kind === 'hand') return g
  const key = compact ? 'npc-' + kind : kind
  if (!cache.has(key)) cache.set(key, forge(kind, compact))
  mesh(g, cache.get(key))
  const magic = kind.startsWith('enchanted') ? enchant(g, kind) : null
  const draw = kind === 'bow' || kind === 'enchantedBow' ? stringBow(g, createWeapon('arrow'), !!magic) : null
  if (magic || draw) {
    g.userData.animate = (t, drawn, release) => {
      magic?.(t)
      draw?.(t, drawn, release)
    }
    g.userData.animate(0)
  }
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
  b.oval(0xb46a45, 0.151, -0.292, 0.742, 0.122, 0.117, 0.39, -0.156, 0.411, 0.235, 11)
  b.build(arm).castShadow = false
  return arm
}

export function createHands() {
  const root = group(),
    arm = createForearm()
  root.add(arm)
  const grip = group(arm, 0, 0.004, -0.059)
  const freeHand = createForearm()
  freeHand.scale.set(-0.787, 0.787, 0.824)
  root.add(freeHand)
  const set = armMotion(root, arm, grip, freeHand)
  const gear = new Map()
  let item
  root.userData.equip = (kind) => {
    if (item === kind) return
    item = kind
    grip.clear()
    if (!kind || kind === 'hand') return set(kind, null)
    if (!gear.has(kind)) {
      const weapon = createWeapon(kind)
      weapon.traverse((o) => (o.castShadow = false))
      weapon.position.set(-0.035, 0.055, -0.074)
      weapon.scale.setScalar(kind === 'rock' ? 0.84 : 1)
      gear.set(kind, weapon)
    }
    const equipped = gear.get(kind)
    grip.add(equipped)
    set(kind, equipped)
  }
  root.userData.equip('rock')
  root.userData.animate(0)
  return root
}
