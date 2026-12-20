import { createEncounter, createFooting } from './combatEncounter.js'
import { createSquads } from './combatSquads.js'
// Headless battle simulation. All random choices belong to this island's seed.
const TAU = 2 * Math.PI
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(v, hi))
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, t)
const PLAYER = 'player'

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
    hitFlash: 0,
  })
  const den = world.bossSpawn || { x: spawn.x, z: spawn.z - 27 }
  const footing = createFooting(world)
  const boss = actor('gorilla', den.x, den.z, 4400)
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
    const near = radius > 4.15 ? world.trees : treeMap.get(key(boss.x, boss.z))
    if (!near) return
    for (const tree of near) {
      if (!tree.removed && dist(tree, boss) < radius + tree.r) {
        world.remove(tree, false, boss)
        events.timber?.(tree)
      }
    }
  }
  function findLand(a, radius, min = 0) {
    const { x, z } = a
    for (let k = 0; k < 48; k++) {
      const angle = rand() * TAU,
        r = k === 0 && !min ? 0 : roll(min, radius)
      const reach = k < 22 ? r : k < 36 ? r + 15 : r + 29
      a.x = x + Math.cos(angle) * reach
      a.z = z + Math.sin(angle) * reach
      avoidTrees(a, a.kind === 'gorilla' ? 3.2 : 0.6)
      const y = ground(a)
      if (y <= 0.2 || biome(a.x, a.z) === 'lava' || dist(a, spawn) <= 3) continue
      // Never strand a squad on the volcano wall or in the rim of a waterfall.
      if (
        k < 36 &&
        (y > 15 || Math.abs(y - height(a.x + 1, a.z)) > 1 || Math.abs(y - height(a.x, a.z + 1)) > 1)
      )
        continue
      if (a === boss && !footing.supports(a.x, a.z, 3.8)) continue
      return true
    }
    return false
  }
  if (!findLand(boss, 9)) {
    const start =
      footing.nearest(den.x, den.z, 3.8, 150) ||
      footing.nearest(den.x, den.z, 0, 150, 1) ||
      (footing.dry(spawn.x, spawn.z) ? spawn : null)
    if (!start) throw new Error('A dry island is required to spawn the gorilla')
    boss.x = start.x
    boss.z = start.z
    ground(boss)
  }
  // Move along a bank when pursuit is blocked. Even a tree push must
  // remain on the same side of the water. Leaps traverse bigger gaps.
  const stepTo = { x: 0, z: 0 }
  function pursue(dt) {
    const pace = boss.raging ? 22 : 8.8
    for (const yaw of [boss.yaw, boss.yaw + 0.91, boss.yaw - 0.91, boss.yaw + 1.42, boss.yaw - 1.42]) {
      stepTo.x = boss.x + Math.sin(yaw) * pace * dt
      stepTo.z = boss.z + Math.cos(yaw) * pace * dt
      avoidTrees(stepTo, 1.8 * boss.size)
      if (!footing.path(boss, stepTo, 3.8 * boss.size)) continue
      boss.action = 'run'
      boss.speed = 1
      boss.vx = (stepTo.x - boss.x) / dt
      boss.vz = (stepTo.z - boss.z) / dt
      boss.x = stepTo.x
      boss.z = stepTo.z
      ground(boss)
      return
    }
  }
  boss.yaw = face(boss, spawn)
  boss.action = 'roar'
  boss.cooldown = 2.3
  boss.target = null
  boss.rage = 0
  boss.raging = false
  boss.rageLeft = 0
  let chasingBoat = false,
    nextThrow = 0,
    shoreStep = 0,
    nextBite = 0
  let nextLeap = 5.7,
    frenzyLeap = false
  let lastAttack = '',
    quiet = 0.18,
    elapsed = 0,
    nextDrum = 9

  const squads = createSquads({
    world,
    boss,
    humans,
    player,
    waves,
    events,
    rand,
    roll,
    actor,
    findLand,
    avoidTrees,
    treeMap,
    key,
    hit,
    fromHunter,
    floor,
  })
  combatants.push(...humans)
  const encounter = createEncounter(world, player, boss, humans, events, footing)
  let nearbyUntil = 0
  const sharkCount = world.bossSpawn ? 19 : 12
  const reef = world.bossSpawn ? 145 : 92
  for (let i = 0; i < sharkCount; i++) {
    const angle = (TAU * (i + rand() * 0.4)) / sharkCount
    const s = actor('shark', Math.sin(angle) * reef, Math.cos(angle) * reef, 45)
    s.angle = angle
    s.y = -0.3
    s.radius = reef + roll(-4, 5)
    s.flank = i % 2 ? 1 : -1
    s.cooldown = rand()
    sharks.push(s)
  }

  function recoil(h, damage, shot) {
    const velocityX = shot ? shot.vx : h.x - player.x
    const velocityZ = shot ? shot.vz : h.z - player.z
    const direction = Math.atan2(velocityX, velocityZ)
    const power = Math.min(9, 3.6 + damage * 0.095)
    h.vx = Math.sin(direction) * power
    h.vz = Math.cos(direction) * power
    h.vy = Math.min(5, 1.5 + damage * 0.07)
    h.hitFlash = 0.22
    h.attacking = 0
    if (!h.hp) return
    h.action = 'hurt'
    h.phase = 0
    h.state = 'staggered'
    h.speed = 0
    h.stun = 0.24
    h.reactionTime = elapsed
    h.evade = direction + h.flank * 0.37
    h.dodge = 0.88
    h.rethink = 0
    h.shout = h.hp < 30 ? 'Help!' : 'Same team!'
    h.shoutUntil = elapsed + 1.2
  }
  let fall = null
  function hit(a, damage, source, sourceKind = 'melee', shot = null) {
    if (a.hp <= 0 || a === player || !(damage > 0)) return false
    if (a.kind === 'human' && source === PLAYER && sourceKind === 'melee' && !clearStrike(a)) return false
    damage = Math.min(damage, a.hp)
    a.hp -= damage
    if (a === boss && source === PLAYER) boss.engaged = true
    if (a === boss && !boss.raging) boss.rage = clamp(boss.rage + damage / 1850)
    if (a.kind === 'human') {
      squads.hurt(a, damage)
      if (source === PLAYER) recoil(a, damage, shot)
    }
    if (damage >= 2) events.blood?.(a, damage, source)
    if (source === PLAYER)
      events.fx('hit', a.x, a.y + (a === boss ? 3.4 * boss.size : 1), a.z, damage, sourceKind, a.kind)
    if (!a.hp) {
      if (a === boss && a.telegraph?.type === 'jump' && a.phase > 0.18) {
        fall = { x: a.x, z: a.z, y: a.y, end: a.telegraph, duration: Math.min(0.67, a.telegraph.left) }
      }
      a.action = 'dead'
      a.phase = 0
      a.telegraph = null
      a.speed = 0
      if (a === boss) {
        boss.raging = false
        boss.rage = boss.rageLeft = 0
      }
      events.kill(a, source, sourceKind)
    }
    return true
  }
  function strike(a, amount, cause, dx, dz, power, up) {
    if (a.hp <= 0) return
    if (a === player) {
      // Wild swings and shockwaves from fights between NPCs cannot
      // initiate combat for a spectator. Marine predators remain hostile.
      if (!player.boat && !boss.engaged && cause !== 'Shark bite') return
      const before = player.hp
      events.damage(amount, cause, dx * power, dz * power, up)
      if (player.hp < before) events.blood?.(a, amount, cause)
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
      raging: boss.raging,
      reveal: boss.telegraph?.reveal,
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
        if (a === player) {
          fx('tremor', player)
          if (w.reveal || player.boat) continue
        }
        // A well-timed jump clears the outer shockwave, never its impact crater.
        if (d > 4 && (a.y - floor(a.x, a.z) > 0.65 || Math.abs(a.y - w.y) > 9)) continue
        const angle = face(w, a)
        const pulse = w.cause === 'Thunder drums'
        strike(
          a,
          d < 4 && !pulse ? w.damage + 12 : w.damage,
          w.cause,
          Math.sin(angle),
          Math.cos(angle),
          pulse ? 6 : w.raging ? 21 : 16,
          pulse ? 2.5 : w.raging ? 10 : 8
        )
      }
      if (w.r > w.radius) waves.splice(i, 1)
    }
  }
  function shoot(origin, vx, vy, vz, damage, owner, arrow = false, enchanted = false) {
    const p = {
      x: origin.x,
      y: origin.y + 1.52,
      z: origin.z,
      vx,
      vy,
      vz,
      owner,
      damage,
      arrow,
      enchanted,
      age: 0,
    }
    shots.push(p)
    if (owner === PLAYER && !arrow) fx('throw', p)
  }
  function shootArrow(dx, dy, dz, damage, enchanted = false) {
    shoot(player, 62 * dx, 62 * dy, 62 * dz, damage, PLAYER, true, enchanted)
    return true
  }
  function throwSpear(dx, dy, dz, damage) {
    if (shots.some((p) => p.owner === PLAYER && !p.arrow)) return false
    shoot(player, 38 * dx, 38 * dy, 38 * dz, damage, PLAYER)
    return true
  }
  function fromHunter(h) {
    const t = Math.max(0.18, dist(h, boss) / 29)
    const offset = 1.1 + 6 * (1 - h.accuracy)
    const dx = boss.x - h.x + boss.vx * t * 0.65 + roll(-offset, offset)
    const dz = boss.z - h.z + boss.vz * t * 0.65 + roll(-offset, offset)
    shoot(h, dx / t, (boss.y - h.y + 1.4) / t + 4 * t, dz / t, h.spec.damage, h)
  }
  function collides(p, a, r, h) {
    if (!a.hp || p.y < a.y - 0.25 || p.y > a.y + h) return false
    const dx = p.x - a.x,
      dz = p.z - a.z
    return dx * dx + dz * dz < r * r
  }
  // Return the first point of contact along this frame's segment. Testing
  // just the endpoint would let a 62 m/s arrow skip a moving contestant.
  function entry(ray, a, radius, top) {
    const x = ray.x - a.x,
      z = ray.z - a.z
    const { dx, dy, dz } = ray
    if (Math.abs(x) > radius + Math.abs(dx) || Math.abs(z) > radius + Math.abs(dz)) return Infinity
    const len2 = dx * dx + dz * dz
    const c = x * x + z * z - radius * radius
    let first = 0,
      last = 1
    if (len2 > 1e-10) {
      const dot = x * dx + z * dz
      const disc = dot * dot - len2 * c
      if (disc < 0) return Infinity
      const root = Math.sqrt(disc)
      first = Math.max(0, (-dot - root) / len2)
      last = Math.min(1, (-dot + root) / len2)
    } else if (c > 0) return Infinity
    const base = a.y ?? floor(a.x, a.z)
    const low = base - 0.08 - ray.y,
      high = base + top - ray.y
    if (Math.abs(dy) > 1e-10) {
      first = Math.max(first, (dy > 0 ? low : high) / dy)
      last = Math.min(last, (dy > 0 ? high : low) / dy)
    } else if (low > 0 || high < 0) return Infinity
    return first <= last ? first : Infinity
  }

  function surface(ray, end) {
    const { x, y, z, dx, dy, dz } = ray
    let limit = Infinity
    // The terrain is a grid of triangles split along x + z = integer.
    // Check every crossed edge to catch sharp ridges even on grazing shots.
    function crossedEdges(start, delta) {
      if (!delta) return
      const stop = start + delta * end
      for (let edge = Math.ceil(Math.min(start, stop)); edge <= Math.max(start, stop); edge++) {
        const u = (edge - start) / delta
        if (u < limit && y + dy * u <= floor(x + dx * u, z + dz * u)) limit = u
      }
    }
    crossedEdges(x, dx)
    crossedEdges(z, dz)
    crossedEdges(x + z, dx + dz)
    // A player's projectile travels at most 1.04 m per physics step. Melee
    // rays can span several grid cells, so check the trunk map along the ray.
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) * end * 10))
    let previous
    for (let i = 0; i <= steps; i++) {
      const u = (end * i) / steps
      if (u >= limit) break
      const px = x + dx * u,
        pz = z + dz * u
      if (y + dy * u <= floor(px, pz)) return u
      const cell = key(px, pz)
      if (cell === previous) continue
      previous = cell
      const trees = treeMap.get(cell)
      if (trees)
        for (const tree of trees) {
          if (tree.removed) continue
          const at = entry(ray, tree, tree.r, 6)
          if (at <= end) limit = Math.min(limit, at)
        }
    }
    return limit
  }

  function clearStrike(a) {
    const y = player.y + 1.52
    const aim = a.kind === 'human' ? 1 : a.kind === 'shark' ? 0.46 : 3.4 * boss.size
    const ray = { x: player.x, y, z: player.z, dx: a.x - player.x, dy: a.y + aim - y, dz: a.z - player.z }
    return surface(ray, 1) === Infinity
  }

  // Use the projectile cylinders for the reticle too. A little extra width
  // makes moving contestants hittable without sweeping up the whole crowd.
  function meleeTarget(origin, direction, reach) {
    const ray = {
      x: origin.x,
      y: origin.y,
      z: origin.z,
      dx: direction.x * reach,
      dy: direction.y * reach,
      dz: direction.z * reach,
    }
    let first = Infinity,
      target
    for (const a of targets) {
      if (a.hp <= 0) continue
      const radius = a === boss ? 3.8 * boss.size : a.kind === 'human' ? 0.54 : 1.48
      const top = a === boss ? 8.1 * boss.size : a.kind === 'human' ? 1.87 : 1.55
      const at = entry(ray, a, radius, top)
      if (at < first) {
        target = a
        first = at
      }
    }
    if (target && surface(ray, first) > first && clearStrike(target)) return target
  }

  const targets = [boss, ...humans, ...sharks]
  function traceShot(p, dt) {
    const ray = { x: p.x, y: p.y, z: p.z, dx: p.vx * dt, dy: p.vy * dt, dz: p.vz * dt }
    let first = Infinity,
      target
    for (const a of targets) {
      if (!a.hp) continue
      const radius = a === boss ? 3.8 * boss.size : a.kind === 'human' ? 0.44 : 1.48
      const top =
        a === boss ? (boss.action === 'drum' ? 10.5 : 8.1) * boss.size : a.kind === 'human' ? 1.87 : 1.55
      const at = entry(ray, a, radius, top)
      if (at < first) {
        target = a
        first = at
      }
    }
    const wall = surface(ray, Math.min(1, first))
    const travel = Math.min(wall, first, 1)
    p.x += ray.dx * travel
    p.y += ray.dy * travel
    p.z += ray.dz * travel
    if (target && first < wall) hit(target, p.damage, PLAYER, p.arrow ? 'arrow' : 'throw', p)
    return !!target || wall <= 1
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
      p.vy -= (p.arrow ? 3.6 : 8) * dt
      let done = p.age > (p.arrow ? 2.4 : mine ? 0.8 : 1.6)
      if (!done && mine) done = traceShot(p, dt)
      else if (!done) {
        p.x += p.vx * dt
        p.z += p.vz * dt
        p.y += p.vy * dt
        const bodyHeight = (boss.action === 'drum' ? 10.5 : 8.1) * boss.size
        if (p.y < floor(p.x, p.z)) done = true
        else if (collides(p, boss, 3.8 * boss.size, bodyHeight)) {
          hit(boss, p.damage, 'Spear', 'throw')
          done = true
        } else if (!events.demo && collides(p, player, 0.54, 1.95)) {
          events.damage(12, 'Stray spear', p.vx * 0.1, p.vz * 0.1, 1)
          fx('throw', p)
          done = true
        }
      }
      if (!done) continue
      if (mine && !p.arrow) Object.assign(p, { returnAt: p.age, startX: p.x, startY: p.y, startZ: p.z })
      else shots.splice(i, 1)
    }
  }

  // Once engaged, a skirmisher at the same range as the player has the
  // same odds of drawing the next combo.
  function chooseTarget() {
    let best = Infinity,
      choice
    // Break up distant firing lines rather than swiping at one tank forever.
    // Every living actor is eligible, including people fleeing the front.
    const leap = frenzyLeap || elapsed >= nextLeap
    const cluster = leap || boss.raging
    for (const a of combatants) {
      if (a.hp <= 0 || (a === player && !boss.engaged)) continue
      if (!events.demo && !boss.engaged && dist(a, player) < 7 + 3.8 * boss.size) continue
      const d = dist(a, boss)
      if (elapsed < nearbyUntil && d > 30 && !boss.engaged) continue
      let neighbors = 0
      if (cluster)
        for (const other of combatants) {
          if (other !== a && other.hp && (a.x - other.x) ** 2 + (a.z - other.z) ** 2 < 121) neighbors++
        }
      const preferred = leap ? (boss.raging ? 38 : 26) : 0
      const score = ((12 + Math.abs(d - preferred)) * roll(0.42, 1)) / (1 + neighbors * 0.12)
      if (score < best) {
        best = score
        choice = a
      }
    }
    return choice
  }
  function warn(a, type, x, z, radius, duration) {
    const w = { type, x, z, radius, left: duration, duration, raging: a.raging || false, size: a.size || 1 }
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
    const d = dist(boss, target)
    const r = rand(),
      rage = boss.raging
    let type
    if (elapsed < nearbyUntil && !boss.engaged && d > 18) type = 'boulder'
    else if (frenzyLeap) type = 'jump'
    else if (elapsed >= nextDrum) type = 'drum'
    else if (elapsed >= nextLeap) type = 'jump'
    else if (d > 29) type = lastAttack === 'boulder' ? 'jump' : 'boulder'
    else if (rage && d < 7.5 * boss.size && lastAttack !== 'swipe' && r < 0.57) type = 'swipe'
    else if (d > 12) type = r < 0.2 ? 'charge' : r < 0.38 ? 'boulder' : 'jump'
    else if (d > 5.5) type = r < 0.48 ? 'charge' : r < 0.72 ? 'jump' : 'slam'
    else if (r < 0.43 && lastAttack !== 'slam') type = 'slam'
    else if (r < 0.83) type = 'swipe'
    else type = 'jump'
    boss.yaw = face(boss, target)
    const reach = type === 'charge' ? (rage ? 51 : 26) : type === 'jump' ? (rage ? 78 : 54) : 350
    let x = target.x,
      z = target.z
    if (target !== player && (type === 'jump' || type === 'charge')) {
      x += (target.dx || 0) * target.pace * 0.59
      z += (target.dz || 0) * target.pace * 0.59
    }
    if (target === player) {
      const vx = player.vx || 0,
        vz = player.vz || 0
      x += clamp(vx, -10, 10) * 0.42
      z += clamp(vz, -10, 10) * 0.42
    }
    const scale = Math.min(type === 'charge' ? 2.6 : 1, reach / Math.max(0.1, dist(boss, { x, z })))
    x = boss.x + (x - boss.x) * scale
    z = boss.z + (z - boss.z) * scale
    if (type === 'charge' && !footing.path(boss, { x, z }, 3.8 * boss.size)) {
      type = 'jump'
    }
    if (type === 'jump') {
      const landing = footing.nearest(x, z, 3.8 * boss.size, 27, 1.5)
      if (landing && dist(boss, landing) > 2) {
        x = landing.x
        z = landing.z
      } else {
        type = 'boulder'
        x = target.x
        z = target.z
        frenzyLeap = false
        nextLeap = elapsed + 3
      }
    }
    lastAttack = type
    if (type === 'drum') {
      warn(boss, type, boss.x, boss.z, rage ? 39 : 27, 2.4).beats = 0
      boss.action = 'drum'
      nextDrum = elapsed + 22
      fx('roar', boss)
    } else if (type === 'jump') {
      const warning = warn(boss, type, x, z, rage ? 42 : 23, 1.94)
      warning.apex = rage ? 43 : 29
      nextLeap = elapsed + (rage ? 6.4 : 12.1)
      frenzyLeap = false
      boss.action = 'jump'
      fx('jump', boss)
    } else if (type === 'slam') {
      warn(boss, type, boss.x, boss.z, rage ? 37 : 20, 1.06)
      boss.action = 'slam'
      fx('roar', boss)
    } else if (type === 'swipe') {
      warn(boss, type, boss.x, boss.z, 7.9 * boss.size, rage ? 0.47 : 0.61).yaw = boss.yaw
      boss.action = 'attack'
    } else if (type === 'boulder') {
      warn(boss, type, x, z, 4.9 + 1.4 * (boss.size - 1), 1.85)
      boss.action = 'throw'
      fx('roar', boss)
    } else {
      warn(boss, type, x, z, 4.3 * boss.size, rage ? 1.14 : 1.38).seen = new Set()
      boss.action = 'roar'
      fx('charge', boss)
    }
  }
  // Trace the knuckles out from the feet. A cliff can intercept a blow
  // before it reaches the ground at full extension.
  function groundImpact(kind, reach, radius, point = boss) {
    const scale = Math.sqrt(boss.size)
    const steps = Math.ceil((reach * boss.size) / 0.38)
    let { x, z } = point
    for (let i = 1; i <= steps; i++) {
      const distance = (reach * boss.size * i) / steps
      const px = point.x + Math.sin(boss.yaw) * distance
      const pz = point.z + Math.cos(boss.yaw) * distance
      const y = height(px, pz)
      if (y <= 0 || y < point.y - 2.5 * scale) break
      x = px
      z = pz
      if (y > point.y + 1.25 * scale) {
        kind = 'wall'
        break
      }
    }
    const y = height(x, z)
    if (y <= 0) return
    const r = Math.min(11, radius * scale)
    if (!events.demo && kind !== 'drum' && world.crater?.(x, z, r, r * 0.255)) ground(boss)
    events.impact?.(x, y, z, r, kind)
  }
  function advanceAttack(dt) {
    const w = boss.telegraph
    w.left -= dt
    const p = 1 - Math.max(w.left, 0) / w.duration
    boss.phase = p
    if (w.type === 'drum') {
      if (w.beats < 3 && p >= 0.29 + w.beats * 0.22) {
        w.beats++
        groundImpact('drum', 0, 2.6)
        fx('slam', boss)
        wave(boss, w.radius, w.raging ? 16 : 12, 'Thunder drums')
      }
    } else if (w.type === 'jump') {
      const t = clamp((p - 0.18) / 0.82)
      boss.x = w.fromX + (w.x - w.fromX) * t
      boss.z = w.fromZ + (w.z - w.fromZ) * t
      boss.y = Math.max(floor(boss.x, boss.z), w.fromY + (w.y - w.fromY) * t + 4 * w.apex * t * (1 - t))
      if (w.reveal && t > 0.6) boss.yaw = turn(boss.yaw, w.bearing, dt * 8)
      if (w.naval && t > 0.66) boss.yaw = turn(boss.yaw, face(w, player), dt * 11)
      if (p >= 1) {
        boss.x = w.x
        boss.z = w.z
        ground(boss)
        flattenTrees(4.7 * boss.size)
        groundImpact('jump', 0, 7.6)
        fx('slam', boss)
        wave(boss, w.radius, w.raging ? 63 : 46, 'Gorilla leap')
      }
    } else if (w.type === 'charge') {
      if (p < 0.52) {
        boss.phase = p / 0.52
        return
      }
      const t = (p - 0.52) / 0.48
      stepTo.x = w.fromX + (w.x - w.fromX) * t
      stepTo.z = w.fromZ + (w.z - w.fromZ) * t
      const blocked =
        height(stepTo.x, stepTo.z) - boss.y > 0.65 * Math.sqrt(boss.size) + dist(boss, stepTo) * 0.85
      if (blocked || !footing.path(boss, stepTo, 0)) {
        if (blocked) {
          groundImpact('wall', 2.5, 5.8)
          fx('slam', boss)
        }
        boss.telegraph = null
        boss.cooldown = 0.36
        boss.speed = 0
        return
      }
      boss.action = 'run'
      boss.speed = 1
      boss.x = stepTo.x
      boss.z = stepTo.z
      ground(boss)
      flattenTrees(2.3 * boss.size)
      if (p >= 1) groundImpact('charge', 1.6, 4.8)
      for (const a of combatants) {
        if (!a.hp || w.seen.has(a) || dist(a, boss) > w.radius || Math.abs(a.y - boss.y) > 3.5) continue
        w.seen.add(a)
        strike(a, 70, 'Gorilla charge', Math.sin(w.yaw), Math.cos(w.yaw), 16, 6)
        fx('swing', a)
      }
    } else if (w.type === 'boulder' || w.type === 'banana') {
      boss.phase = clamp(p * 1.68)
      if (p >= 0.32 && !w.thrown) {
        w.thrown = true
        fx('throw', boss)
      }
      if (p >= 1) {
        fx('slam', w)
        if (height(w.x, w.z) <= 0) {
          fx('splash', w)
          events.splashdown?.(w)
        } else groundImpact('boulder', 0, 4.3, w)
        if (w.type === 'banana') splash(w, w.radius, 36, 'Giant banana', 2.4, 0)
        else splash(w, w.radius, w.naval ? 35 : 55, 'Flying boulder', w.naval ? 2.4 : 9, w.naval ? 0 : 5)
      }
    } else if (w.type === 'swipe') {
      boss.phase = 0.5 * p
      if (p >= 1) {
        fx('swing', boss)
        groundImpact('swipe', 4.2, 4.7)
        splash(boss, w.radius, w.raging ? 72 : 58, 'Gorilla swipe', 12, 4, 1.84)
      }
    } else {
      boss.phase = 0.64 * p
      if (p >= 1) {
        flattenTrees(4.4 * boss.size)
        groundImpact('slam', 2.65, 6.8)
        fx('slam', boss)
        wave(boss, w.radius, w.raging ? 58 : 45, 'Gorilla slam')
      }
    }
    if (p < 1) return
    if (w.reveal && !chasingBoat) {
      boss.action = 'roar'
      boss.phase = 0
      boss.cooldown = 2.25
      boss.telegraph = null
      boss.target = null
      nearbyUntil = elapsed + 7.4
      fx('roar', boss)
      return
    }
    boss.telegraph = null
    if (chasingBoat) {
      boss.target = player
      boss.cooldown = 0.34
    } else {
      boss.target = null
      boss.cooldown = w.type === 'boulder' ? 0.48 : boss.raging ? roll(0.52, 0.77) : roll(1.1, 1.57)
    }
  }
  // Ships trigger a separate hunt. Fix the aim once when the circle appears.
  // A course change is enough: neither rocks nor shark lunges track the pilot.
  function predicted(seconds) {
    const vx = player.vx || 0,
      vz = player.vz || 0
    const lead = seconds * Math.min(1, 13 / Math.max(0.01, Math.hypot(vx, vz)))
    return { x: player.x + vx * lead, z: player.z + vz * lead }
  }
  function coastHunt(dt) {
    if (!chasingBoat) {
      chasingBoat = true
      boss.engaged = true
      boss.size = 4
      boss.rage = 1
      boss.raging = true
      boss.rageLeft = 12
      boss.target = player
      nextThrow = elapsed + 1
      shoreStep = elapsed
      nextBite = elapsed + 2.93
      // Finish an airborne leap instead of freezing midair over the sea.
      if (boss.telegraph?.type !== 'jump') {
        boss.telegraph = null
        boss.action = 'roar'
        boss.phase = 0
      }
      boss.cooldown = 0
      fx('rage', boss)
    }
    boss.target = player
    if (boss.telegraph) {
      advanceAttack(dt)
      return
    }
    boss.cooldown -= dt
    boss.speed = 0
    boss.yaw = turn(boss.yaw, face(boss, player), dt * 8)
    if (boss.cooldown > 0) {
      boss.phase = clamp(boss.phase + dt * 2)
      return
    }
    const voyage = player.voyage
    const fruit = voyage?.course.variant === 'banana'
    // Wait until even a slow ship will have a full-width lane to dodge in.
    if (elapsed >= nextThrow && (!fruit || voyage.progress >= voyage.course.coast + 3)) {
      let missile
      if (fruit) {
        // Snapshot the current lane, never the future helm input. Using
        // chart coordinates keeps the target in the channel through bends.
        const duration = 1.68
        const speed = clamp(player.speed * 11, 8.2, 15)
        const s = voyage.progress + speed * duration
        const lane = voyage.offset
        const aim = voyage.course.sample(s, lane)
        const gate = voyage.course.gates.find((g) => !g.state)
        const preferred = gate && Math.abs(gate.lane - lane) > 6 ? gate.lane - lane : -lane
        missile = warn(boss, 'banana', aim.x, aim.z, 5.65, duration)
        Object.assign(missile, { s, lane, heading: aim.a, dodge: preferred >= 0 ? 1 : -1 })
        missile.apex = Math.min(39, 7 + dist(boss, aim) * 0.13)
      } else {
        const aim = predicted(1.97)
        missile = warn(boss, 'boulder', aim.x, aim.z, 4.75, 2)
        missile.apex = Math.min(56, 12 + dist(boss, aim) * 0.16)
      }
      missile.naval = true
      boss.yaw = missile.yaw
      boss.action = 'throw'
      nextThrow = elapsed + (fruit ? 4.31 : 4.63)
      nextBite = Math.max(nextBite, elapsed + missile.duration + 0.14)
      shoreStep = elapsed + missile.duration + 0.28
      fx('roar', boss)
      return
    }
    const gap = dist(boss, player)
    if (elapsed >= shoreStep && (gap > 88 || nextThrow - elapsed > 1.81)) {
      // Bound ahead along the bend. A short linear lead leaves the giant
      // behind the stern for almost the entire pursuit.
      const lead = voyage ? voyage.course.sample(Math.min(218, voyage.progress + 92)) : predicted(2.6)
      const shore = footing.nearest(lead.x, lead.z, 3.8 * boss.size, 155, 3)
      shoreStep = nextThrow
      if (shore && dist(shore, boss) > 12) {
        const leap = warn(boss, 'jump', shore.x, shore.z, 13, 1.54)
        leap.naval = true
        leap.apex = Math.min(76, 32 + dist(boss, shore) * 0.246)
        boss.yaw = leap.yaw
        boss.action = 'jump'
        fx('jump', boss)
        return
      }
    }
    boss.action = 'idle'
    if (gap > 6 * boss.size) pursue(dt)
  }

  function bossBrain(dt) {
    boss.vx = boss.vz = 0
    if (!events.demo && player.boat && player.hp > 0) return coastHunt(dt)
    if (chasingBoat) {
      chasingBoat = false
      boss.rageLeft = 1.25
    }
    if (boss.raging) {
      boss.rageLeft = Math.max(0, boss.rageLeft - dt)
      boss.rage = boss.rageLeft / 12
      boss.raging = boss.rageLeft > 0
    } else {
      boss.rage = clamp(boss.rage + dt / 27)
      if (boss.rage >= 1 && !boss.telegraph) {
        boss.raging = true
        boss.rageLeft = 12
        boss.action = 'roar'
        boss.phase = 0
        boss.cooldown = 1.22
        boss.target = null
        frenzyLeap = true
        fx('rage', boss)
      }
    }
    const envelope = clamp(Math.min((12 - boss.rageLeft) / 1.1, boss.rageLeft / 1.25))
    boss.size = 1 + 3 * envelope * envelope * (3 - 2 * envelope)
    encounter.observe(elapsed, dt)
    if (boss.telegraph) {
      advanceAttack(dt)
      return
    }
    const spot = encounter.plan(elapsed)
    if (spot) {
      const reveal = warn(boss, 'jump', spot.x, spot.z, 15, 1.94)
      reveal.apex = Math.min(76, 35 + dist(spot, boss) * 0.23)
      reveal.reveal = true
      reveal.bearing = spot.bearing
      reveal.shoreReveal = spot.shoreReveal
      boss.yaw = face(boss, spot)
      boss.action = 'jump'
      boss.target = null
      frenzyLeap = false
      nextLeap = elapsed + 10
      fx('jump', boss)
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
    if (!boss.target || !boss.target.hp) boss.target = chooseTarget()
    if (!boss.target) {
      boss.speed = 0
      const idleCycle = elapsed % 9
      boss.action = idleCycle < 1.62 ? 'roar' : 'idle'
      boss.phase = idleCycle < 1.62 ? idleCycle / 1.62 : 0
      boss.cooldown = 0.54
      return
    }
    const target = boss.target
    boss.yaw = turn(boss.yaw, face(boss, target), dt * 12)
    boss.speed = 0
    boss.action = 'idle'
    if (dist(boss, target) > 5.3 * boss.size) {
      pursue(dt)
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
      if (l > 0 && dist(s, player) < w.radius && !w.bit && (player.boat || player.y < 1.8)) {
        w.bit = true
        fx('bite', s)
        strike(
          player,
          player.boat ? 28 : 31,
          'Shark bite',
          Math.sin(s.yaw),
          Math.cos(s.yaw),
          player.boat ? 2 : 5,
          player.boat ? 0 : 1
        )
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
      // The pack takes turns in the gaps between the shore volleys. Leave
      // the pilot a recovery window rather than stacking every fin at once.
      const ready = !player.boat || (elapsed >= nextBite && nextThrow - elapsed > 1.5)
      if (d < (player.boat ? 19 : 11) && s.cooldown <= 0 && ready) {
        const aim = predicted(player.boat ? 1.28 : 0.84)
        if (height(aim.x, aim.z) < 0.1 && dist(s, aim) < 24) {
          const bite = warn(s, 'bite', aim.x, aim.z, player.boat ? 2.6 : 2.35, player.boat ? 1.35 : 1.16)
          s.yaw = bite.yaw
          if (player.boat) nextBite = elapsed + 7.6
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
      s.angle += dt * (4.3 / s.radius) * s.flank
      const p = { x: Math.sin(s.angle) * s.radius, z: Math.cos(s.angle) * s.radius }
      s.yaw = face(s, p)
      const f = clamp((6 * dt) / Math.max(0.001, dist(p, s)))
      s.x += (p.x - s.x) * f
      s.z += (p.z - s.z) * f
    }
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
      if (fall) {
        const t = clamp(boss.death / fall.duration)
        boss.x = fall.x + (fall.end.x - fall.x) * t
        boss.z = fall.z + (fall.end.z - fall.z) * t
        boss.y = Math.max(floor(boss.x, boss.z), fall.y + (fall.end.y - fall.y) * t * t)
        if (t >= 1) fall = null
      }
    }
    squads.beginFrame(elapsed)
    for (const h of humans) {
      if (h.hitFlash > 0) h.hitFlash = Math.max(0, h.hitFlash - dt)
      if (h.hp > 0) squads.think(h, dt)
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
    clearStrike,
    meleeTarget,
    throwSpear,
    shootArrow,
    get spearOut() {
      return shots.some((p) => p.owner === PLAYER && !p.arrow)
    },
  }
}
