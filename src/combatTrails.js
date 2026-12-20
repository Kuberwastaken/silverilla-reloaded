import * as T from 'three'

// Short-lived fragments for movement through sand, water, and air. Fixed pool
// keeps a large shockwave and a whole crowd running in one instanced draw.
export function createTrails(root, seed, world) {
  const limit = 1100,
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
  // A pair of concentric splashes gives the pilot a clear read on where a
  // missed boulder landed. Both use the existing pool and one instanced draw.
  function splashdown(w) {
    for (let i = 0; i < 116; i++) {
      const a = i * 2.39996
      const dx = Math.sin(a),
        dz = Math.cos(a)
      const outer = i % 3 === 0
      const radius = outer ? 2.6 : 1.2 + rand()
      const velocity = outer ? 7 + rand() * 5 : 2.7 + rand() * 2
      puff(
        w.x + radius * dx,
        0.17,
        w.z + radius * dz,
        velocity * dx,
        outer ? 3 + rand() * 2 : 7 + rand() * 8,
        velocity * dz,
        0.16 + 0.57 * rand(),
        outer ? 0.46 : 0.77,
        rand() < 0.52 ? 0xbdfbff : 0x57caef,
        27
      )
    }
  }
  // Local contact bursts share the crowd's particle pool. Bark comes
  // off the near face of a trunk, sparks from the binding in the palm.
  function work(h, kind, target) {
    if (kind === 'open') return // The hinged lid has its own reward effect.
    const tree = kind === 'chop' || kind === 'fell'
    const craft = kind === 'craft' || kind === 'finish'
    const sx = Math.sin(h.yaw),
      sz = Math.cos(h.yaw)
    const x = craft ? h.x + 0.52 * sx + 0.24 * sz : target.x - (tree ? target.r * sx : 0)
    const z = craft ? h.z + 0.52 * sz - 0.24 * sx : target.z - (tree ? target.r * sz : 0)
    const y = target.y + (tree ? 1.19 : kind === 'finish' ? 1.25 : 0.69)
    for (let i = 0; i < (tree ? 13 : 8); i++) {
      const color = tree ? (i % 2 ? 0xffb75d : 0x97431e) : i % 2 ? 0xffdc63 : 0xfffacd
      const spread = tree ? 4 : 2
      puff(
        x,
        y,
        z,
        (rand() - 0.5) * spread - (tree ? sx : 0),
        rand() * 3 + 0.8,
        (rand() - 0.5) * spread - (tree ? sz : 0),
        (tree ? 0.1 : 0.053) * (0.7 + rand()),
        0.23 + rand() * 0.25,
        color,
        tree ? 20 : 13
      )
    }
  }
  function peel(point, dt) {
    for (let i = 0; i < Math.min(22, dt * 360); i++) {
      puff(
        point.x + 2 * (rand() - 0.5),
        point.y + 1.4 * (rand() - 0.5),
        point.z + 2 * (rand() - 0.5),
        rand() * 3 - 1.5,
        rand() * 4,
        rand() * 3 - 1.5,
        0.17 + rand() * 0.55,
        0.24 + rand() * 0.16,
        rand() < 0.65 ? 0xffdf0e : 0xfffea0,
        11
      )
    }
  }
  function cinders(point, dt) {
    for (let i = 0; i < Math.min(14, dt * 240); i++)
      puff(
        point.x + 4 * (rand() - 0.5),
        point.y + 4 * (rand() - 0.5),
        point.z + 4 * (rand() - 0.5),
        rand() - 0.5,
        1.2 + rand(),
        rand() - 0.5,
        0.13 + rand() * 0.41,
        0.183 + rand() * 0.241,
        rand() < 0.47 ? 0xff7e16 : 0xffcb39,
        8
      )
  }
  function tick(dt, battle, player, demo) {
    for (const w of battle.waves) {
      const sprays = Math.min(38, Math.ceil(dt * (143 + w.r * 13)))
      for (let i = 0; i < sprays; i++) {
        const a = rand() * Math.PI * 2,
          dx = Math.cos(a),
          dz = Math.sin(a)
        const x = w.x + dx * w.r,
          z = w.z + dz * w.r
        const wet = world.height(x, z) < 0
        const c = wet ? 0xbafafa : rand() > 0.54 ? 0xffdc86 : w.raging ? 0xff4a1b : 0xc78454
        puff(
          x,
          Math.max(0, world.height(x, z)) + 0.21,
          z,
          dx * 8,
          3 + rand() * 7,
          dz * 8,
          0.11 + rand() * 0.24,
          0.38 + rand() * 0.4,
          c,
          20
        )
      }
      if (!w.debris) {
        if (world.height(w.x, w.z) < 0) {
          for (let i = 0; i < 116; i++) {
            const a = rand() * Math.PI * 2,
              dx = Math.cos(a),
              dz = Math.sin(a)
            const speed = 3 + rand() * 5
            puff(
              w.x + dx * 3,
              0.18,
              w.z + dz * 3,
              dx * speed,
              5 + rand() * 11,
              dz * speed,
              0.13 + rand() * 0.32,
              0.4 + rand() * 0.57,
              rand() > 0.5 ? 0xbffbff : 0x60d7ed,
              25
            )
          }
        }
        w.debris = true
      }
    }
    for (const p of battle.shots) {
      if (p.arrow && p.enchanted) {
        for (let i = 0; i < 5; i++) {
          const delay = dt * i * 0.21
          puff(
            p.x - p.vx * delay,
            p.y - p.vy * delay,
            p.z - p.vz * delay,
            rand() * 2 - 1,
            rand() * 2,
            rand() * 2 - 1,
            0.12,
            0.21,
            rand() < 0.5 ? 0x71f6ff : 0xee60ff,
            1
          )
        }
        continue
      }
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
      if ((h.action !== 'run' && h.action !== 'panic') || rand() > dt * 2.45 || !h.mesh.visible || h.y < 0)
        continue
      if (!demo && (player.x - h.x) ** 2 + (player.z - h.z) ** 2 > 34 * 34) continue
      const x = h.x - h.dx * 0.4,
        z = h.z - h.dz * 0.4
      puff(x, h.y + 0.078, z, -h.dx, 0.63, -h.dz, 0.09 + rand() * 0.11, 0.34, 0xd8b985, 1)
    }
    const boss = battle.boss,
      scale = boss.size
    if (boss.raging && boss.hp > 0) {
      for (let i = 0; i < Math.min(20, Math.ceil(dt * 225)); i++) {
        const a = rand() * Math.PI * 2,
          dx = Math.sin(a),
          dz = Math.cos(a)
        const y = boss.y + (0.43 + rand() * 4) * scale
        puff(
          boss.x + dx * 3.15 * scale,
          y,
          boss.z + dz * 3.15 * scale,
          dz * 3,
          4 + rand() * 7,
          -dx * 3,
          (0.08 + rand() * 0.3) * Math.sqrt(scale),
          0.34 + rand() * 0.31,
          rand() < 0.71 ? 0xff3425 : 0xffb71e,
          -1
        )
      }
    }
    if (boss.action === 'jump' && boss.telegraph && boss.phase > 0.18) {
      const w = boss.telegraph
      if (!w.launched) {
        gravel({ x: w.fromX, z: w.fromZ, radius: 24 })
        w.launched = true
      }
      const down = boss.phase > 0.59
      for (let i = 0; i < Math.ceil(dt * 131); i++) {
        const a = rand() * Math.PI * 2,
          dx = Math.sin(a),
          dz = Math.cos(a)
        puff(
          boss.x + dx * 2 * scale,
          boss.y + 2 * scale,
          boss.z + dz * 2 * scale,
          dx * 2,
          down ? 14 : -11,
          dz * 2,
          0.25 * scale,
          0.33,
          boss.raging ? 0xff8836 : 0xffdfaf,
          3
        )
      }
    }
    if (boss.action === 'run' && rand() < 28 * dt) {
      const s = rand() < 0.5 ? -1 : 1
      const x = boss.x + Math.cos(boss.yaw) * 1.5 * s * scale,
        z = boss.z - Math.sin(boss.yaw) * 1.5 * s * scale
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
  return { tick, timber, splashdown, cinders, peel, work }
}
