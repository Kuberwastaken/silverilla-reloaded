import { workPoses } from './models-work.js'
import { gait, paw, plant, arc, envelope } from './models-motion.js'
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
function sculpt(index, close, armored = false) {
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
  bind(10)
  b.shape(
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
  bind(0)
  if (!armored) b.box(hide, 0, 1.168, 0, 0.094, 0.623, 0.286, 0, 0, 0, -0.668)
  if (close) {
    b.oval(gold, 0, 0.878, 0.168, 0.064, 0.061, 0.026)
      .oval(leather, 0, 0.878, 0.19, 0.035, 0.037, 0.011)
      .oval(bone, 0.117, 1.322, 0.156, 0.037, 0.043, 0.018)
    for (const s of [-1, 1]) {
      b.oval(skin, 0.114 * s, 1.272, 0.101, 0.121, 0.099, 0.071, 0.064 * s)
      for (let i = 0; i < 3; i++) {
        b.oval(light, s * 0.054, 1.138 - i * 0.076, 0.107, 0.052, 0.041, 0.029)
        bind(10)
        b.shard(
          tint(hide, 0.72 + b.rand() * 0.58),
          [s * (i * 0.063 + 0.052), 0.806, 0.119 - i * 0.019],
          [s * (i * 0.071 + 0.043), 0.504 + b.rand() * 0.093, 0.153 - i * 0.019],
          0.064
        )
        bind(0)
      }
    }
    if (!armored)
      for (let i = 0; i < 5; i++)
        b.shard(
          bone,
          [0.061 - i * 0.05, 1.237 - i * 0.069, 0.168],
          [0.086 - i * 0.05, 1.156 - i * 0.074, 0.189],
          0.019,
          0.015
        )
  }
  bind(10)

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
  bind(1)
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
  bind(19)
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
  )
  bind(1)
  b.shard(dye, [0, 1.706, -0.181], [0.124, 1.431, -0.315], 0.044, 0.034).shard(
    tint(dye, 0.68),
    [0, 1.706, -0.181],
    [-0.035, 1.466, -0.327],
    0.041,
    0.032
  )
  bind(18)
  b.oval(shade, 0, 1.563, 0.159, 0.038, 0.053, 0.043, 0, 0, 0, close ? 7 : 4)
  if (close) {
    b.pelt(curls, 0, 1.767, -0.046, 0.177, 0.081, 0.163, 31, 0.067)
    bind(1)
    if (index % 3 !== 1) b.pelt(curls, 0, 1.463, 0.11, 0.126, 0.092, 0.073, 21, 0.065)
    bind(19)
  }
  // Move the lid, sclera, iris and brow separately. Both LODs retain the
  // eye whites and the mouth silhouette for reading panic at a distance.
  for (const s of [-1, 1]) {
    const side = s < 0 ? 0 : 1
    if (close) {
      b.oval(shade, s * 0.145, 1.576, 0.011, 0.036, 0.055, 0.038)
        .oval(shade, s * 0.065, 1.572, 0.121, 0.061, 0.069, 0.041)
        .shard(dye, [s * 0.106, 1.571, 0.146], [s * 0.052, 1.521, 0.172], 0.014, 0.009)
        .shard(dye, [s * 0.123, 1.558, 0.131], [s * 0.086, 1.523, 0.161], 0.012, 0.009)
      if (index % 3 !== 1) b.oval(curls, s * 0.039, 1.518, 0.179, 0.056, 0.017, 0.02, -s * 0.155)
    }
    bind(1)
    b.box(0x24171d, s * 0.063, 1.608, 0.143, 0.104, 0.045, 0.033, 0, 0, 0, 0.115 * s).oval(
      0xffefcf,
      s * 0.061,
      1.609,
      0.159,
      0.044,
      0.017,
      0.012,
      0.13 * s,
      0,
      0,
      5
    )
    bind(15 + side)
    b.box(0x231a20, s * 0.057, 1.61, 0.169, 0.034, 0.031, 0.007)
    if (close) b.box(0xffddad, s * 0.052, 1.619, 0.174, 0.011, 0.012, 0.004)
    bind(20)
    b.box(tint(curls, 0.39), s * 0.065, 1.642, 0.144, 0.122, 0.022, 0.037)
    bind(13 + side)
  }
  b.oval(0x291421, 0, 1.481, 0.18, 0.066, 0.024, 0.021, 0, 0, 0, 6)
    .box(0xffe0af, 0, 1.492, 0.199, 0.084, 0.012, 0.004)
    .box(0xdc4852, 0, 1.471, 0.199, 0.052, 0.009, 0.004)
  bind(17)
  // Food moves with the free hand, collapsed into its palm outside eating.
  b.oval(0xe33629, 0.293, 0.626, 0.035, 0.084, 0.084, 0.083, 0, 0, 0, 5).shard(
    0x84bb39,
    [0.293, 0.698, 0.035],
    [0.381, 0.737, 0.052],
    0.027
  )
  bind(21)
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
    ).shape(
      hide,
      [
        [0.051, 0.071, 0.083, 0, h],
        [0.214, 0.088, 0.088, 0, h],
      ],
      close ? 7 : 5
    )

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
    b.box(leather, h, 0.059, 0.065, 0.17, 0.108, 0.306, close ? 0.51 : 0)
    bind(s > 0 ? 12 : 11)
  }
  const g = b.geometry()
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  return g
}

