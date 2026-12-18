// The menu avatar has a private copy of the rig's geometry. Strip faces bound
// to the original head bones only on that copy. The arena crowd stays intact.
import * as T from 'three'
import { Sculpt, group, ease, sin, cos } from './models-mesh.js'

const skin = 0xce7747,
  chin = 0xb35b36,
  blush = 0xed7151,
  ink = 0x271523
const hair = 0x3e2228,
  curl = 0x5c3028,
  gloss = 0x814026,
  russet = 0xf66015

function replaceSkull({ figure, head }, surfaces) {
  const headBones = new Set()
  head.traverse((bone) => headBones.add(figure.skeleton.bones.indexOf(bone)))
  for (const g of surfaces) {
    const bones = g.attributes.skinIndex
    const indices = Array.from(g.index.array).filter((i) => !headBones.has(bones.getX(i)))
    g.setIndex(indices)
    g.computeBoundingSphere()
  }
}

function eye(head, s) {
  const big = s < 0
  const root = group(head, s * 0.137, big ? 0.353 : 0.319, 0.25)
  const ball = group(root)
  ball.scale.setScalar(big ? 1 : 0.807)
  new Sculpt()
    .oval(0x572330, 0, -0.012, -0.019, 0.151, 0.148, 0.117, 0, 0, 0, 12)
    .oval(0xfff6e5, 0, 0, 0.005, 0.143, 0.14, 0.132, 0, 0, 0, 16)
    .build(ball)
  const pupil = group(ball)
  new Sculpt()
    .oval(0x200f20, 0, 0, 0.128, 0.057, 0.069, 0.021, 0, 0, 0, 11)
    .oval(0x080816, 0, -0.002, 0.142, 0.043, 0.056, 0.014)
    .oval(0xffffff, -0.017, 0.022, 0.159, 0.02, 0.023, 0.006)
    .oval(0xcaf6ff, 0.018, -0.022, 0.155, 0.007, 0.008, 0.004)
    .build(pupil)
  const brow = group(root, 0, big ? 0.176 : 0.135, 0.056)
  new Sculpt()
    .shard(ink, [s * 0.06, 0, 0], [-s * 0.105, -0.024, 0], 0.04, 0.034, 7, 0.893)
    .shard(ink, [s * 0.045, 0, 0], [s * 0.157, -0.061, -0.04], 0.039, 0.032, 7, 0.276)
    .shard(curl, [s * 0.056, 0.019, 0.014], [-s * 0.062, 0.011, 0.024], 0.017, 0.016, 6, 0.565)
    .build(brow)
  const wink = group(root, 0, 0, 0.031)
  new Sculpt()
    .shard(ink, [-0.098, 0, 0.014], [0.095, 0.043, 0.006], 0.019, 0.021, 6, 0.73)
    .shard(ink, [-0.09, 0, 0.014], [0.066, -0.026, 0.008], 0.019, 0.016, 6, 0.62)
    .build(wink)
  return (t, x, y, w) => {
    const close = big ? 0 : w
    const blink = ease(sin(t * 1.94), 0.994, 1) * (1 - w)
    const openness = 1 - 0.94 * Math.max(close, blink)
    ball.scale.y = (big ? 1 : 0.813) * openness
    ball.scale.z = (big ? 1 : 0.813) * (0.5 + 0.5 * openness)
    ball.visible = close < 0.79
    wink.visible = close >= 0.79
    pupil.rotation.y = x * 0.963 - s * 0.207 + 0.076 * sin(3.08 * t + s) + 0.095 * cos(9 * t) * w
    pupil.rotation.x = y * 0.846 + 0.09 * cos(2.6 * t + s) + 0.17 * s + 0.18 * w
    brow.rotation.z = big ? -0.24 + 0.139 * sin(t * 2.88) - 0.203 * w : -0.191 + 0.066 * sin(t * 4.721)
    brow.position.y = (big ? 0.196 : 0.131) + 0.015 * sin(t * 4 + s) + (big ? 0.043 : -0.026) * w
  }
}

