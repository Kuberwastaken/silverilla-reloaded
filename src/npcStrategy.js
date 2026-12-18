// A squad's route and orders are shared. Individual members still decide
// whether to obey, break off, rescue a wounded friend or protect their cargo.
const { sin, cos, hypot, min, max, atan2, PI } = Math
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const bearing = (a, b) => atan2(b.x - a.x, b.z - a.z)
const point = (at, angle, r) => ({ x: at.x + sin(angle) * r, z: at.z + cos(angle) * r })
const company = [
  'escort',
  'caravan',
  'vanguard',
  'vanguard',
  'outriders',
  'caravan',
  'vanguard',
  'watch',
  'outriders',
  'watch',
  'vanguard',
]
// Slot assignments correspond to the existing nine loadouts. Keep names and
// equipment independent from strategy so a wounded fighter can change plans.
const duty = {
  escort: [
    'leader',
    'raider',
    'flanker',
    'hunter',
    'field medic',
    'survivalist',
    'gatherer',
    'bodyguard',
    'loner',
  ],
  caravan: [
    'leader',
    'sentinel',
    'duelist',
    'lookout',
    'field medic',
    'treasure hunter',
    'gatherer',
    'scout',
    'guard',
  ],
  vanguard: [
    'leader',
    'raider',
    'flanker',
    'hunter',
    'field medic',
    'raider',
    'raider',
    'skirmisher',
    'loner',
  ],
  outriders: [
    'leader',
    'loner',
    'duelist',
    'hunter',
    'field medic',
    'treasure hunter',
    'gatherer',
    'scout',
    'raider',
  ],
  watch: [
    'leader',
    'sentinel',
    'duelist',
    'lookout',
    'field medic',
    'survivalist',
    'gatherer',
    'hunter',
    'guard',
  ],
}
const combatRoles = new Set(['raider', 'flanker', 'hunter', 'loner', 'skirmisher', 'duelist'])
const supportRoles = new Set(['survivalist', 'gatherer', 'treasure hunter'])
const food = (o) => o.kind === 'berry' || o.kind === 'mushroom'

export function assignStrategy(h, index, slot, demo) {
  const strategy = duty[demo ? 'vanguard' : company[index]][slot]
  const field = company[index] !== 'caravan' && company[index] !== 'watch'
  Object.assign(h, {
    strategy,
    goal: 'Find the squad',
    objective: null,
    independent: strategy === 'loner',
    specialist: supportRoles.has(strategy),
    fighter: combatRoles.has(strategy) || (strategy === 'leader' && field),
    nextPlan: 0,
    lastPlayerHit: 0,
    nextChest: 0,
    rallyAt: 2 + (h.id % 7),
    cover: null,
    coverUntil: 0,
    haul: 0,
    delivered: 0,
    chests: 0,
    rescues: 0,
    strikes: 0,
    hideUntil: 0,
    turnAt: 0,
    reconUntil: 0,
    reconAt: 11 + (h.id % 12),
  })
  if (!demo && strategy === 'loner') {
    h.courage = 0.99
    h.pace *= 1.09
  }
  if (strategy === 'survivalist') h.courage = 0.12
  if (strategy === 'treasure hunter') h.pace *= 1.13
}

