import * as T from 'three'
import { Sculpt, group, sin, cos, PI, ease, tint, blendActions } from './models-mesh.js'
import { createWeapon } from './models-weapons.js'

const skins = [0xae5c35, 0xf2b486, 0x743e29, 0xbb734a, 0xd58c5b, 0x60332b, 0xf6bc98, 0x934825]
const paints = [0xff5332, 0x2bb6ba, 0xfcd034, 0xecebc9, 0xbf2018, 0xff9022]
const hair = [0x221b23, 0x532c1e, 0x19151e, 0x703324, 0xa97d42, 0x342328, 0x453330]
const leather = 0x623224,
  rawhide = 0xae6533,
  bone = 0xffdeb2,
  gold = 0xf1ad46
const variants = new Map()
const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 })

// Rigid skinning keeps an entire articulated contestant in one draw call.
// The same bind pose and pivots work on both levels of detail.
function sculpt(index, close) {
  const b = new Sculpt(),
    joints = [],
    weights = []
  const skin = skins[index % skins.length],
    shade = tint(skin, 0.71),
    light = tint(skin, 1.17)
  const dye = paints[(index * 5 + 2) % paints.length],
    curls = hair[(index * 3) % hair.length]
  const hide = tint(rawhide, 0.44 + (index % 4) * 0.23)
  function bind(id) {
    while (joints.length / 4 < b.positions.length / 3) {
      joints.push(id, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
  }

  b.shape(
    skin,
    [
      [0.76, 0.164, 0.115],
      [0.987, 0.146, 0.098],
      [1.196, 0.222, 0.146],
      [1.335, 0.223, 0.126],
      [1.412, 0.091, 0.08],
      [1.504, 0.078, 0.074],
    ],
    close ? 9 : 5
  )
    .shape(
      hide,
      [
        [0.61, 0.229, 0.154],
        [0.84, 0.197, 0.141],
        [0.918, 0.169, 0.13],
      ],
      close ? 9 : 5
    )
    .shape(
      leather,
      [
        [0.829, 0.198, 0.15],
        [0.918, 0.176, 0.144],
      ],
      close ? 9 : 5
    )
    .box(dye, 0, 0.859, 0.147, 0.143, 0.391, 0.044, 0, -0.16, 0, 0.08)
    .box(hide, 0, 1.168, 0, 0.094, 0.623, 0.286, 0, 0, 0, -0.668)
  if (close) {
    b.oval(gold, 0, 0.878, 0.168, 0.064, 0.061, 0.026)
      .oval(leather, 0, 0.878, 0.19, 0.035, 0.037, 0.011)
      .oval(bone, 0.117, 1.322, 0.156, 0.037, 0.043, 0.018)
    for (const s of [-1, 1]) {
      b.oval(skin, 0.114 * s, 1.272, 0.101, 0.121, 0.099, 0.071, 0.064 * s)
      for (let i = 0; i < 3; i++) {
        b.oval(light, s * 0.054, 1.138 - i * 0.076, 0.107, 0.052, 0.041, 0.029)
        b.shard(
          tint(hide, 0.72 + b.rand() * 0.58),
          [s * (i * 0.063 + 0.052), 0.806, 0.119 - i * 0.019],
          [s * (i * 0.071 + 0.043), 0.504 + b.rand() * 0.093, 0.153 - i * 0.019],
          0.064
        )
      }
    }
    for (let i = 0; i < 5; i++)
      b.shard(
        bone,
        [0.061 - i * 0.05, 1.237 - i * 0.069, 0.168],
        [0.086 - i * 0.05, 1.156 - i * 0.074, 0.189],
        0.019,
        0.015
      )
  }
  bind(0)

  b.shape(
    skin,
    [
      [1.412, 0.075, 0.083, 0.074],
      [1.467, 0.119, 0.107, 0.055],
      [1.601, 0.142, 0.143, 0.018],
      [1.717, 0.146, 0.146, 0],
      [1.789, 0.091, 0.11],
    ],
    close ? 10 : 5
  ).shape(
    curls,
    [
      [1.527, 0.149, 0.113, -0.071],
      [1.713, 0.17, 0.189, -0.011],
      [1.814, 0.127, 0.146, -0.025],
    ],
    close ? 10 : 5
  )
  if (index % 3 !== 1)
    b.shape(
      curls,
      [
        [1.318 - 0.028 * (index % 4), 0.047, 0.027, 0.157],
        [1.468, 0.124, 0.093, 0.094],
        [1.539, 0.121, 0.071, 0.087],
      ],
      7
    )
  if (index % 4 === 0) b.oval(curls, 0, 1.83, -0.107, 0.091, 0.088, 0.105, 0, 0, 0, 5)
  if (index % 4 === 1) b.box(curls, 0, 1.788, -0.042, 0.106, 0.216, 0.366, 0.36, 0.196)
  if (index % 4 === 2) b.oval(curls, 0, 1.753, -0.037, 0.224, 0.214, 0.244, 0, 0, 0, 7)
  b.shape(
    dye,
    [
      [1.676, 0.18, 0.199, -0.011],
      [1.73, 0.181, 0.192, -0.011],
    ],
    close ? 10 : 5
  ).shard(dye, [0, 1.706, -0.181], [0.127, 1.431, -0.273], 0.044, 0.034)
  if (close) {
    b.oval(shade, 0, 1.56, 0.158, 0.038, 0.058, 0.042).oval(0x25141a, 0, 1.479, 0.172, 0.055, 0.013, 0.014)
    if (index % 3 !== 1) b.pelt(curls, 0, 1.463, 0.11, 0.126, 0.092, 0.073, 21, 0.065)
    b.pelt(curls, 0, 1.767, -0.046, 0.177, 0.081, 0.163, 31, 0.067)
    for (const s of [-1, 1]) {
      b.oval(shade, s * 0.145, 1.576, 0.011, 0.036, 0.055, 0.038)
        .oval(shade, s * 0.065, 1.578, 0.121, 0.061, 0.069, 0.041)
        .oval(0x20131a, s * 0.063, 1.607, 0.15, 0.051, 0.023, 0.014, 0.122 * s)
        .oval(0xffe5b3, s * 0.062, 1.607, 0.161, 0.034, 0.013, 0.006, 0.183 * s)
        .oval(0x271c1b, s * 0.059, 1.605, 0.167, 0.017, 0.016, 0.008)
        .oval(curls, s * 0.067, 1.639, 0.157, 0.057, 0.014, 0.018, 0.296 * s)
        .shard(dye, [s * 0.106, 1.578, 0.146], [s * 0.052, 1.521, 0.172], 0.014, 0.009)
        .shard(dye, [s * 0.123, 1.566, 0.131], [s * 0.086, 1.523, 0.161], 0.012, 0.009)
      if (index % 3 !== 1) b.oval(curls, s * 0.039, 1.509, 0.171, 0.056, 0.028, 0.023, -s * 0.197)
    }
  }
  bind(1)

  for (const s of [-1, 1]) {
    const side = s > 0 ? 4 : 0,
      x = s * 0.293
    b.shape(
      skin,
      [
        [0.992, 0.073, 0.073, 0, x],
        [1.178, 0.083, 0.096, 0, x],
        [1.319, 0.104, 0.108, 0, x],
        [1.395, 0.077, 0.085, 0, x * 0.88],
      ],
      close ? 7 : 5
    ).shape(
      dye,
      [
        [1.174, 0.092, 0.104, 0, x],
        [1.235, 0.101, 0.11, 0, x],
      ],
      close ? 7 : 5
    )
    if (close) b.oval(skin, x, 1.311, 0, 0.109, 0.109, 0.129)
    bind(side + 2)
    b.shape(
      skin,
      [
        [0.667, 0.062, 0.062, 0, x],
        [0.91, 0.084, 0.084, 0, x],
        [1.071, 0.066, 0.069, 0, x],
      ],
      close ? 7 : 5
    )
      .shape(
        leather,
        [
          [0.704, 0.069, 0.071, 0, x],
          [0.836, 0.084, 0.088, 0, x],
        ],
        close ? 7 : 5
      )
      .oval(skin, x, 0.627, 0, 0.072, 0.099, 0.079, 0, 0, 0, close ? 7 : 4)
    if (close) {
      b.oval(light, x - 0.033 * s, 0.644, 0.049, 0.054, 0.047, 0.041)
      for (let i = 0; i < 2; i++)
        b.shape(
          gold,
          [
            [0.716 + i * 0.088, 0.08, 0.083, 0, x],
            [0.739 + i * 0.088, 0.084, 0.087, 0, x],
          ],
          7
        )
    }
    bind(side + 3)
    const h = 0.114 * s
    b.shape(
      skin,
      [
        [0.366, 0.086, 0.084, 0.019, h],
        [0.636, 0.109, 0.118, 0, h],
        [0.808, 0.098, 0.11, 0, h],
      ],
      close ? 7 : 5
    )
    bind(side + 4)
    b.shape(
      skin,
      [
        [0.068, 0.053, 0.061, 0, h],
        [0.283, 0.088, 0.094, -0.018, h],
        [0.443, 0.081, 0.085, 0, h],
      ],
      close ? 7 : 5
    )
      .shape(
        hide,
        [
          [0.051, 0.071, 0.083, 0, h],
          [0.214, 0.088, 0.088, 0, h],
        ],
        close ? 7 : 5
      )
      .box(leather, h, 0.059, 0.065, 0.17, 0.108, 0.306, close ? 0.51 : 0)
    if (close)
      b.shape(
        leather,
        [
          [0.153, 0.085, 0.087, 0, h],
          [0.204, 0.093, 0.094, 0, h],
        ],
        7
      )
    bind(side + 5)
  }
  const g = b.geometry()
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  return g
}

export function createHuman(index = 0) {
  const id = index % 24
  if (!variants.has(id)) variants.set(id, [sculpt(id, false), sculpt(id, true)])
  const [far, near] = variants.get(id)
  const root = group(),
    figure = new T.SkinnedMesh(near, mat)
  figure.receiveShadow = figure.castShadow = true
  root.add(figure)
  const bones = []
  function bone(parent, x, y, z) {
    const o = new T.Bone()
    o.position.set(x, y, z)
    parent.add(o)
    bones.push(o)
    return o
  }
  const hips = bone(figure, 0, 0.805, 0),
    head = bone(hips, 0, 0.608, 0)
  const sides = []
  for (const s of [-1, 1]) {
    const arm = bone(hips, s * 0.293, 0.495, 0),
      elbow = bone(arm, 0, -0.273, 0)
    const thigh = bone(hips, s * 0.114, 0, 0),
      knee = bone(thigh, 0, -0.407, 0)
    sides.push({ s, arm, elbow, thigh, knee })
  }
  const rig = new T.Skeleton(bones)
  figure.bind(rig)
  figure.boundingSphere = new T.Sphere(new T.Vector3(0, 0.86, 0), 1.58)
  const release = () => {
    rig.dispose()
    mat.removeEventListener('dispose', release)
  }
  mat.addEventListener('dispose', release)
  const grip = group(sides[0].elbow, 0, -0.398, 0.012)
  let item, weapon
  root.userData.equip = (kind) => {
    if (item === kind) return
    item = kind
    grip.clear()
    weapon = null
    if (!kind) return
    weapon = createWeapon(kind, true)
    weapon.rotation.y = Math.PI
    weapon.scale.setScalar(kind === 'rock' ? 0.667 : 0.83)
    grip.add(weapon)
  }
  const height = 0.95 + 0.07 * sin(index * 17.423)
  const girth = 1 + 0.11 * sin(index * 41.711)
  root.scale.set(girth, height, girth)
  root.userData.animate = (t, action = 'idle', phase = 0, speed = 0, distance = 0) => {
    const run = action === 'run' ? Math.max(0.224, speed) : 0,
      cycle = t * 12.2
    figure.geometry = distance > 16 ? far : near
    const p = phase,
      arch = sin(p * PI)
    const dead = action === 'dead' ? ease(p, 0.03, 0.79) : 0,
      hurt = action === 'hurt' ? arch : 0
    const attack = action === 'attack',
      throwing = action === 'throw'
    const wind = attack || throwing ? ease(p, 0, 0.28) * ease(p, 0.512, 0.291) : 0
    const strike = attack || throwing ? ease(p, 0.265, 0.49) * ease(p, 1, 0.615) : 0
    const lift = action === 'jump' ? arch : 0
    hips.position.y = 0.805 + 0.011 * sin(t * 3.8) + 0.082 * run * sin(2 * cycle) - 0.644 * dead
    hips.rotation.set(
      0.133 * run - 0.226 * hurt - 1.56 * dead + 0.225 * strike,
      0.124 * run * sin(cycle) + 0.517 * strike - 0.43 * wind,
      0.147 * hurt
    )
    head.rotation.set(
      0.022 * cos(t * 2) - 0.147 * run - 0.329 * hurt - 0.212 * strike,
      0.097 * sin(t * 2) - 0.34 * strike,
      0.047 * sin(t * 1.9)
    )
    for (const { s, arm, elbow, thigh, knee } of sides) {
      const step = s * run * sin(cycle)
      const right = s === -1
      arm.rotation.set(
        -0.057 +
          0.698 * step -
          (right ? (throwing ? 2.88 : 1.93) * wind + 1.38 * strike : 0.52 * wind - 0.312 * strike) -
          0.631 * lift,
        0,
        s * (0.119 + 0.05 * run + 0.669 * dead + 0.373 * hurt + 0.287 * wind)
      )
      elbow.rotation.x =
        (right ? -0.715 : -0.184) -
        0.452 * run -
        0.27 * step -
        (right ? 0.654 * wind - 0.645 * strike : 0.075 * wind)
      thigh.rotation.x = -0.119 - 0.778 * step - 0.203 * run - 0.727 * lift - 0.37 * strike * s
      knee.rotation.x = 0.131 + 0.83 * Math.max(step, 0) + 0.571 * lift
    }
    grip.rotation.x =
      (item === 'spear' ? 1.186 : 0.345) -
      sides[0].arm.rotation.x -
      sides[0].elbow.rotation.x -
      1.206 * wind +
      (throwing ? 0.393 : 1.179) * strike
    if (weapon) {
      weapon.visible = distance < 42 && !(throwing && p > 0.428)
      weapon.children[0].castShadow = distance < 15
    }
  }
  root.userData.animate(0)
  root.userData.animate = blendActions(root.userData.animate, [...bones, grip], 0.093)
  return root
}