function grin(head) {
  const smile = group(head, 0, 0.118, 0.278)
  smile.rotation.z = 0.121
  const b = new Sculpt()
  b.oval(0x8c3c32, 0, -0.011, -0.015, 0.246, 0.12, 0.076, 0, -0.031, 0, 14)
    .oval(ink, 0, 0, 0.007, 0.236, 0.107, 0.064, 0, -0.022, 0, 15)
    .oval(0x691833, 0.011, -0.039, 0.048, 0.153, 0.061, 0.031)
    .oval(0xf9606c, 0.003, -0.069, 0.066, 0.097, 0.022, 0.013)
  // Two giant mismatched incisors separated by a conspicuous empty space.
  b.box(0xffffd8, -0.087, 0.033, 0.081, 0.096, 0.121, 0.058, 0.23, 0.073, -0.132, 0.131)
    .box(0xffebbe, 0.063, 0.031, 0.088, 0.071, 0.091, 0.055, 0.18, -0.027, 0.137, -0.096)
    .box(0xf9c044, 0.133, 0.036, 0.054, 0.054, 0.061, 0.044, 0.147, 0, 0.21, -0.176)
    .box(0xffdc83, 0.128, 0.047, 0.08, 0.033, 0.024, 0.008)
    .box(0xfff8d1, -0.163, 0.041, 0.04, 0.048, 0.063, 0.039, 0.183, 0, -0.272, 0.162)
    .box(0xffebcb, -0.141, -0.058, 0.043, 0.047, 0.042, 0.044, 0.195, 0, -0.154, -0.124)
    .box(0xffe7bf, 0.123, -0.061, 0.048, 0.057, 0.044, 0.032, 0.15, 0, 0.144, 0.116)
  for (const s of [-1, 1]) {
    b.shard(ink, [s * 0.181, 0.005, 0.019], [s * 0.261, 0.086, -0.051], 0.041, 0.021, 7, 0.157).oval(
      chin,
      s * 0.233,
      0.043,
      -0.04,
      0.023,
      0.046,
      0.021,
      -s * 0.577
    )
  }
  b.build(smile)
  const tongue = group(smile, 0.034, -0.016, 0.097)
  new Sculpt()
    .oval(0xe12b53, 0, -0.066, 0.027, 0.085, 0.123, 0.054, 0.03, -0.374)
    .oval(0xff6b87, 0.001, -0.117, 0.058, 0.079, 0.057, 0.047)
    .shard(0x97143b, [0, -0.018, 0.068], [0.001, -0.121, 0.107], 0.009, 0.009)
    .oval(0xffb0a0, -0.034, -0.133, 0.102, 0.016, 0.008, 0.009)
    .build(tongue)
  return (t, w) => {
    smile.rotation.z = 0.133 + 0.042 * sin(3 * t) - 0.136 * w
    smile.scale.y = 1 + 0.079 * sin(4 * t) + 0.137 * w
    tongue.visible = w > 0.015
    tongue.scale.set(w, w * (1 + 0.081 * sin(t * 17)), w)
    tongue.rotation.z = 0.527 + 0.241 * sin(12 * t)
  }
}

