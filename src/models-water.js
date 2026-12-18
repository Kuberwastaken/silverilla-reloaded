import { Sculpt, group, PI, sin, cos, ease, tint } from './models-mesh.js'

const back = 0x435772,
  belly = 0xc5d8d8,
  fin = 0x354967,
  jaw = 0x451b23

export function createShark() {
  const root = group(),
    body = group(root),
    tail = group(body, 0, 0, -0.619)
  const b = new Sculpt()
  b.oval(back, 0, 0, 0.139, 0.46, 0.48, 1.357, 0, 0, 0, 10)
    .oval(belly, 0, -0.125, 0.254, 0.431, 0.407, 1.176, 0, 0, 0, 10)
    .shard(fin, [0, 0.306, 0.134], [0, 1.021, -0.219], 0.337, 0.107)
    .shard(back, [0, 0.252, 0.285], [0, 0.984, -0.183], 0.267, 0.137)
    .oval(jaw, 0, -0.172, 1.204, 0.353, 0.148, 0.279)
    .oval(belly, 0, -0.332, 1.128, 0.351, 0.093, 0.331)
    .oval(back, 0, 0.055, 1.137, 0.423, 0.206, 0.462)
  for (const s of [-1, 1]) {
    b.shard(fin, [0.284 * s, -0.069, 0.202], [1.115 * s, -0.195, -0.294], 0.125, 0.327)
      .oval(0x101222, 0.351 * s, 0.111, 1.237, 0.068, 0.073, 0.083)
      .oval(0xfaf5da, 0.379 * s, 0.126, 1.296, 0.015, 0.019, 0.024)
    for (let i = 0; i < 3; i++) {
      const x = (0.044 + i * 0.087) * s
      b.shard(0xfdf3df, [x, -0.086, 1.47 - i * 0.024], [x, -0.211, 1.45 - i * 0.023], 0.055)
        .shard(0xfdf3df, [x, -0.267, 1.428 - i * 0.019], [x, -0.192, 1.438 - i * 0.018], 0.044)
        .oval(fin, (0.429 - i * 0.007) * s, 0, 0.396 + i * 0.084, 0.032, 0.155, 0.026, 0, 0.229)
    }
  }
  b.build(body)
  new Sculpt()
    .shard(back, [0, 0, 0], [0, 0.017, -0.997], 0.347, 0.378, 8, 0.217)
    .shard(back, [0, 0.017, -0.879], [0, 0.662, -1.23], 0.186, 0.113)
    .shard(back, [0, 0.018, -0.858], [0, -0.41, -1.157], 0.155, 0.096)
    .build(tail)
  root.userData.animate = (t, action = 'idle', p = 0, speed = 0) => {
    const bite = action === 'attack' ? sin(PI * p) : 0
    const dead = action === 'dead' ? ease(p, 0, 0.59) : 0
    tail.rotation.y = 0.534 * sin(8.4 * t)
    body.rotation.set(-0.467 * bite, 0.115 * cos(8.4 * t), dead * PI + 0.069 * sin(4 * t))
    body.position.y = 0.047 * cos(4.7 * t) + bite * 0.261 - dead * 0.38
  }
  return root
}

export function createBoat() {
  const root = group(),
    b = new Sculpt()
  const plank = 0xad6031,
    rope = 0xe7bb71
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.346,
      z = 2.078 - 0.067 * i * i
    b.box(tint(plank, 1 + b.rand() * 0.33), x, 0.071, 0, 0.339, 0.358, z * 2, 0.398)
      .box(0xe7b172, x, 0.077, z, 0.257, 0.286, 0.033, 0.38)
      .box(0x874625, x, 0.079, z + 0.014, 0.144, 0.143, 0.032, 0.42)
    for (const s of [-1, 1]) {
      b.box(rope, x, 0.091, 1.217 * s, 0.354, 0.376, 0.084, 0.162).box(
        0x72422b,
        x,
        0.091,
        1.129 * s,
        0.354,
        0.376,
        0.075,
        0.162
      )
    }
    for (let j = 0; j < 6; j++)
      b.box(
        tint(plank, 0.618 + b.rand() * 0.41),
        x + b.rand() * 0.214 - 0.107,
        0.251,
        (b.rand() - 0.5) * z * 1.52,
        0.027,
        0.011,
        0.146 + b.rand() * 0.266
      )
  }
  for (const s of [-1, 1]) {
    b.box(0x793f28, s * 1.047, 0.299, 0, 0.213, 0.192, 2.99, 0.281)
    for (const d of [-1, 1]) {
      b.box(0x60372b, s * 1.078, 0.394, d * 1.225, 0.133, 0.616, 0.137, 0.341).box(
        rope,
        s * 1.078,
        0.538,
        d * 1.225,
        0.157,
        0.105,
        0.161,
        0.388
      )
    }
    b.box(rope, s * 1.078, 0.532, 0, 0.047, 0.058, 2.47, 0.245)
  }
  b.box(0x73482e, -0.914, 0.92, -1.117, 0.114, 2.113, 0.102, 0.416)
    .box(0xe84a2f, -0.914, 1.753, -1.411, 0.048, 0.344, 0.619, 0.124)
    .shard(0xf96538, [-0.914, 1.761, -1.703], [-0.914, 1.675, -2.174], 0.029, 0.17)
  const hull = b.build(root)
  root.userData.animate = (t) => {
    hull.rotation.x = 0.034 * sin(3.14 * t)
    hull.rotation.z = 0.042 * cos(2.93 * t)
    hull.position.y = 0.044 * sin(4.31 * t)
  }
  return root
}
