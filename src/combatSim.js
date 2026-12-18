// Headless battle simulation. All random choices belong to this island's seed.
const TAU = 2 * Math.PI
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(v, hi))
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, t)
const PLAYER = 'player'

const traits = {
  bruiser: { weapon: 'axe', range: 4.6, evasion: 0.18, damage: 4, speed: 4.6 },
  duelist: { weapon: 'sword', range: 4.9, evasion: 0.58, damage: 3, speed: 5.5 },
  hunter: { weapon: 'spear', range: 14, evasion: 0.58, damage: 5, speed: 4.1 },
  rookie: { weapon: 'rock', range: 4.4, evasion: 0.39, damage: 2, speed: 4.3 },
  skittish: { weapon: 'spear', range: 19, evasion: 0.95, damage: 4, speed: 4.8 },
}

export function createBattle(world, player, seed, events) {
  let state = seed ^ 0x219b21f
  function rand() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const roll = (min, max) => min + (max - min) * rand()
  const { height, biome, spawn } = world
  const floor = (x, z) => Math.max(-0.5, height(x, z))
  const humans = [],
    sharks = [],
    shots = [],
    waves = []
  const fx = (type, a) => events.fx(type, a.x, a.y, a.z)
  const actor = (kind, x, z, hp) => ({
    kind,
    x,
    z,
    hp,
    maxHp: hp,
    y: floor(x, z),
    yaw: 0,
    action: 'idle',
    phase: 0,
    speed: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    stun: 0,
    cooldown: 0,
    telegraph: null,
    death: 0,
  })
  const boss = actor('gorilla', spawn.x, spawn.z - 27, 4400)
  const combatants = events.demo ? [] : [player]
  const treeMap = new Map()
  const key = (x, z) => Math.floor(x / 5) + Math.floor(z / 5) * 128
  for (const tree of world.trees) {
    for (let dx = -5; dx <= 5; dx += 5)
      for (let dz = -5; dz <= 5; dz += 5) {
        const k = key(tree.x + dx, tree.z + dz)
        if (!treeMap.has(k)) treeMap.set(k, [])
        treeMap.get(k).push(tree)
      }
  }
  function ground(a) {
    const y = floor(a.x, a.z)
    a.y = y
    return y
  }
  function avoidTrees(a, r) {
    const near = treeMap.get(key(a.x, a.z))
    if (!near) return
    for (const tr of near) {
      if (tr.removed) continue
      const dx = a.x - tr.x,
        dz = a.z - tr.z,
        d2 = dx * dx + dz * dz
      const radius = tr.r + r
      if (d2 >= radius * radius) continue
      const push = radius / Math.sqrt(d2 || 0.0001) - 1
      a.x += dx * push
      a.z += dz * push
    }
  }
  function flattenTrees(radius) {
    if (events.demo) return
    const near = treeMap.get(key(boss.x, boss.z))
    if (!near) return
    for (const tree of near) {
      if (!tree.removed && dist(tree, boss) < radius + tree.r) {
        world.remove(tree)
        events.timber?.(tree)
      }
    }
  }
  function findLand(a, radius, min = 0) {
    const { x, z } = a
    for (let k = 0; k < 48; k++) {
      const angle = rand() * TAU,
        r = k === 0 && !min ? 0 : roll(min, radius)
      a.x = x + Math.cos(angle) * r
      a.z = z + Math.sin(angle) * r
      avoidTrees(a, a.kind === 'gorilla' ? 3.2 : 0.6)
      if (ground(a) > 0.2 && biome(a.x, a.z) !== 'lava' && dist(a, spawn) > 3) return
    }
  }
  findLand(boss, 9)
  boss.yaw = face(boss, spawn)
  boss.action = 'roar'
  boss.cooldown = 2.3
  boss.target = null
  let lastAttack = '',
    quiet = 0.18,
    elapsed = 0,
    nextDrum = 9

  const personalities = ['bruiser', 'duelist', 'hunter', 'bruiser', 'rookie', 'rookie', 'skittish', 'rookie']
  for (let i = 0; i < 99; i++) {
    const personality = personalities[Math.floor(rand() * personalities.length)]
    const spec = traits[personality]
    const h = actor('human', 0, 0, 100)
    Object.assign(h, {
      personality,
      weapon: spec.weapon,
      spec,
      range: spec.range * roll(0.95, 1.24),
      pace: spec.speed * roll(0.91, 1.12),
      flank: rand() < 0.5 ? -1 : 1,
      cooldown: roll(0.1, 3),
      attacking: 0,
      dodge: 0,
      hesitate: roll(0, 16),
      offset: rand() * TAU,
      rethink: 0,
      dx: 0,
      dz: 0,
      id: i + 1,
    })
    if (i < 12) {
      h.x = spawn.x + (i % 2 ? -1 : 1) * roll(2, 11)
      h.z = spawn.z - roll(3, 17)
      findLand(h, 7)
      h.hesitate *= 0.04
    } else findLand(h, 75, 14)
    h.yaw = face(h, boss)
    humans.push(h)
    combatants.push(h)
  }
  for (let i = 0; i < 12; i++) {
    const angle = (TAU * (i + rand() * 0.4)) / 12
    const s = actor('shark', Math.sin(angle) * 92, Math.cos(angle) * 92, 45)
    s.angle = angle
    s.y = -0.3
    s.radius = roll(88, 97)
    s.flank = i % 2 ? 1 : -1
    s.cooldown = rand()
    sharks.push(s)
  }

  function hit(a, damage, source, sourceKind = 'melee') {
    if (a.hp <= 0 || a === player || !(damage > 0)) return false
    damage = Math.min(damage, a.hp)
    a.hp -= damage
    if (source === PLAYER) events.fx('hit', a.x, a.y + (a === boss ? 3.4 : 1), a.z, damage, sourceKind)
    if (!a.hp) {
      a.action = 'dead'
      a.phase = 0
      a.telegraph = null
      a.speed = 0
      events.kill(a, source)
    }
    return true
  }
  function strike(a, amount, cause, dx, dz, power, up) {
    if (a.hp <= 0) return
    if (a === player) {
      events.damage(amount, cause, dx * power, dz * power, up)
      return
    }
    hit(a, amount, cause)
    a.vx = dx * power
    a.vz = dz * power
    a.vy = up
    a.stun = 0.25 + up * 0.055
    a.attacking = 0
  }
  function splash(center, radius, damage, cause, power, up, arc = 0) {
    for (const a of combatants) {
      if (!a.hp) continue
      const d = dist(center, a)
      if (d > radius || Math.abs(a.y - center.y) > 4) continue
      const angle = face(center, a)
      if (arc && Math.cos(angle - center.yaw) < Math.cos(arc)) continue
      strike(a, damage, cause, Math.sin(angle), Math.cos(angle), power, up)
    }
  }
  function wave(center, radius, damage, cause) {
    waves.push({
      x: center.x,
      y: center.y,
      z: center.z,
      radius,
      r: 0,
      damage,
      cause,
      age: 0,
      seen: new Set(),
    })
  }
  function advanceWaves(dt) {
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]
      w.age += dt
      w.r = w.age * 21
      for (const a of combatants) {
        if (!a.hp || w.seen.has(a)) continue
        const d = dist(w, a)
        if (d > w.r + 0.5 || d > w.radius) continue
        w.seen.add(a)
        // A well-timed jump clears the outer shockwave, never its impact crater.
        if (d > 4 && (a.y - floor(a.x, a.z) > 0.65 || Math.abs(a.y - w.y) > 4)) continue
        const angle = face(w, a)
        const pulse = w.cause === 'Thunder drums'
        strike(
          a,
          d < 4 && !pulse ? w.damage + 12 : w.damage,
          w.cause,
          Math.sin(angle),
          Math.cos(angle),
          pulse ? 5 : 11,
          pulse ? 2 : 7
        )
      }
      if (w.r > w.radius) waves.splice(i, 1)
    }
  }
  function shoot(origin, vx, vy, vz, damage, owner) {
    const p = { x: origin.x, y: origin.y + 1.52, z: origin.z, vx, vy, vz, owner, damage, age: 0 }
    shots.push(p)
    if (owner === PLAYER) fx('throw', p)
  }
  function throwSpear(dx, dy, dz, damage) {
    if (shots.some((p) => p.owner === PLAYER)) return false
    shoot(player, 38 * dx, 38 * dy, 38 * dz, damage, PLAYER)
    return true
  }
  function fromHunter(h) {
    const t = Math.max(0.18, dist(h, boss) / 24)
    const dx = boss.x - h.x + boss.vx * t * 0.65 + roll(-1.4, 1.4)
    const dz = boss.z - h.z + boss.vz * t * 0.65 + roll(-1.4, 1.4)
    shoot(h, dx / t, (boss.y - h.y + 0.6) / t + 4 * t, dz / t, h.spec.damage, h)
  }
  function collides(p, a, r, h) {
    if (!a.hp || p.y < a.y - 0.25 || p.y > a.y + h) return false
    const dx = p.x - a.x,
      dz = p.z - a.z
    return dx * dx + dz * dz < r * r
  }
  function advanceShots(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const p = shots[i],
        mine = p.owner === PLAYER
      p.age += dt
      if (p.returnAt !== undefined) {
        const t = (p.age - p.returnAt) / 0.4
        if (t >= 1) {
          shots.splice(i, 1)
          continue
        }
        p.x = p.startX + (player.x - p.startX) * t
        p.z = p.startZ + (player.z - p.startZ) * t
        p.y = p.startY + (player.y + 1.25 - p.startY) * t + 3.5 * t * (1 - t)
        continue
      }
      p.vy -= 8 * dt
      p.x += p.vx * dt
      p.z += p.vz * dt
      p.y += p.vy * dt
      let done = p.age > (mine ? 0.8 : 1.6) || p.y < floor(p.x, p.z)
      if (collides(p, boss, 3.8, boss.action === 'drum' ? 10.5 : 8.1)) {
        hit(boss, p.damage, mine ? PLAYER : 'Spear', 'throw')
        done = true
      } else if (!events.demo && !mine && collides(p, player, 0.54, 1.95)) {
        events.damage(12, 'Stray spear', p.vx * 0.1, p.vz * 0.1, 1)
        fx('throw', p)
        done = true
      } else if (mine) {
        for (const s of sharks)
          if (collides(p, s, 1.48, 1.55)) {
            hit(s, p.damage, PLAYER, 'throw')
            done = true
            break
          }
      }
      if (!done) continue
      if (mine) Object.assign(p, { returnAt: p.age, startX: p.x, startY: p.y, startZ: p.z })
      else shots.splice(i, 1)
    }
  }

  // Choose from the entire roster. A skirmisher at the same range as the
  // player has the same odds of drawing the next combo.
  function chooseTarget() {
    if (!events.demo && player.boat && player.hp > 0) return player
    let best = Infinity,
      choice
    for (const a of combatants) {
      if (a.hp <= 0) continue
      const score = (9 + dist(a, boss)) * roll(0.3, 1)
      if (score < best) {
        best = score
        choice = a
      }
    }
    return choice
  }
  function warn(a, type, x, z, radius, duration) {
    const w = { type, x, z, radius, left: duration, duration }
    w.y = Math.max(0, height(x, z))
    w.fromX = a.x
    w.fromY = a.y
    w.fromZ = a.z
    w.yaw = face(a, w)
    a.telegraph = w
    a.phase = 0
    a.speed = 0
    return w
  }
  function beginAttack(target) {
    const d = dist(boss, target),
      boat = target === player && player.boat
    const r = rand()
    let type
    if (boat) type = d > 36 ? 'boulder' : d > 6 ? 'jump' : 'slam'
    else if (elapsed >= nextDrum) type = 'drum'
    else if (d > 29) type = lastAttack === 'boulder' ? 'jump' : 'boulder'
    else if (d > 12) type = r < 0.2 ? 'charge' : r < 0.38 ? 'boulder' : 'jump'
    else if (d > 5.5) type = r < 0.48 ? 'charge' : r < 0.72 ? 'jump' : 'slam'
    else if (r < 0.43 && lastAttack !== 'slam') type = 'slam'
    else if (r < 0.83) type = 'swipe'
    else type = 'jump'
    lastAttack = type
    boss.yaw = face(boss, target)
    const reach = type === 'charge' ? 20 : type === 'jump' ? 31 : 140
    let x = target.x,
      z = target.z
    if (target === player) {
      const lead = boat ? roll(1.24, 1.82) : 0.42
      x += clamp(player.vx || 0, -10, 10) * lead
      z += clamp(player.vz || 0, -10, 10) * lead
    }
    const scale = Math.min(type === 'charge' ? 2.6 : 1, reach / Math.max(0.1, dist(boss, { x, z })))
    x = boss.x + (x - boss.x) * scale
    z = boss.z + (z - boss.z) * scale
    if (type === 'drum') {
      warn(boss, type, boss.x, boss.z, 16, 2.4).beats = 0
      boss.action = 'drum'
      nextDrum = elapsed + 22
      fx('roar', boss)
    } else if (type === 'jump') {
      warn(boss, type, x, z, 10, 1.46)
      boss.action = 'jump'
      fx('jump', boss)
    } else if (type === 'slam') {
      warn(boss, type, boss.x, boss.z, 12, 1.06)
      boss.action = 'slam'
      fx('roar', boss)
    } else if (type === 'swipe') {
      warn(boss, type, boss.x, boss.z, 7.9, 0.61).yaw = boss.yaw
      boss.action = 'attack'
    } else if (type === 'boulder') {
      warn(boss, type, x, z, 4.9, 1.85)
      boss.action = 'throw'
      fx('roar', boss)
    } else {
      warn(boss, type, x, z, 4.3, 1.38).seen = new Set()
      boss.action = 'roar'
      fx('charge', boss)
    }
  }
  function advanceAttack(dt) {
    const w = boss.telegraph
    w.left -= dt
    const p = 1 - Math.max(w.left, 0) / w.duration
    boss.phase = p
    if (w.type === 'drum') {
      if (w.beats < 3 && p >= 0.29 + w.beats * 0.22) {
        w.beats++
        fx('slam', boss)
        wave(boss, w.radius, 12, 'Thunder drums')
      }
    } else if (w.type === 'jump') {
      const t = clamp((p - 0.12) / 0.88)
      boss.x = w.fromX + (w.x - w.fromX) * t
      boss.z = w.fromZ + (w.z - w.fromZ) * t
      boss.y = Math.max(floor(boss.x, boss.z), w.fromY + (w.y - w.fromY) * t + 39 * t * (1 - t))
      if (p >= 1) {
        flattenTrees(3.7)
        fx('slam', boss)
        wave(boss, w.radius, 46, 'Silverback leap')
      }
    } else if (w.type === 'charge') {
      if (p < 0.52) {
        boss.phase = p / 0.52
        return
      }
      const t = (p - 0.52) / 0.48
      boss.action = 'run'
      boss.speed = 1
      boss.x = w.fromX + (w.x - w.fromX) * t
      boss.z = w.fromZ + (w.z - w.fromZ) * t
      ground(boss)
      flattenTrees(2.3)
      for (const a of combatants) {
        if (!a.hp || w.seen.has(a) || dist(a, boss) > w.radius || Math.abs(a.y - boss.y) > 3.5) continue
        w.seen.add(a)
        strike(a, 70, 'Silverback charge', Math.sin(w.yaw), Math.cos(w.yaw), 16, 6)
        fx('swing', a)
      }
    } else if (w.type === 'boulder') {
      boss.phase = clamp(p * 1.68)
      if (p >= 0.32 && !w.thrown) {
        w.thrown = true
        fx('throw', boss)
      }
      if (p >= 1) {
        fx('slam', w)
        splash(w, w.radius, 55, 'Flying boulder', 9, 5)
      }
    } else if (w.type === 'swipe') {
      boss.phase = 0.5 * p
      if (p >= 1) {
        fx('swing', boss)
        splash(boss, w.radius, 58, 'Silverback swipe', 12, 4, 1.84)
      }
    } else {
      boss.phase = 0.64 * p
      if (p >= 1) {
        flattenTrees(4.4)
        fx('slam', boss)
        wave(boss, w.radius, 46, 'Silverback slam')
      }
    }
    if (p < 1) return
    boss.telegraph = null
    boss.target = null
    boss.cooldown = roll(1.02, 1.53)
    if (w.type === 'boulder') boss.cooldown = 0.48
  }
  function bossBrain(dt) {
    boss.vx = boss.vz = 0
    if (boss.telegraph) {
      advanceAttack(dt)
      return
    }
    boss.cooldown -= dt
    if (quiet > 0 && (quiet -= dt) <= 0) fx('roar', boss)
    if (elapsed < 2.3) {
      boss.phase = elapsed / 2.3
      return
    }
    if (boss.cooldown > 0.46) {
      boss.phase = clamp(boss.phase + dt * 1.25)
      boss.speed = 0
      return
    }
    if (!boss.target || !boss.target.hp || player.boat) boss.target = chooseTarget()
    if (!boss.target) return
    const target = boss.target
    boss.yaw = turn(boss.yaw, face(boss, target), dt * 12)
    boss.speed = 0
    boss.action = 'idle'
    if (dist(boss, target) > 5.3) {
      boss.action = 'run'
      boss.speed = 1
      boss.vx = Math.sin(boss.yaw) * 7.5
      boss.vz = Math.cos(boss.yaw) * 7.5
      boss.x += boss.vx * dt
      boss.z += boss.vz * dt
      avoidTrees(boss, 1.8)
      ground(boss)
    }
    if (boss.cooldown <= 0) beginAttack(target)
  }

  function sharksBrain(s, dt) {
    const d = dist(player, s)
    s.cooldown -= dt
    s.speed = 0.7
    if (s.telegraph) {
      const w = s.telegraph
      w.left -= dt
      const t = 1 - Math.max(0, w.left) / w.duration
      const l = clamp((t - 0.56) / 0.44)
      s.x = w.fromX + (w.x - w.fromX) * l
      s.z = w.fromZ + (w.z - w.fromZ) * l
      s.y = -0.29 + 3.5 * l * (1 - l)
      s.action = 'attack'
      s.phase = t
      if (l > 0 && dist(s, player) < 2.35 && !w.bit && player.y < 1.8) {
        w.bit = true
        fx('bite', s)
        strike(player, 31, 'Shark bite', Math.sin(s.yaw), Math.cos(s.yaw), 5, 1)
      }
      if (t >= 1) {
        s.telegraph = null
        s.cooldown = 2.6
        fx('splash', s)
      }
      return
    }
    s.y = -0.29 + 0.08 * Math.sin(elapsed * 3 + s.angle)
    s.action = 'run'
    const hunting =
      !events.demo && (player.boat || (player.y < 0.1 && height(player.x, player.z) < 0)) && d < 50
    if (hunting) {
      s.yaw = face(s, player)
      if (d < 11 && s.cooldown <= 0) {
        const x = player.x + clamp(player.vx || 0, -9, 9) * 0.84
        const z = player.z + clamp(player.vz || 0, -9, 9) * 0.84
        if (height(x, z) < 0.1) {
          s.yaw = warn(s, 'bite', x, z, 2.35, 1.16).yaw
          fx('splash', s)
          return
        }
      }
      if (s.cooldown > 0 && d < 7) s.yaw += 1.9 * s.flank
      const nx = s.x + Math.sin(s.yaw) * dt * 13,
        nz = s.z + Math.cos(s.yaw) * dt * 13
      if (height(nx, nz) < 0.01) {
        s.x = nx
        s.z = nz
      }
      s.angle = Math.atan2(s.x, s.z)
    } else {
      s.angle += dt * 0.046 * s.flank
      const p = { x: Math.sin(s.angle) * s.radius, z: Math.cos(s.angle) * s.radius }
      s.yaw = face(s, p)
      const f = clamp((6 * dt) / Math.max(0.001, dist(p, s)))
      s.x += (p.x - s.x) * f
      s.z += (p.z - s.z) * f
    }
  }

  function rethink(h, d) {
    let angle = face(h, boss),
      pace = 1
    if (h.dodge > 0) {
      const w = h.danger
      if (w.type === 'charge') angle = w.yaw + Math.PI * 0.5 * h.flank
      else angle = face(w, h)
      pace = 1.6
    } else if (d < h.range * 0.86 || (h.cooldown > 0 && d < h.range && h.spec.evasion > 0.5)) {
      angle += 2.3 * h.flank
      pace = 0.8
    } else if (d < h.range + 1) {
      angle += (Math.PI / 2) * h.flank
      pace = 0.54
    } else if (d < h.range + 6) angle += 0.38 * h.flank
    // Slide around trunks, shorelines, and the volcano's steepest faces.
    let best = -Infinity
    for (let i = 0; i < 7; i++) {
      const yaw = angle + Math.ceil(i / 2) * 0.82 * (i % 2 ? -1 : 1) * h.flank
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw)
      const x = h.x + dx * 1.7,
        z = h.z + dz * 1.7
      const y = height(x, z)
      let score = -i * 0.31 - Math.max(0, Math.abs(h.y - y) - 1.05) * 4
      if (y < 0) score -= y < -0.6 ? 5 : 1
      if (biome(x, z) === 'lava') score -= 8
      const near = treeMap.get(key(x, z))
      if (near)
        for (const tr of near)
          if (!tr.removed && (tr.x - x) ** 2 + (tr.z - z) ** 2 < (tr.r + 0.56) ** 2) score -= 3
      if (score > best) {
        h.dx = dx * pace
        h.dz = dz * pace
        best = score
      }
      if (score === 0) break
    }
    h.rethink = roll(0.12, 0.23)
  }
  function humanBrain(h, dt) {
    h.cooldown -= dt
    h.dodge -= dt
    h.hesitate -= dt
    h.rethink -= dt
    if (h.stun > 0 || h.vy !== 0) {
      h.x += h.vx * dt
      h.z += h.vz * dt
      h.y += h.vy * dt
      h.vx *= 1 - dt * 2
      h.vz *= 1 - dt * 2
      h.vy -= 23 * dt
      const g = floor(h.x, h.z)
      if (h.y <= g) {
        h.y = g
        h.vy = 0
      }
      h.stun = Math.max(0, h.stun - dt)
      h.action = 'hurt'
      h.phase = clamp(1 - h.stun * 1.8)
      h.speed = 0
      return
    }
    if (!boss.hp || h.hesitate > 0) {
      h.action = 'idle'
      h.speed = 0
      return
    }
    const w = boss.telegraph
    if (w && h.danger !== w) {
      h.danger = w
      if ((dist(w, h) < w.radius + 1 || w.type === 'charge') && rand() < h.spec.evasion) {
        h.dodge = w.left + roll(0.1, 0.48)
        h.rethink = 0
      }
    }
    const d = dist(h, boss),
      ranged = h.weapon === 'spear'
    if (h.cooldown <= 0 && d < h.range + 1 && h.dodge <= 0 && !h.attacking) {
      h.attacking = 0.68
      h.cooldown = ranged ? roll(3.2, 5.1) : roll(1.5, 2.6)
    }
    if (h.attacking > 0) {
      h.yaw = turn(h.yaw, face(h, boss), dt * 15)
      h.action = ranged ? 'throw' : 'attack'
      h.speed = 0
      h.phase = 1 - h.attacking / 0.68
      if (h.attacking > 0.34 && h.attacking - dt <= 0.34) {
        if (ranged) fromHunter(h)
        else if (d < 6.25 && Math.abs(h.y - boss.y) < 3) hit(boss, h.spec.damage, 'Contestant')
      }
      h.attacking = Math.max(0, h.attacking - dt)
      return
    }
    if (h.rethink <= 0) rethink(h, d)
    h.action = 'run'
    h.yaw = turn(h.yaw, Math.atan2(h.dx, h.dz), dt * 9)
    h.speed = clamp(Math.hypot(h.dx, h.dz))
    const speed = dt * h.pace * (h.y < 0 ? 0.55 : 1)
    h.x += h.dx * speed
    h.z += h.dz * speed
    avoidTrees(h, 0.36)
    ground(h)
    if (biome(h.x, h.z) === 'lava') hit(h, dt * 45, 'Lava')
  }

  function separate(dt) {
    for (let i = 0; i < humans.length; i++) {
      const h = humans[i]
      if (!h.hp || h.stun > 0) continue
      for (let j = i + 1; j < humans.length; j++) {
        const b = humans[j]
        if (!b.hp) continue
        const dx = h.x - b.x,
          dz = h.z - b.z
        if (dx * dx + dz * dz > 1.28) continue
        const d = Math.sqrt(dx * dx + dz * dz)
        const k = ((1.14 - d) * Math.min(0.5, dt * 10)) / (d || 1)
        h.x += dx * k
        h.z += dz * k
        b.x -= dx * k
        b.z -= dz * k
      }
      const d = dist(h, player)
      if (!events.demo && d < 1.35) {
        const a = face(player, h)
        h.x += Math.sin(a) * (1.35 - d) * dt * 12
        h.z += Math.cos(a) * (1.35 - d) * dt * 12
      }
    }
  }

  function step(dt) {
    elapsed += dt
    if (boss.hp > 0) bossBrain(dt)
    else {
      boss.death += dt
      boss.phase = clamp(boss.death / 1.3)
      boss.y = Math.max(floor(boss.x, boss.z), boss.y - 17 * dt)
    }
    for (const h of humans) {
      if (h.hp > 0) humanBrain(h, dt)
      else if (h.death < 3) {
        h.death += dt
        h.phase = clamp(h.death / 0.64)
        h.x += h.vx * dt
        h.z += h.vz * dt
        h.vx *= 1 - dt * 3
        h.vz *= 1 - dt * 3
        h.vy -= 23 * dt
        h.y = Math.max(floor(h.x, h.z), h.y + h.vy * dt) - Math.max(0, h.death - 2) * 1.6
      }
    }
    separate(dt)
    for (const s of sharks) {
      if (s.hp > 0) sharksBrain(s, dt)
      else {
        s.death += dt
        s.phase = clamp(s.death / 0.8)
        s.y -= dt
      }
    }
    advanceShots(dt)
    advanceWaves(dt)
  }

  function update(dt) {
    const n = Math.ceil(dt * 60)
    for (let i = 0; i < n; i++) step(dt / n)
  }
  return {
    humans,
    boss,
    sharks,
    waves,
    shots,
    update,
    hit,
    throwSpear,
    get spearOut() {
      return shots.some((p) => p.owner === PLAYER)
    },
  }
}