export function createHuman(index = 0, onRig) {
  const id = index % 24
  if (!variants.has(id)) variants.set(id, [sculpt(id, false), sculpt(id, true)])
  const [far, near] = variants.get(id)
  const root = group(),
    material = onRig ? mat.clone() : mat,
    figure = new T.SkinnedMesh(near, material)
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
    spine = new T.Bone()
  hips.add(spine)
  spine.position.y = 0.079
  const head = bone(spine, 0, 0.529, 0)
  const sides = []
  for (const s of [-1, 1]) {
    const arm = bone(spine, s * 0.293, 0.416, 0),
      elbow = bone(arm, 0, -0.273, 0)
    const thigh = bone(hips, s * 0.114, 0, 0),
      knee = bone(thigh, 0, -0.407, 0)
    sides.push({ s, arm, elbow, thigh, knee, gait: paw() })
  }
  bones.push(spine)
  for (const side of sides) side.foot = bone(side.knee, 0, -0.338, 0)
  for (const side of sides) side.brow = bone(head, side.s * 0.065, 0.229, 0.16)
  for (const side of sides) side.eye = bone(head, side.s * 0.063, 0.195, 0.153)
  const mouth = bone(head, 0, 0.068, 0.192)
  const ribbon = bone(head, 0, 0.293, -0.181)
  const chin = bone(head, 0, 0.07, 0.092)
  const pupils = bone(head, 0, 0.196, 0.174)
  const food = bone(sides[1].elbow, 0, -0.401, 0.035)
  const rig = new T.Skeleton(bones)
  figure.bind(rig)
  figure.boundingSphere = new T.Sphere(new T.Vector3(0, 0.86, 0), 1.58)
  const release = () => {
    rig.dispose()
    material.removeEventListener('dispose', release)
  }
  material.addEventListener('dispose', release)
  const grip = group(sides[0].elbow, 0, -0.398, 0.012)
  if (onRig) onRig({ figure, spine, head, sides, grip, armored: sculpt(id, true, true) })
  let item, weapon
  root.userData.equip = (kind) => {
    if (item === kind) return
    item = kind
    grip.clear()
    weapon = null
    if (!kind || kind === 'hand') return
    weapon = createWeapon(kind, true)
    weapon.rotation.y = Math.PI
    weapon.scale.setScalar(kind === 'rock' ? 0.667 : 0.83)
    grip.add(weapon)
  }
  const height = 0.95 + 0.07 * sin(index * 17.423)
  const girth = 1 + 0.11 * sin(index * 41.711)
  root.scale.set(girth, height, girth)
  const motion = gait((index * 0.4791) % 1)
  const tempo = 1 + 0.16 * sin(index * 17.63)
  const style = 0.5 + 0.5 * sin(index * 8.71)
  const lead = index % 2 ? 1 : -1
  const stride = 2.48 * height
  const palm = group(sides[1].elbow, 0, -0.401, 0)
  const apple = new T.Vector3()
  const work = workPoses(root, hips, spine, head, sides, grip, palm, style)
  const { max } = Math
  let lastCall = 0,
    calledAt = -Infinity
  root.userData.animate = (t, action = 'idle', p = 0, speed = 0, distance = 0, actor) => {
    figure.geometry = distance > 19 ? far : near
    const panic = action === 'panic' ? 1 : 0
    const running = action === 'run' || panic || action === 'jump'
    const state = motion.advance(t, actor, running ? max(0.42, speed) : 0, stride, 6.1)
    const run = state.run,
      cycle = state.step * 2 * PI
    const breath = sin(5.42 * tempo * t + style) + 0.27 * sin(10.9 * t)
    const shuffle = sin(t * 2.9 * tempo + index)
    const dead = action === 'dead' ? ease(p, 0.033, 0.796) : 0
    const pain = action === 'hurt' ? max(0.24, arc(p, 0, 0.222, 1)) : state.damage ** 2
    const scared = max(panic, actor?.fear || 0, pain * 0.8)
    const effort = actor?.courage ?? style
    const attack = action === 'attack',
      throwing = action === 'throw'
    const wind = attack || throwing ? arc(p, 0, 0.293, 0.472) : 0
    const strike = attack || throwing ? arc(p, 0.265, 0.527, 0.907) : 0
    const follow = attack || throwing ? arc(p, 0.433, 0.651, 1) : 0
    const jump = action === 'jump' ? sin(p * PI) : 0
    const eating = action === 'eat' ? envelope(p, 0.017, 0.292, 0.769, 0.982) : 0
    const aid = eating && actor?.work && actor.work.target !== actor ? eating : 0
    const chew = eating * (1 - aid)
    const grab = action === 'gather' ? envelope(p, 0, 0.411, 0.547, 0.966) : 0
    const chop = actor?.item?.kind === 'tree' ? 1 : 0
    const poise = 1 - max(strike, wind, grab, run, jump, pain, dead, eating)
    const breathIn = breath * (0.011 + 0.029 * scared)
    const jab = item === 'rock' || item === 'spear' ? 1 : 0
    const savage = item === 'axe' ? 1 : 0
    const alert = actor?.dodge > 0 ? 1 : 0
    const guard = (0.12 + 0.15 * effort + 0.12 * alert) * poise
    const bounce = run * cos(2 * cycle + 1.2)
    const legSwing = run * sin(cycle)
    const nearGround = 1 - jump
    // The pelvis absorbs impact while the rib cage twists the other way.
    // Keep the head above the loaded foot as weight changes sides.
    hips.position.set(
      0.044 * legSwing + 0.034 * poise * shuffle + 0.093 * state.hitSide * pain,
      0.728 +
        0.062 * bounce +
        breathIn -
        0.253 * grab -
        0.093 * wind -
        0.057 * strike +
        0.064 * jump -
        0.51 * dead -
        0.05 * alert,
      0.196 * strike - 0.095 * wind - 0.095 * grab - 0.077 * pain
    )
    hips.rotation.set(
      0.036 + 0.099 * run - 0.187 * pain - (1.57 - 0.29 * style) * dead,
      -0.117 * legSwing + 0.342 * strike - 0.164 * wind,
      0.029 * shuffle + 0.077 * legSwing - 0.176 * state.turn + 0.243 * lead * pain + 0.39 * lead * dead
    )
    spine.rotation.set(
      0.083 +
        0.21 * run +
        0.099 * scared +
        0.37 * strike -
        0.229 * wind +
        0.762 * grab +
        0.29 * aid -
        0.46 * pain +
        0.137 * follow +
        0.049 * breathIn,
      0.321 * legSwing +
        0.18 * poise * shuffle -
        0.612 * wind +
        0.596 * strike +
        0.228 * follow -
        0.253 * grab +
        0.167 * lead * pain,
      -0.114 * legSwing -
        0.26 * strike +
        0.21 * wind +
        0.134 * lead * pain +
        0.172 * state.turn +
        0.05 * breath
    )
    // Speech bubbles originate in the squad simulation. Give the speaker
    // a jaw cadence, head accent and free-hand signal on that same cue.
    if (actor?.shoutUntil > lastCall) {
      lastCall = actor.shoutUntil
      calledAt = t
    }
    const speech = envelope(t - calledAt, 0, 0.12, 1.16, 1.69) * (1 - dead)
    const syllable = speech * (0.59 + 0.38 * sin(t * 23 * tempo) + 0.21 * cos(t * 14.7))
    const signal = action === 'idle' || action === 'run' ? speech : 0
    const commanding = actor?.personality === 'captain' || actor?.state === 'charging'
    const glance = sin(t * 2.94 * tempo + index)
    const startled = panic * ease(glance, -0.051, 0.844)
    const look = 0.137 * shuffle + 0.748 * startled * lead - 0.177 * state.turn + 0.108 * alert * lead
    head.rotation.set(
      -0.172 -
        0.288 * run -
        0.121 * effort +
        0.035 * breath +
        0.086 * bounce +
        0.482 * grab +
        0.512 * chop * strike -
        0.294 * pain +
        0.128 * chew +
        0.121 * aid,
      look - 0.319 * legSwing + 0.486 * wind - 0.701 * strike + 0.216 * grab,
      -0.086 * shuffle + 0.162 * lead * pain + 0.103 * panic * sin(t * 15.6) + 0.058 * legSwing
    )
    head.rotation.x -= 0.102 * syllable
    head.rotation.y += 0.284 * lead * signal
    head.scale.setScalar(1.094 + 0.023 * scared)
    ribbon.rotation.set(
      0.14 + 0.419 * run + 0.251 * sin(16 * t + cycle),
      0.184 * breath,
      0.291 * shuffle + 0.477 * legSwing
    )
    // Each personality has its own blink and glance tempo. Fear lifts the
    // inner eyebrows, opens the eyes and turns a clenched jaw into a yell.
    const grit = max(strike, wind * 0.81, guard * 1.8)
    const blink = sin(t * tempo * 1.971 + index) > 0.997 ? 0.084 : 1
    const wide = (1 + 0.424 * scared - 0.362 * grit) * blink * (1 - 0.96 * dead)
    const mouthOpen =
      0.34 +
      0.16 * breath +
      0.93 * grit +
      0.61 * run +
      0.89 * scared +
      chew * 0.61 * sin(26 * t) +
      syllable * 0.691
    mouth.scale.set(1 + 0.144 * grit - 0.334 * scared, max(0.12, mouthOpen), 1)
    mouth.position.y = 0.073 - 0.009 * mouthOpen
    chin.position.y = 0.072 - 0.013 * mouthOpen
    chin.rotation.x = 0.071 * mouthOpen
    pupils.position.x = 0.008 * glance + 0.012 * startled * lead
    pupils.position.y = 0.197 - 0.005 * grab + 0.006 * strike
    pupils.scale.y = wide * 0.884
    food.scale.setScalar(eating > 0.03 ? max(0.014, 1 - ease(p, 0.46, 0.846)) : 0)
    for (const side of sides) {
      const { s, arm, elbow, thigh, knee, foot, brow, eye } = side
      const right = s < 0
      eye.scale.y = wide
      brow.rotation.z = s * (0.211 + 0.222 * grit - 0.617 * scared + 0.039 * shuffle)
      brow.position.y = 0.237 + 0.027 * scared - 0.009 * grit + 0.003 * breath
      const step = side.gait.step(state.step + (right ? 0 : 0.5), 0.281)
      const active = run * nearGround
      const forward = step.shift * stride * active
      thigh.rotation.set(
        -0.391 - (s === lead ? 1.264 : 0.54) * jump - 0.796 * pain - 0.087 * dead,
        0,
        s * (0.123 + 0.247 * pain + 0.293 * dead)
      )
      knee.rotation.set(0.754 + 1.179 * jump + 0.467 * pain - 0.414 * dead, 0, 0)
      foot.rotation.set(-0.307, 0, 0)
      plant(
        hips,
        thigh,
        knee,
        foot,
        s * (0.17 + 0.071 * guard + 0.094 * grab) + (forward * state.x) / girth,
        0.059 + 0.414 * active * step.lift + 0.028 * active * step.roll,
        (forward * state.z) / girth + s * (0.111 * poise + 0.139 * wind + 0.16 * strike) + 0.124 * grab,
        s * 0.16 + 0.71 * state.x,
        1,
        1 - max(jump, pain, dead)
      )
      foot.rotation.x += step.roll * active
      const pump = s * run * sin(cycle + 1.49)
      const flail = panic * (1.37 + 0.384 * style + 0.456 * sin(t * 17 * tempo + s))
      const draw = right ? (throwing ? 2.88 : jab ? 1.22 : 2.51) * wind : 1.01 * wind
      const punch = right ? (1.683 - 0.243 * savage) * strike : 0.14 * strike
      const reach = right ? 0 : grab * 0.79 + 0.55 * chew + aid * 1.536
      const raised = right ? guard * 2.28 : guard * 1.457
      arm.rotation.set(
        -0.077 +
          0.993 * pump -
          draw -
          punch -
          0.512 * jump -
          0.684 * pain -
          flail -
          reach -
          raised +
          0.49 * follow +
          0.064 * breath,
        (right ? 0.303 : -0.175) * wind + (right ? -0.48 : 0.061) * strike - 0.238 * run * s - 0.41 * eating,
        s *
          (0.186 +
            0.19 * style +
            0.081 * shuffle +
            0.083 * run +
            0.883 * dead +
            0.779 * pain +
            0.372 * wind +
            0.431 * jump +
            0.82 * panic -
            0.253 * strike)
      )
      elbow.rotation.set(
        -(right ? 0.727 : 0.434) -
          0.554 * run -
          0.318 * pump -
          (right ? 0.769 * wind - 0.62 * strike : 0.184 * wind) -
          0.272 * guard -
          (right ? 0 : 1.817 * chew - 0.308 * aid - 0.303 * grab) +
          0.266 * dead -
          0.315 * panic,
        0,
        s * (-0.169 - 0.152 * scared - 0.042 * breath - 0.573 * chew - 0.284 * guard)
      )
    }
    if (signal > 0) {
      const { arm, elbow } = sides[1]
      arm.rotation.x += ((commanding ? -2.181 : -1.35) - arm.rotation.x) * signal
      arm.rotation.z += (0.31 + sin(t * 13) * 0.195) * signal
      elbow.rotation.x += ((commanding ? -0.632 : -0.305) - elbow.rotation.x) * signal
    }
    if (chew > 0) {
      apple
        .set(0.039, 0.067 + 0.024 * sin(t * 26), 0.252)
        .applyQuaternion(head.quaternion)
        .add(head.position)
        .applyQuaternion(spine.quaternion)
        .add(spine.position)
      plant(spine, sides[1].arm, sides[1].elbow, palm, apple.x, apple.y, apple.z, 1, -0.5, chew)
    }
    // Keep spear tips pointed past the shoulder while running, then push the
    // wrist through the target a fraction after the elbow.
    const bladeAngle = (item === 'spear' ? 0.808 : 0.357) + 0.221 * legSwing + 0.064 * breath - 0.41 * guard
    grip.rotation.set(
      bladeAngle -
        sides[0].arm.rotation.x -
        sides[0].elbow.rotation.x -
        1.076 * wind +
        (throwing ? 0.64 : 1.106) * strike +
        0.651 * follow -
        0.701 * panic,
      0.152 * run + 0.49 * strike,
      -0.37 * wind + 0.623 * strike + 0.239 * panic
    )
    if (weapon) {
      weapon.visible = distance < 51 && !(throwing && p > 0.476) && !panic && !dead
      weapon.children[0].castShadow = distance < 15
    }
    work(action, p, actor, item, weapon, distance)
  }
  root.userData.animate(0)
  root.userData.animate = blendActions(root.userData.animate, [...bones, grip], 0.121)
  return root
}
