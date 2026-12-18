import { Sculpt, group, PI, sin, cos, ease } from './models-mesh.js'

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