export function createStrategy({ world, boss, humans, squads, player, events, call }) {
  const demo = !!events.demo
  const items = world.items || []
  const chests = items.filter((o) => o.kind === 'chest' && ['common', 'rare'].includes(o.rarity))
  // Always reserve most of the island's loot, including its starting kit,
  // for the player. These are per-island extraction limits, not respawns.
  const quota = {
    chest: Math.floor(chests.length * 0.22),
    food: Math.floor(items.filter(food).length * 0.2),
    tree: Math.min(29, Math.floor(world.trees.length * 0.12)),
    stick: Math.floor(items.filter((o) => o.kind === 'stick').length * 0.28),
    rock: Math.floor(items.filter((o) => o.kind === 'rock').length * 0.28),
  }
  const claims = new Map(),
    covers = new Map()
  const key = (o) => (food(o) ? 'food' : o.kind)
  const land = (o) => world.height(o.x, o.z) > 0.23 && world.biome(o.x, o.z) !== 'lava'
  const dangerous = () => (boss.telegraph?.type === 'jump' ? boss.telegraph : boss)
  const threat = () => (boss.raging ? 41 : 25)

  // Start two specialists on real, separately placed resources in the
  // opening clearing. Nothing is reserved against the player: taking the
  // target first invalidates the job on the next simulation step.
  if (!demo) {
    const bench = [
      [world.trees.find((o) => o.forCrew && !o.removed), 'gatherer'],
      [chests.find((o) => o.forCrew && !o.removed), 'treasure hunter'],
    ]
    for (const [target, role] of bench) {
      if (!target) continue
      const workers = humans.filter((h) => h.strategy === role && h.squad <= 2)
      const h = workers.sort((a, b) => distance(a, target) - distance(b, target))[0]
      if (!h) continue
      // Approach from beside the object so the hand, tool and target
      // remain in view from the spawn rather than hiding behind a trunk.
      const side = role === 'gatherer' ? 1 : -1
      for (const offset of [1.11, -1.11, 0.63, -0.63, 0]) {
        const pos = point(target, bearing(target, world.spawn) + side * offset, 2.65)
        if (!land(pos) || Math.abs(world.height(pos.x, pos.z) - target.y) > 1.35) continue
        h.x = pos.x
        h.z = pos.z
        h.y = world.height(pos.x, pos.z)
        h.yaw = bearing(h, target)
        break
      }
      h.weapon = 'rock'
      h.wood = role === 'gatherer' ? 0 : 2
      h.stone = 1
      h.specialty = role === 'gatherer' ? 'axe' : 'spear'
      h.item = target
      h.deadline = 13
      h.hesitate = role === 'gatherer' ? 0.11 : 0.62
      claims.set(target, h)
      quota[key(target)] = Math.max(1, quota[key(target)])
    }
  }

  // Find a patch of cover or high ground at a walkable distance in the
  // intended direction. This also keeps patrol routes out of the ocean.
  function waypoint(from, angle, radius, high = false) {
    let best = -Infinity,
      choice = from
    for (let i = 0; i < 16; i++) {
      const a = angle + Math.ceil(i / 2) * 0.46 * (i % 2 ? 1 : -1)
      const dest = point(from, a, radius * (i < 9 ? 1 : 0.64))
      if (!land(dest)) continue
      const y = world.height(dest.x, dest.z)
      const slope =
        Math.abs(y - world.height(dest.x + 1, dest.z)) + Math.abs(y - world.height(dest.x, dest.z - 1))
      const score =
        -slope * 4 - i * 0.57 + min(distance(dest, dangerous()), 68) * 0.15 + (high ? min(14, y) * 0.68 : 0)
      if (score > best) {
        best = score
        choice = dest
      }
    }
    return { x: choice.x, z: choice.z }
  }
  for (const [i, s] of squads.entries()) {
    s.type = company[i]
    s.rear = ['caravan', 'watch'].includes(s.type)
    s.depot = { wood: 0, stone: 0, food: 0 }
    s.orders = s.rear ? 'hold' : 'advance'
    s.readyAt = 0
    s.relocateAt = 14 + (i % 5) * 3
    s.sideAngle = s.phase
    s.raidAt = 14 + (i % 4) * 6
    s.withdrawUntil = 0
    s.pushUntil = 0
    s.reliefAt = 55 + i * 2.8
    s.size = s.members.length
  }

  function command(s, t) {
    if (!s.leader || demo) return
    const commander = s.leader
    const enemy = dangerous()
    const old = s.orders
    // On contact, nearby guards leave formation to get between the
    // threat and a wounded squadmate. Reassess when they recover or die.
    s.casualty = null
    let alone = 0,
      injured = 0
    for (const h of s.members)
      if (h.hp > 0) {
        if (distance(h, commander) > 27) alone++
        if (h.hp < 50) {
          injured++
          if (h.hp < (s.casualty?.hp ?? Infinity)) s.casualty = h
        }
      }
    // Depleted squads fall back to one another. Send a caravan toward the
    // closest exposed ally instead of abandoning a solitary casualty forever.
    if (t > s.reliefAt && s.size > 1) {
      let casualty,
        urgency = 0
      for (const mate of humans) {
        if (!mate.hp || mate.squad === commander.squad || mate.hp > 63) continue
        const danger = distance(mate, enemy)
        if (danger > 66 || distance(mate, s.camp) < 28) continue
        const score = 100 - mate.hp + Math.min(0, danger - 18)
        if (score > urgency) {
          urgency = score
          casualty = mate
        }
      }
      if (casualty) {
        const route = bearing(enemy, casualty)
        s.camp = waypoint(enemy, route, boss.raging ? 44 : 32)
        s.readyAt = t + 12
        s.relocateAt = t + 23
        s.orders = 'relocate'
        call(commander, 'Get to ' + casualty.name + '!')
      }
      s.reliefAt = t + 21 + (s.phase % 7)
    }
    // Move the base as a group if its patrol is compromised. The leader
    // takes sentries with him and the collectors return to the new position.
    if (distance(enemy, s.camp) < threat() + 5 && t > s.readyAt) {
      s.camp = waypoint(s.camp, bearing(enemy, s.camp), 37, true)
      s.readyAt = t + 7
      s.relocateAt = t + 22
      if (s.rear) s.orders = 'relocate'
    } else if (s.rear && t > s.relocateAt) {
      s.sideAngle += s.side * 1.71
      s.camp = waypoint(s.camp, s.sideAngle, s.type === 'caravan' ? 35 : 21, true)
      s.relocateAt = t + (s.type === 'caravan' ? 20 : 29)
      s.orders = 'relocate'
    }
    if (s.rear) {
      const ready = s.depot.wood + s.depot.stone >= 4 || t > s.raidAt + 9
      if (t > s.raidAt && ready && s.size >= 3 && !boss.raging) {
        s.pushUntil = t + 28
        s.raidAt = s.pushUntil + 14
      }
      if (t < s.pushUntil) s.orders = 'raid'
      else if ((distance(commander, s.camp) < 5 && t > s.readyAt) || s.orders === 'raid') s.orders = 'hold'
      if (distance(enemy, s.camp) < 26 && !boss.raging) s.orders = 'defend'
    } else {
      const scattered = alone > Math.max(3, s.size * 0.59)
      if (t >= s.readyAt && !s.withdrawUntil && s.size > 2 && (injured >= 3 || scattered)) {
        s.withdrawUntil = t + 4.6
        s.rally = waypoint(commander, bearing(enemy, commander), 12)
      }
      if (s.withdrawUntil && t >= s.withdrawUntil) {
        s.withdrawUntil = 0
        s.readyAt = t + 18
      }
      s.orders = s.withdrawUntil ? 'rally' : boss.raging && s.type === 'outriders' ? 'screen' : 'advance'
    }
    if (s.orders !== old) {
      const order = {
        raid: 'Raiders, with me!',
        rally: 'Regroup on me!',
        defend: 'Hold this spot!',
        relocate: 'Move camp!',
        screen: 'Keep your distance!',
        advance: 'Push together!',
        hold: 'Set watch!',
      }
      call(commander, order[s.orders])
    }
  }

  function shelter(h, s, t, forced) {
    const enemy = dangerous()
    if (h.cover && !h.cover.removed && t < h.coverUntil && distance(h.cover, enemy) > threat()) {
      h.den = point(h.cover, bearing(enemy, h.cover), h.cover.r + 0.71)
      return
    }
    const old = h.cover
    if (h.cover) covers.delete(h.cover)
    let best = -Infinity,
      tree
    for (const o of world.trees) {
      if (o === old || o.removed || o.cut || claims.has(o) || covers.has(o)) continue
      const d = distance(h, o)
      if (d > 42 || distance(enemy, o) < threat() + 3) continue
      const score = min(distance(o, enemy), 78) * 0.39 + o.r * 4 - d * 0.74 - distance(o, s.camp) * 0.18
      if (score > best) {
        best = score
        tree = o
      }
    }
    h.cover = tree
    if (tree) covers.set(tree, h)
    const from = tree || h
    h.den = tree
      ? point(tree, bearing(enemy, tree), tree.r + 0.71)
      : waypoint(h, bearing(enemy, from), forced ? 21 : 11)
    h.coverUntil = t + 9 + (h.id % 11)
  }
  function release(h) {
    if (h.item) claims.delete(h.item)
    if (!h.hp && h.cover) covers.delete(h.cover)
    h.item = null
    h.nextPlan = 0
    h.chops = 0
    h.work = null
    h.repath = 0
  }

  function eligible(o, h) {
    if (o.removed || !quota[key(o)] || covers.has(o)) return false
    if (o.kind === 'chest' && !['common', 'rare'].includes(o.rarity)) return false
    if (o.cut && !(o.kind === 'tree' && claims.get(o) === h && h?.chops === o.cut)) return false
    if (o.forCrew && claims.get(o) === h && h) return true
    return distance(o, world.spawn) > 18 && ((h && claims.get(o) === h) || distance(o, player) > 3.5)
  }
  function chooseSupply(h, t, d) {
    if (demo || h.item || t < h.search || d < 17) return
    h.search = t + 0.84 + 0.17 * (h.id % 7)
    const collector = h.strategy === 'gatherer'
    const raider = h.strategy === 'treasure hunter'
    const medical = h.strategy === 'field medic'
    const needsFood = h.hp < 64 && !h.food
    const building = h.weapon === 'rock' && t < h.scoutUntil + 4
    if (!collector && !raider && !needsFood && !building && !(medical && !h.food)) return
    const maxRange = raider ? 83 : collector ? 44 : medical ? 26 : 15
    let best = 0,
      target
    const depot = squads[h.squad - 1].depot
    function consider(o, priority) {
      if (!priority || Math.abs(o.x - h.x) > maxRange || Math.abs(o.z - h.z) > maxRange) return
      if (!eligible(o) || claims.has(o)) return
      const range = distance(h, o)
      if (range > maxRange || distance(o, dangerous()) < threat() * 0.81) return
      const score = priority / (4 + range + Math.abs(h.y - o.y) * 2)
      if (score > best) {
        target = o
        best = score
      }
    }
    if (raider && t > h.nextChest && quota.chest) {
      for (const o of chests) consider(o, o.rarity === 'rare' ? 12 : 9)
    }
    if (!target) {
      for (const o of items) {
        if (food(o)) consider(o, needsFood ? 10 : medical ? 6 : collector && depot.food < 2 ? 1 : 0)
        else if (collector || building) {
          if (o.kind === 'rock') consider(o, h.stone < 2 ? 4 : depot.stone < 6 ? 1 : 0)
          else if (o.kind === 'stick') consider(o, h.wood < 2 ? 3 : depot.wood < 12 ? 1 : 0)
        }
      }
      if ((collector || building) && h.wood < 2 && depot.wood < 10 && quota.tree)
        for (const tree of world.trees) consider(tree, collector ? 4 : 2)
    }
    if (!target) return
    h.item = target
    h.deadline = t + max(6.5, 3 + distance(h, target) / 3)
    h.repath = 0
    claims.set(target, h)
  }
  function collect(h, o, t) {
    if (!eligible(o, h) || claims.get(o) !== h) return false
    quota[key(o)]--
    if (o.kind === 'chest') {
      h.chests++
      h.nextChest = t + 11 + (h.id % 7)
      h.wood += o.rarity === 'common' ? 1 : 2
      h.stone += o.rarity === 'common' ? 1 : 2
      if (o.rarity === 'rare') h.food++
    } else if (o.kind === 'tree') h.wood += 4
    else if (food(o)) h.food++
    else if (o.kind === 'rock') h.stone++
    else if (o.kind === 'stick') h.wood++
    h.haul++
    return true
  }

  // Transfer supplies at the actual camp, never across the map. Low-health
  // arrivals eat first. Other arrivals can spend stored materials on gear.
  function resupply(h, s, upgrade) {
    if (distance(h, s.camp) > 4.5) return
    const cache = s.depot
    if (h.haul && h.specialist) {
      cache.wood += h.wood
      cache.stone += h.stone
      const keep = min(1, h.food)
      cache.food += h.food - keep
      h.food = keep
      h.wood = h.stone = 0
      h.delivered += h.haul
      h.haul = 0
      call(h, 'Supplies here!')
    }
    if (cache.food && !h.food) {
      cache.food--
      h.food++
    }
    if (h.weapon === 'rock' && !h.specialist && !h.item) upgrade(h, cache)
  }

  function task(h, goal, state, target, pace = 1, stop = 2) {
    h.goal = goal
    h.objective = target
    h.job = { state, target, pace, stop }
    return h.job
  }
  function fight(h, goal) {
    h.goal = goal
    h.objective = boss
    h.job = null
    return null
  }
  function patrol(h, s, t, goal, state, radius) {
    const arrived = h.patrol && distance(h, h.patrol) < 2.4
    if (!h.patrol || t >= h.turnAt || distance(h.patrol, s.camp) > radius + 12) {
      h.sweep = (h.sweep ?? h.offset) + h.flank * 1.68
      h.patrol = waypoint(s.camp, h.sweep, radius, h.strategy === 'lookout')
      h.turnAt = t + 5 + radius / h.pace
      h.pauseUntil = 0
    } else if (arrived && !h.pauseUntil) {
      h.pauseUntil = t + 1.9
      h.turnAt = h.pauseUntil
    }
    return task(h, goal, state, h.patrol, 0.78, 2.4)
  }
  function flank(h, d, t) {
    const danger = threat()
    if (!h.rearPoint || distance(h.rearPoint, boss) > 32 || h.circleUntil < t) {
      const angle = boss.yaw + PI + h.flank * 0.75
      h.rearPoint = point(boss, angle, Math.min(0.71 * danger, 15))
      h.circleUntil = t + 4.8
    }
    if (d < 13 || distance(h, h.rearPoint) < 4 || !land(h.rearPoint)) return fight(h, 'Strike from behind')
    return task(h, 'Get behind the gorilla', 'flanking', h.rearPoint, 1.17)
  }

  function plan(h, t, d, upgrade) {
    if (demo) return fight(h, 'Face the gorilla')
    if (h.nextPlan > t && h.job?.target?.removed !== true) return h.job
    h.nextPlan = t + 0.27 + (h.id % 7) * 0.029
    const s = squads[h.squad - 1],
      enemy = dangerous()
    const danger = threat(),
      near = distance(h, enemy),
      r = h.strategy
    resupply(h, s, upgrade)
    if (h.work) return null
    const shaken = h.hp < 29 && h.courage < 0.61 && !h.food
    const scared = r === 'survivalist' || (shaken && t < h.frightUntil)
    if (shaken && !scared && !h.specialist && distance(h, s.camp) > 8 && t < h.frightUntil + 9)
      return task(h, 'Reach the medics', 'withdrawing', s.camp, 1.13)
    const support = scared || h.specialist || (r === 'field medic' && h.food > 0)
    // Lookouts stay out of melee, but can fire from safety while the party
    // evacuates. An empty-handed medic also becomes a ranged fighter.
    if (
      !scared &&
      (r === 'lookout' || r === 'field medic') &&
      h.weapon === 'spear' &&
      !boss.telegraph &&
      d > 10 &&
      d < h.range + 0.5 &&
      h.cooldown <= 0
    )
      return fight(h, 'Cover the retreat')
    if (r === 'bodyguard' && !player.boat && player.hp > 0) {
      const freshHit = player.damage && player.damage > h.lastPlayerHit
      h.lastPlayerHit = player.damage || 0
      if (freshHit && distance(h, player) < 38) {
        h.coverFire = t + 7
        call(h, 'I’ll cover you!')
      }
      if (t < h.coverFire && h.hp > 30) return fight(h, 'Cover your attack')
    }
    if (h.cover && !scared && t >= h.hideUntil) {
      covers.delete(h.cover)
      h.cover = null
    }
    // Scouts warn their party of an incoming jump and guide them away from
    // the landing site. Fighters instead push when it is safe to close in.
    if ((support || r === 'lookout') && (near < danger || d < danger * 0.78)) {
      if (h.item) release(h)
      h.hideUntil = t + 3.7
      if (!h.shelter || distance(h.shelter, enemy) < danger + 6 || h.escapeUntil <= t) {
        const away = bearing(near < d ? enemy : boss, h)
        h.shelter = waypoint(h, away, 22, true)
        h.escapeUntil = t + 3.6
      }
      return task(h, 'Outrun the danger', 'fleeing', h.shelter, 1.31, 1)
    }
    if ((scared || h.hideUntil > t) && !h.item) {
      const shaken = h.hideUntil > t
      if (!shaken && h.hp < 50 && !h.food) chooseSupply(h, t, d)
      if (!h.item) {
        shelter(h, s, t, shaken)
        return task(h, 'Stay out of sight', 'hiding', h.den, 1.08, 0.87)
      }
    }
    if (
      h.escort &&
      !player.boat &&
      player.hp > 0 &&
      t < (r === 'bodyguard' ? 45 : 23) &&
      d > 17 &&
      distance(player, boss) > 20
    ) {
      const medic = r === 'field medic'
      const heading = PI + (player.yaw || 0) + (medic ? -0.84 : 0.57) + 0.31 * sin(t * 1.7)
      const radius = (medic ? 5 : 9) + 1.9 * sin(t * 1.23)
      return task(
        h,
        medic ? 'Keep you alive' : 'Watch your flank',
        'guarding',
        point(player, heading, radius),
        1.18,
        2.32
      )
    }
    if (!h.item && ((r === 'treasure hunter' && h.haul) || (r === 'gatherer' && h.haul >= 2))) {
      return task(h, 'Bring supplies home', 'delivering', s.camp, 1.13, 2.4)
    }
    if (!h.item && !h.independent) chooseSupply(h, t, d)
    if (h.item) {
      const chest = h.item.kind === 'chest'
      h.goal = chest ? 'Raid a supply chest' : 'Gather provisions'
      h.objective = h.item
      h.job = null
      return null
    }
    if (r === 'treasure hunter' && !quota.chest && !h.haul && h.weapon !== 'rock' && h.hp > 45)
      return fight(h, 'Test the new gear')
    if (h.specialist) {
      if (r === 'treasure hunter') return patrol(h, s, t, 'Find untouched chests', 'searching', 28)
      if (h.haul) return task(h, 'Stock the camp', 'delivering', s.camp, 1.04)
      return patrol(h, s, t, 'Scout for supplies', 'foraging', 17)
    }
    if (r === 'field medic') {
      if (!h.food && h.hp > 43 && !s.rear) return fight(h, 'Cover the retreat')
      const escort = s.leader?.hp && s.leader !== h ? s.leader : s.camp
      const ally = h.patient?.hp ? h.patient : escort
      const back = point(ally, bearing(enemy, ally), s.rear ? 4 : 10)
      return task(h, 'Stay near the wounded', 'supporting', land(back) ? back : ally, 0.98, 4.6)
    }
    if (r === 'loner') return fight(h, 'Solo the gorilla')
    if (!s.rear && s.orders === 'rally' && d > 16)
      return task(h, 'Fall back together', 'regrouping', s.rally, 1.13, 3 + h.slot * 0.42)
    // Rear groups keep their sentry, forager and medic in reserve while
    // timed sorties draw the gorilla away from their supply route.
    if (s.orders === 'raid' && h.hp > 36 && (r === 'leader' || r === 'guard' || r === 'duelist'))
      return fight(h, 'Raid with the squad')
    if (r === 'leader' && s.rear) {
      if (s.orders === 'defend' && d < 24) return fight(h, 'Defend the camp')
      if (s.orders === 'relocate' || distance(h, s.camp) > 13)
        return task(h, 'Lead the move', 'leading', s.camp, 1.07)
      return patrol(h, s, t, 'Inspect the perimeter', 'patrolling', 8)
    }
    if (r === 'guard' || r === 'sentinel') {
      if (s.casualty && s.casualty !== h && distance(s.casualty, h) < 24 && h.hp > 52) {
        const between = point(s.casualty, bearing(s.casualty, enemy), 4)
        if (d < 12) return fight(h, 'Protect ' + s.casualty.name)
        if (land(between)) return task(h, 'Shield ' + s.casualty.name, 'guarding', between, 1.18, 1.7)
      }
      const anchor = r === 'guard' && s.leader?.hp && s.leader !== h ? s.leader : s.camp
      if ((distance(anchor, enemy) < 35 || distance(anchor, boss) < 28) && d < 36)
        return fight(h, 'Protect the squad')
      const gate = point(anchor, bearing(anchor, enemy) + h.flank * 0.67, 6.8)
      return task(h, 'Guard the camp', 'guarding', land(gate) ? gate : anchor, 0.96, 2.2)
    }
    if ((r === 'lookout' || r === 'scout') && boss.engaged && d < 49 && h.hp > 50)
      return fight(h, 'Back you up')
    if (r === 'lookout' || r === 'scout') {
      if (r === 'scout' && t > h.reconAt && !boss.raging) {
        h.reconUntil = t + 22
        h.reconAt = h.reconUntil + 16
      }
      if (r === 'scout' && t < h.reconUntil) return fight(h, 'Harass from range')
      if (r === 'lookout' && d < 23 && !boss.raging) return fight(h, 'Protect the perimeter')
      return patrol(h, s, t, 'Find high ground', 'scouting', r === 'lookout' ? 15 : 26)
    }
    if (r === 'bodyguard' && player.hp > 0 && !player.boat) {
      if ((distance(player, boss) < 27 && d < 34) || (boss.engaged && d < 50))
        return fight(h, 'Cover your retreat')
      if (distance(player, h) < 25)
        return task(
          h,
          'Watch your flank',
          'guarding',
          point(player, bearing(player, enemy) + 0.65 * sin(t * 0.87), 6 + sin(t)),
          1.12,
          2.6
        )
    }
    if (s.rear && r === 'duelist' && d > 23) return patrol(h, s, t, 'Guard the supply run', 'patrolling', 13)
    if (r === 'flanker' && d > 18 && d < 48) return flank(h, d, t)
    if (r === 'skirmisher' && h.cooldown > 1.25 && d < 19) {
      const flank = bearing(enemy, h) + h.flank * 0.5
      return task(h, 'Shoot and relocate', 'withdrawing', point(enemy, flank, 25), 1.2)
    }
    if (s.orders === 'screen' && d < 30 && h.courage < 0.7)
      return task(h, 'Avoid the rage', 'retreating', point(enemy, bearing(enemy, h), 39), 1.23)
    if (!s.rear && r === 'leader' && d > 37) {
      // Rally stragglers for a short window without stranding the front line.
      if (t > h.rallyAt) {
        h.rallyAt = t + 12
        h.musterUntil = t + 1.74
      }
      if (t < h.musterUntil) return task(h, 'Rally the squad', 'rallying', h, 0.6, 1)
    }
    return fight(
      h,
      r === 'leader' ? 'Lead the assault' : r === 'hunter' ? 'Hunt from range' : 'Attack with the squad'
    )
  }
  return { command, plan, eligible, collect, release }
}
