import * as T from 'three'

// Short-lived fragments for movement through sand, water, and air. Fixed pool
// keeps a large shockwave and a whole crowd running in one instanced draw.
export function createTrails(root, seed, world) {
  const limit = 420,
    buffer = Array.from({ length: limit }, () => ({ life: 0 }))
  const debris = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), limit)
  debris.frustumCulled = false
  debris.count = 0
  root.add(debris)
  const m = new T.Matrix4(),
    color = new T.Color()
  let head = 0,
    state = seed ^ 0x722914
  const rand = () => (state = (1664525 * state + 1013904223) >>> 0) / 4294967296
  function puff(x, y, z, dx, dy, dz, size, duration, hex, gravity) {
    const p = buffer[head]
    head = (head + 1) % limit
    p.x = x
    p.y = y
    p.z = z
    p.dx = dx
    p.dy = dy
    p.dz = dz
    p.size = size
    p.duration = p.life = duration
    p.color = hex
    p.gravity = gravity
  }
  function gravel(w) {
    const count = Math.round(w.radius * 4)
    for (let i = 0; i < count; i++) {
      const a = (i * 6.283185) / count,
        dx = Math.sin(a),
        dz = Math.cos(a)
      const r = 0.85 + rand() * 2.9,
        speed = 10 + 7 * rand()
      const x = w.x + r * dx,
        z = w.z + r * dz
      const y = world.height(x, z),
        wet = y <= 0
      const c = wet ? 0xbdffff : rand() < 0.3 ? 0xffca69 : rand() < 0.4 ? 0x725046 : 0xaa7451
      puff(
        x,
        Math.max(0.12, y + 0.14),
        z,
        speed * dx,
        4 + 8 * rand(),
        speed * dz,
        0.13 + rand() * 0.38,
        0.32 + rand() * 0.67,
        c,
        26
      )
    }
  }
  function timber(tree) {
    for (let i = 0; i < 38; i++) {
      const leaves = i > 16
      const y = tree.y + rand() * 3 + (leaves ? 3 : 0)
      const c = leaves ? (rand() > 0.5 ? 0x57a836 : 0x82cb47) : rand() > 0.5 ? 0x753724 : 0xbb763d
      puff(
        tree.x,
        y,
        tree.z,
        14 * rand() - 7,
        7 * rand(),
        14 * rand() - 7,
        0.22 + rand() * 0.41,
        0.5 + rand() * 0.75,
        c,
        21
      )
    }
  }
  function tick(dt, battle, player, demo) {
    for (const w of battle.waves)
      if (!w.debris) {
        gravel(w)
        w.debris = true
      }
    for (const p of battle.shots) {
      if (p.owner !== 'player' && rand() > dt * 8) continue
      puff(
        p.x,
        p.y,
        p.z,
        -p.vx * 0.05,
        0,
        -p.vz * 0.05,
        0.069,
        0.18,
        p.returnAt === undefined ? 0xffdb72 : 0x75fff0,
        1
      )
    }
    for (const h of battle.humans) {
      if (h.action !== 'run' || rand() > dt * 2.45 || !h.mesh.visible || h.y < 0) continue
      if (!demo && (player.x - h.x) ** 2 + (player.z - h.z) ** 2 > 34 * 34) continue
      const x = h.x - h.dx * 0.4,
        z = h.z - h.dz * 0.4
      puff(x, h.y + 0.078, z, -h.dx, 0.63, -h.dz, 0.09 + rand() * 0.11, 0.34, 0xd8b985, 1)
    }
    const boss = battle.boss
    if (boss.action === 'run' && rand() < 28 * dt) {
      const s = rand() < 0.5 ? -1 : 1
      const x = boss.x + Math.cos(boss.yaw) * 1.5 * s,
        z = boss.z - Math.sin(boss.yaw) * 1.5 * s
      puff(x, boss.y + 0.3, z, -boss.vx * 0.4, 2, -boss.vz * 0.4, 0.21 + rand() * 0.31, 0.38, 0xf4cc94, 6)
    }
    if (player.boat && !demo)
      for (const s of [-1, 1]) {
        const speed = Math.hypot(player.vx, player.vz)
        if (speed < 1 || rand() > dt * 42) continue
        const dx = player.vx / speed,
          dz = player.vz / speed
        puff(
          player.x + dz * s * 0.89 - dx,
          0.12,
          player.z - dx * s * 0.89 - dz,
          dz * s * 1.65,
          rand() * 1.9,
          -dx * s * 1.65,
          0.12 + rand() * 0.11,
          0.47,
          0xd1ffff,
          7
        )
      }
    for (const s of battle.sharks)
      if (s.mesh.visible && s.hp && rand() < dt * (s.telegraph ? 50 : 9)) {
        puff(
          s.x + 0.49 - rand(),
          0.12,
          s.z + 0.49 - rand(),
          1 - 2 * rand(),
          s.telegraph ? 3 : 1.2,
          1 - 2 * rand(),
          0.11 + rand() * 0.12,
          0.39,
          0xafffff,
          9
        )
      }
    let count = 0
    for (const p of buffer) {
      if (p.life <= 0) continue
      p.life -= dt
      if (p.life <= 0) continue
      p.dy -= p.gravity * dt
      p.x += p.dx * dt
      p.y += p.dy * dt
      p.z += p.dz * dt
      const size = p.size * Math.sqrt(p.life / p.duration)
      m.makeScale(size, size, size).setPosition(p.x, p.y, p.z)
      debris.setMatrixAt(count, m)
      debris.setColorAt(count++, color.setHex(p.color))
    }
    debris.count = count
    if (count) debris.instanceMatrix.needsUpdate = debris.instanceColor.needsUpdate = true
  }
  return { tick, timber }
}