export function avatarFace(rig, skinGeometry, armorGeometry) {
  replaceSkull(rig, [skinGeometry, armorGeometry])
  const face = group(rig.head, 0, -0.036, 0.029)
  const b = new Sculpt()
  b.shape(
    skin,
    [
      [-0.021, 0.163, 0.105, 0.091],
      [0.059, 0.261, 0.208, 0.038],
      [0.179, 0.324, 0.282, 0.009],
      [0.32, 0.3, 0.281, 0],
      [0.472, 0.286, 0.26, -0.016],
      [0.563, 0.236, 0.227, -0.048],
      [0.609, 0.107, 0.138, -0.084],
    ],
    15,
    null,
    0.274
  )
    .oval(chin, 0, 0.035, 0.153, 0.214, 0.101, 0.129)
    .oval(hair, 0, 0.402, -0.138, 0.316, 0.348, 0.275)
    .shape(
      russet,
      [
        [0.445, 0.314, 0.294, -0.031],
        [0.519, 0.324, 0.306, -0.03],
        [0.577, 0.318, 0.29, -0.039],
      ],
      14
    )
    .shape(
      0xffb729,
      [
        [0.529, 0.326, 0.307, -0.031],
        [0.551, 0.323, 0.305, -0.032],
      ],
      14
    )
    .oval(curl, 0, 0.572, -0.1, 0.339, 0.157, 0.298)
    .oval(hair, -0.117, 0.601, 0.037, 0.255, 0.131, 0.184, 0.117)
    .oval(curl, 0.133, 0.611, 0.056, 0.207, 0.133, 0.211, -0.116)
    .shard(hair, [0.233, 0.571, 0.001], [0.411, 0.544, -0.137], 0.087, 0.117, 6)
    .shard(hair, [-0.251, 0.561, 0.035], [-0.379, 0.667, -0.008], 0.093, 0.096, 6)
    .shard(gloss, [0.167, 0.683, 0.192], [0.247, 0.615, 0.221], 0.027, 0.024)
    .shard(0xc62d1e, [0.257, 0.527, -0.091], [0.474, 0.398, -0.173], 0.072, 0.043)
    .shard(russet, [0.268, 0.524, -0.1], [0.507, 0.527, -0.151], 0.071, 0.049)
  for (const s of [-1, 1]) {
    b.oval(skin, s * 0.31, 0.231, -0.018, 0.108, 0.13, 0.065, -s * 0.431)
      .oval(chin, s * 0.35, 0.237, 0.029, 0.055, 0.082, 0.026, -s * 0.467)
      .oval(hair, 0.295 * s, 0.339, 0.039, 0.051, 0.167, 0.085, s * 0.158)
      .oval(blush, 0.232 * s, 0.189, 0.2, 0.071, 0.041, 0.037, 0.107 * s)
    for (let i = 0; i < 3; i++) {
      b.oval(
        0x9d4026,
        s * (0.201 + i * 0.022),
        0.195 - 0.01 * (i % 2),
        0.239 - 0.008 * i,
        0.008,
        0.008,
        0.006
      )
      b.shard(
        hair,
        [s * (0.159 + i * 0.033), 0.025 + 0.018 * i, 0.243 - 0.013 * i],
        [s * (0.16 + i * 0.041), -0.008 + 0.021 * i, 0.258 - 0.015 * i],
        0.009
      )
    }
  }
  b.oval(0xb6503c, 0, 0.234, 0.315, 0.116, 0.097, 0.108)
    .oval(0xf28357, -0.008, 0.254, 0.34, 0.108, 0.089, 0.109)
    .oval(0xffc993, -0.046, 0.287, 0.433, 0.027, 0.015, 0.008)
    .oval(0x692c2d, -0.049, 0.207, 0.413, 0.021, 0.013, 0.011)
    .oval(0x692c2d, 0.041, 0.211, 0.418, 0.018, 0.014, 0.011)
    .build(face)
  const lock = group(face, -0.047, 0.633, 0.072)
  new Sculpt()
    .shard(curl, [0, 0, 0], [0.074, 0.143, 0.027], 0.113, 0.082, 7, 0.633)
    .shard(hair, [0.067, 0.122, 0.018], [0.264, 0.164, -0.024], 0.079, 0.057, 7, 0.076)
    .shard(gloss, [0.069, 0.145, 0.065], [0.187, 0.173, 0.018], 0.026)
    .shard(hair, [-0.078, -0.031, 0.02], [-0.113, 0.119, 0.074], 0.071, 0.053)
    .build(lock)
  const ring = new T.Mesh(
    new T.TorusGeometry(0.044, 0.012, 5, 10),
    new T.MeshStandardMaterial({ color: 0xffb527, metalness: 0.27 })
  )
  ring.position.set(-0.329, 0.123, 0.038)
  face.add(ring)
  const left = eye(face, -1),
    right = eye(face, 1),
    smile = grin(face)
  return (t, x, y, w) => {
    left(t, x, y, w)
    right(t, x, y, w)
    smile(t, w)
    lock.rotation.z = 0.116 * sin(t * 3) + 0.245 * w * cos(t * 14)
    ring.rotation.y = 0.15 + 0.31 * cos(t * 2.4)
    face.rotation.z = 0.096 + 0.063 * sin(t * 2.1) - 0.226 * w
    face.position.y = -0.036 + 0.014 * sin(t * 2.584) + 0.036 * w
  }
}
