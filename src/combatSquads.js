import { createNavigation } from './combatNavigation.js'
const recipes = { axe: [2, 1], spear: [3, 2], sword: [4, 5] }

const TAU = 2 * Math.PI
const clamp = (v) => Math.max(0, Math.min(1, v))
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, t)
const names =
  'Ace Alex Aman Amir Arlo Axel Ben Benji Bilal Bo Bram Bruno Buck Caleb Cam Carl Charlie Chase Chris Cody Cole Cruz Cyrus Dale Dan Dante Dax Dean Dev Diego Dino Duke Eli Ellis Enzo Ezra Finn Flynn Gabe Glen Gus Hal Hank Hugo Ian Ibrahim Idris Iggy Ivan Jack Jay Jesse Jin Joey Jon Jude Kai Kaito Karan Ken Kim Kit Leo Liam Loki Luca Luis Mac Manny Marco Max Micah Milo Mo Nate Neo Nico Noah Omar Oscar Otis Oz Pax Pedro Raj Rami Ravi Rex Rio Roan Sam Saul Sid Sol Sven Taj Theo Toby Troy Vik Wes Will Yan Zack Zane'.split(
    ' '
  )

// Styles determine preferred tools, spacing, reaction times and risk appetite.
// An individual also rolls nerves, foot speed, accuracy and a preferred side.
const styles = {
  captain: { weapon: 'sword', courage: 0.83, range: 5.1, reflex: 0.61, speed: 6.4, damage: 8 },
  bruiser: { weapon: 'axe', courage: 0.96, range: 4.6, reflex: 0.28, speed: 6.1, damage: 10 },
  duelist: { weapon: 'sword', courage: 0.65, range: 5.2, reflex: 0.81, speed: 7.4, damage: 8 },
  hunter: { weapon: 'spear', courage: 0.56, range: 19, reflex: 0.64, speed: 6.1, damage: 10 },
  scout: { weapon: 'spear', courage: 0.39, range: 25, reflex: 0.75, speed: 7.5, damage: 8 },
  medic: { weapon: 'spear', courage: 0.35, range: 21, reflex: 0.62, speed: 6.6, damage: 6 },
  woodcutter: { weapon: 'axe', courage: 0.64, range: 5.2, reflex: 0.52, speed: 6, damage: 8 },
  rookie: { weapon: 'rock', courage: 0.23, range: 4.4, reflex: 0.36, speed: 6.4, damage: 2 },
}
const roster = [
  'captain',
  'bruiser',
  'duelist',
  'hunter',
  'medic',
  'rookie',
  'woodcutter',
  'scout',
  'bruiser',
]

export function createSquads({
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
}) {
  const nav = createNavigation(world)
  const squads = [],
    claims = new Map(),
    deck = names.slice()
  let previousVoice = ''
  let now = 0,
    chestsOpened = 0,
    aidReady = 0,
    nextVoice = 0
  const demo = !!events.demo,
    origin = world.spawn
  const supplies = world.items || []
  const isFood = (o) => o.kind === 'berry' || o.kind === 'mushroom'
  const terrainRadius = world.bossSpawn ? 112 : 70
  // Two groups start beside the player. Others arrive in waves from different
  // regions, with a vanguard already fighting at the gorilla's end of the map.
  function campsite(i) {
    const angle = i * 2.4
    let x, z, r
    if (i < 2 && !demo) {
      x = origin.x + (i ? 10 : -10)
      z = origin.z - 9
      r = 5
    } else if (i < 4 || demo) {
      const a = i * 2.4 + 0.27
      const range = demo ? 9 + i * 2.25 : 22
      x = boss.x + Math.sin(a) * range
      z = boss.z + Math.cos(a) * range
      r = 7
    } else {
      x = Math.sin(angle) * terrainRadius * 0.76
      z = Math.cos(angle) * terrainRadius * 0.76
      r = 27
    }
    const c = { x, z }
    findLand(c, r)
    return c
  }

  for (let i = 0; i < 11; i++) {
    const camp = campsite(i)
    const squad = {
      members: [],
      side: i % 2 ? 1 : -1,
      leader: null,
      phase: rand() * TAU,
      style: ['pincer', 'rush', 'screen', 'ambush'][i % 4],
      next: 0,
    }
    squads.push(squad)
    for (let j = 0; j < 9; j++) {
      const role = roster[j],
        spec = styles[role]
      const h = actor('human', camp.x, camp.z, 100)
      findLand(h, 9, 1.1)
      const skilled = role === 'captain' || role === 'duelist' || role === 'hunter'
      const armed = demo || skilled || role === 'medic' || rand() < 0.44
      const weapon = armed ? spec.weapon : 'rock'
      Object.assign(h, {
        name: deck.splice(Math.floor(rand() * deck.length), 1)[0],
        id: humans.length + 1,
        personality: role,
        squad: i + 1,
        slot: j,
        spec,
        weapon,
        shout: '',
        shoutUntil: 0,
        nextCall: 0,
        state: demo ? 'charging' : 'scouting',
        escort: !demo && i === 0 && (role === 'medic' || role === 'scout'),
        food: role === 'medic' ? 3 : rand() < 0.38 ? 1 : 0,
        wood: 0,
        stone: armed ? 0 : 1,
        range: spec.range * roll(0.94, 1.12),
        courage: clamp(spec.courage + roll(-0.14, 0.14)),
        reflex: clamp(spec.reflex + roll(-0.13, 0.12)),
        accuracy: roll(0.56, 0.98),
        pace: spec.speed * roll(0.9, 1.11),
        flank: j % 2 === 0 ? squad.side : -squad.side,
        cooldown: roll(0.18, 1.7),
        attacking: 0,
        panic: 0,
        dodge: 0,
        jump: 0,
        jumpLock: 0,
        hesitate: demo ? 0 : roll(0, 0.42),
        offset: rand() * TAU,
        rethink: 0,
        dx: 0,
        dz: 0,
        route: [],
        repath: 0,
        destX: 0,
        destZ: 0,
        search: roll(0.03, 0.51),
        scoutUntil: demo ? 0 : roll(6, 18),
        work: null,
        item: null,
        fear: 0,
        wounds: 0,
        rollAt: 0,
        markX: h.x,
        markZ: h.z,
        jammed: 0,
        order: roll(0.1, 0.69),
      })
      h.yaw = face(h, boss)
      squad.members.push(h)
      humans.push(h)
    }
    squad.leader = squad.members[0]
  }

  function call(h, message, important = false) {
    if (
      demo ||
      h.shoutUntil > now ||
      h.lastCall === message ||
      previousVoice === message ||
      dist(player, h) > 31
    )
      return
    if ((now < nextVoice && !important) || now < (h.nextCall || 0)) return
    previousVoice = message
    h.shout = message
    h.lastCall = message
    h.shoutUntil = now + 1.75
    h.nextCall = now + (important ? 3.5 : 7)
    nextVoice = now + 1.52
  }
  function comment(h) {
    if (demo || now < nextVoice || now < h.nextCall || now < 0.3) return
    if (h.state === 'guarding')
      call(h, h.personality === 'medic' ? 'I can patch you up!' : 'I’ve got your back!')
    else if (h.state === 'scouting') call(h, 'Stay close!')
    else if (h.state === 'fleeing') call(h, h.hp < 41 ? 'HELP ME!' : 'RUN FOR IT!')
    else if (h.state === 'dodging') call(h, 'GET CLEAR!')
    else if (h.state === 'chopping') call(h, 'I need wood!')
    else if (h.state === 'assisting') call(h, 'I’ve got you!')
    else if (h.state === 'flanking') call(h, h.flank > 0 ? 'Going right!' : 'Going left!')
    else if (h.state === 'aiming' || h.state === 'throwing') call(h, 'Duck! Spear out!')
    else if (h.state === 'eating') call(h, 'Cover me!')
    else if (h.state === 'regrouping') call(h, 'Wait for me!')
    else if (h.state === 'charging' && h.courage > 0.75) call(h, 'FOR THE MEME!')
    else if (h.state === 'gathering') call(h, 'Found supplies!')
    else if (h.state === 'hunting' && h.personality === 'scout') call(h, 'Follow the ridge!')
    else if (h.personality === 'captain' && h.state === 'hunting') call(h, 'Squad ' + h.squad + ', on me!')
    else if (h.state === 'foraging' && h.personality === 'medic') call(h, 'I’ll get food!')
    else if (h.state === 'hunting' && h.personality === 'rookie') call(h, 'This is a bad idea!')
    else if (h.state === 'hunting' && h.personality === 'bruiser') call(h, 'To the fight!')
  }
  // A leader who has lost the rest of his party joins the nearest surviving
  // formation. Medics and panic reactions immediately use the new roster.
  function regroup(s, h) {
    let nearest = 31,
      party
    for (const other of squads) {
      if (other === s || !other.leader?.hp) continue
      const d = dist(other.leader, h)
      if (d < nearest) {
        nearest = d
        party = other
      }
    }
    if (!party) return
    s.members.splice(s.members.indexOf(h), 1)
    s.leader = null
    h.squad = party.leader.squad
    h.slot = party.members.length
    party.members.push(h)
    h.fear *= 0.52
    call(h, 'Joining squad ' + h.squad + '!')
  }
  function beginFrame(t) {
    now = t
    nav.beginFrame()
    for (const s of squads) {
      if (s.next > t) continue
      s.next = t + 0.61
      let leader,
        alive = 0,
        morale = -1
      for (const h of s.members) {
        if (!h.hp) continue
        alive++
        const score =
          h.hp / 100 + h.courage + (h.personality === 'captain' ? 0.65 : 0) - (h.panic > 0 ? 0.8 : 0)
        if (score > morale) {
          morale = score
          leader = h
        }
      }
      s.leader = leader
      if (alive === 1 && leader && t > 12) regroup(s, leader)
      if (s.leader) {
        s.angle = face(boss, leader)
        s.phase += s.side * 0.043
      }
    }
  }

  function release(h) {
    if (h.item) claims.delete(h.item)
    h.item = null
    h.chops = 0
    h.work = null
    h.repath = 0
  }
  function hurt(h, amount) {
    if (h.work) release(h)
    h.wounds++
    h.fear = clamp(h.fear + amount * 0.008)
    h.jump = 0
    if (h.hp && h.hp < 43) call(h, 'MEDIC!')
    if (!h.hp) {
      release(h)
      for (const mate of squads[h.squad - 1].members) {
        if (mate.hp && dist(mate, h) < 24) {
          mate.fear = clamp(mate.fear + 0.39)
          call(mate, h.name + ' is down!')
        }
      }
    }
  }
  function upgrade(h) {
    const wanted = h.spec.weapon === 'rock' ? 'axe' : h.spec.weapon
    const [wood, stone] = recipes[wanted]
    if (h.wood >= wood && h.stone >= stone && h.weapon !== wanted) {
      h.wood -= wood
      h.stone -= stone
      h.weapon = wanted
      h.courage = Math.min(1, h.courage + 0.1)
      h.state = 'crafting'
      call(h, wanted === 'axe' ? 'Made an axe!' : 'Made a ' + wanted + '!')
      events.heal?.(h, 0)
    }
  }
  function chooseSupply(h, d) {
    if (demo || h.search > now || h.item || d < 18) return
    h.search = now + roll(1.2, 2.7)
    const hungry = h.hp < 66 && !h.food
    const gearing = h.weapon === 'rock' && now < h.scoutUntil + 7
    const med = h.personality === 'medic'
    if (!hungry && now > h.scoutUntil && !gearing && !(med && h.food === 0)) return
    let best = 0,
      item
    function consider(o, priority) {
      if (o.removed || claims.has(o) || priority <= 0) return
      if (Math.abs(o.x - h.x) > 20 || Math.abs(o.z - h.z) > 20) return
      const range = dist(h, o)
      if (range > 19 || dist(o, origin) < 17 || dist(player, o) < 7) return
      const score = priority / (range + 4)
      if (score > best) {
        best = score
        item = o
      }
    }
    for (const o of supplies) {
      if (isFood(o)) consider(o, hungry ? 9 : med ? 4 : h.food ? 0 : 1)
      if (gearing) {
        if (o.kind === 'stick' && h.wood < 3) consider(o, 2)
        else if (o.kind === 'rock' && h.stone < 2) consider(o, 2)
        else if (o.kind === 'chest' && ['common', 'rare'].includes(o.rarity) && chestsOpened < 4 && now > 12)
          consider(o, 5)
      }
    }
    if (gearing && h.wood < 2) for (const tree of world.trees) consider(tree, 2)
    if (item) {
      h.item = item
      h.deadline = now + 7
      claims.set(item, h)
      h.repath = 0
    }
  }
  function finishGather(h) {
    const item = h.item
    if (!item || item.removed) return release(h)
    if (item.kind === 'tree') {
      if (item.cut || dist(player, item) < 3.25) return release(h)
      h.chops = (h.chops || 0) + 1
      world.chop?.(item, h.chops / 4)
      if (h.chops < 4) return
      h.chops = 0
      h.wood += 4
      events.timber?.(item)
    } else if (isFood(item)) h.food++
    else if (item.kind === 'stick') h.wood++
    else if (item.kind === 'rock') h.stone++
    else if (item.kind === 'chest') {
      if (chestsOpened >= 4 || dist(player, item) < 7) return release(h)
      chestsOpened++
      h.wood += 3
      h.stone += 2
      h.food++
    }
    world.remove?.(item)
    release(h)
    upgrade(h)
  }

  function healTarget(h) {
    if (h.food <= 0) return null
    if (h.hp < 58) return h
    if (h.personality !== 'medic') return null
    if (!demo && events.aid && player.hp > 0 && player.hp < 46 && now > aidReady && dist(h, player) < 10)
      return player
    let ally
    for (const mate of squads[h.squad - 1].members)
      if (mate.hp > 0 && mate.hp < 52 && dist(h, mate) < 13 && (!ally || mate.hp < ally.hp)) ally = mate
    return ally
  }
  function work(h, dt) {
    const task = h.work
    task.time += dt
    h.phase = clamp(task.time / task.duration)
    h.speed = 0
    h.action = task.action
    h.state = task.state
    if (task.target !== h) h.yaw = turn(h.yaw, face(h, task.target), dt * 16)
    if (h.phase < 1) return
    h.work = null
    if (task.action !== 'eat') {
      finishGather(h)
      return
    }
    const ally = task.target
    if (ally.hp <= 0 || ally.hp > 78 || dist(h, ally) > 4.8) return
    if (ally === player) {
      if (now < aidReady) return
      aidReady = now + 12
      events.aid?.(25, h)
    } else {
      ally.hp = Math.min(100, ally.hp + 30)
      ally.fear *= 0.38
      events.heal?.(ally, 30)
    }
    h.food--
  }

  function react(h, w) {
    if (!w || h.danger === w) return
    h.danger = w
    const risk = dist(h, w)
    const charge = w.type === 'charge'
    if (charge) {
      const along = (h.x - w.fromX) * Math.sin(w.yaw) + (h.z - w.fromZ) * Math.cos(w.yaw)
      const side = (h.x - w.fromX) * Math.cos(w.yaw) - (h.z - w.fromZ) * Math.sin(w.yaw)
      if (Math.abs(side) > w.radius + 1.7 || along < -1 || along > dist({ x: w.fromX, z: w.fromZ }, w) + 2)
        return
      h.evade = w.yaw + (Math.sign(side || 1) * Math.PI) / 2
    } else if (risk > w.radius + 2) return
    else h.evade = face(w, h)
    const shock = w.type === 'slam' || w.type === 'jump' || w.type === 'drum'
    if (rand() < h.reflex) {
      if (shock) h.leapThreat = w
      if (risk < 5 || !shock || risk > w.radius - 6) {
        h.reactionTime = now + roll(0.09, 0.37) * (1.2 - h.reflex * 0.4)
        h.dodge = w.left + roll(0.08, 0.3)
        h.rethink = 0
      }
    }
    h.fear = clamp(h.fear + (boss.raging ? 0.29 : 0.12))
  }
  function canLeap(h) {
    if (!h.leapThreat || h.jumpLock > 0) return false
    for (const wave of waves) {
      if (wave.seen.has(h)) continue
      const d = dist(h, wave)
      if (d > 4 && d <= wave.radius && d - wave.r < 5.7 && d - wave.r > 1) {
        h.leapThreat = null
        return true
      }
    }
    return false
  }

  // Look ahead for trunks, cliffs and lava. Only change sides after the
  // current approach has failed, so fighters commit to a flank.
  function steer(h, angle, pace) {
    let best = -Infinity
    for (let i = 0; i < 8; i++) {
      const yaw = angle + Math.ceil(i / 2) * 0.73 * (i % 2 ? -1 : 1) * h.flank
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw)
      const x = h.x + dx * 1.77,
        z = h.z + dz * 1.77
      const y = world.height(x, z)
      let score = -i * 0.28 - Math.max(0, Math.abs(floor(h.x, h.z) - y) - 1.25) * 2.4
      if (y < 0) score -= y < -0.6 ? 3 : 1
      if (world.biome(x, z) === 'lava') score -= 9
      const near = treeMap.get(key(x, z))
      if (near)
        for (const tree of near)
          if (!tree.removed && (tree.x - x) ** 2 + (tree.z - z) ** 2 < (tree.r + 0.61) ** 2) score -= 3.5
      if (score > best) {
        h.dx = dx * pace
        h.dz = dz * pace
        best = score
      }
      if (score === 0) break
    }
    h.rethink = roll(0.092, 0.173)
  }
  function move(h, angle, pace, state, dt, look) {
    if (h.rethink <= 0 || h.state !== state) steer(h, angle, pace)
    h.state = state
    h.action = state === 'fleeing' ? 'panic' : 'run'
    h.yaw = turn(h.yaw, look ?? Math.atan2(h.dx, h.dz), dt * 12)
    h.speed = clamp(Math.hypot(h.dx, h.dz))
    const speed = dt * h.pace * (h.y < 0 ? 0.49 : 1)
    h.x += h.dx * speed
    h.z += h.dz * speed
    avoidTrees(h, 0.36)
    const d = dist(h, boss)
    const bodyRadius = 3.95 * boss.size
    if (d < bodyRadius && boss.y - h.y < 2.5) {
      const a = face(boss, h)
      h.x = boss.x + bodyRadius * Math.sin(a)
      h.z = boss.z + bodyRadius * Math.cos(a)
    }
    h.y = floor(h.x, h.z)
    if (h.jump > 0) {
      h.action = 'jump'
      h.phase = 1 - h.jump / 0.6
      h.y += 1.54 * Math.sin(Math.PI * h.phase)
      h.state = 'jumping'
    }
    if (h.jump <= 0 && world.biome(h.x, h.z) === 'lava') hit(h, 45 * dt, 'Lava')
    if (now > h.rollAt) {
      if (Math.abs(h.x - h.markX) + Math.abs(h.z - h.markZ) < 0.72 && pace > 0.65) {
        h.flank *= -1
        h.jammed = now + 0.46
        h.repath = 0
      }
      h.rollAt = now + 0.71
      h.markX = h.x
      h.markZ = h.z
    }
  }
  function goTo(h, target, pace, state, dt) {
    let angle = nav.heading(h, target.x, target.z, dist(h, target), now)
    if (now < h.jammed) angle += h.flank * 1.46
    move(h, angle, pace, state, dt)
  }
  function idle(h, state = 'waiting') {
    h.state = state
    h.action = 'idle'
    h.speed = 0
  }
  function fight(h, dt, d) {
    const ranged = h.weapon === 'spear'
    const s = squads[h.squad - 1]
    const growth = 3.95 * (boss.size - 1)
    const reach = (ranged ? h.range : Math.min(5.8, h.range)) + growth
    const behind = face(boss, h)
    const exposed = Math.cos(boss.yaw - behind) > 0.25
    const airborne = boss.action === 'jump' && boss.phase > 0.18 && boss.phase < 0.94
    if (h.attacking > 0) {
      h.yaw = turn(h.yaw, face(h, boss), dt * 15)
      h.action = ranged ? 'throw' : 'attack'
      h.state = ranged ? 'throwing' : 'striking'
      h.speed = 0
      h.phase = 1 - h.attacking / 0.68
      if (h.attacking > 0.34 && h.attacking - dt <= 0.34) {
        if (ranged) fromHunter(h)
        else if (d < 6.35 + growth && Math.abs(h.y - boss.y) < 3)
          hit(boss, h.weapon === 'rock' ? 4 : h.spec.damage, 'Contestant')
      }
      h.attacking = Math.max(0, h.attacking - dt)
      return
    }
    const safe = !airborne && (!exposed || !boss.telegraph || h.courage > 0.62)
    if (safe && h.cooldown <= 0 && d < reach + 0.63) {
      h.attacking = 0.68
      h.cooldown = ranged ? roll(3.3, 5.4) : roll(1.36, 2.57)
      return fight(h, dt, d)
    }
    const landing = airborne ? boss.telegraph : boss
    const to = face(h, landing)
    if (d > Math.max(31, reach + 12)) {
      const leader = s.leader
      if (leader && leader !== h && dist(h, leader) > 11 && dist(leader, landing) < d - 4 && h.courage < 0.82)
        return goTo(h, leader, 1.14, 'regrouping', dt)
      // Opposite wings approach the group's chosen rally point. Change the
      // offset as the target crosses terrain to avoid filing down one path.
      const wing = s.angle + (s.style === 'pincer' ? 0.93 : 0.46) * h.flank + h.slot * 0.047
      const standoff = ranged ? reach : 10
      return goTo(
        h,
        { x: landing.x + Math.sin(wing) * standoff, z: landing.z + Math.cos(wing) * standoff },
        s.style === 'rush' ? 1.17 : 1,
        'hunting',
        dt
      )
    }
    if (ranged) {
      if (d < reach * 0.69) return move(h, to + Math.PI - h.flank * 0.41, 1.06, 'retreating', dt, to)
      if (d > reach + 1) return goTo(h, landing, 1, 'pursuing', dt)
      if (h.cooldown < 0.53 && !airborne) {
        h.yaw = turn(h.yaw, to, dt * 12)
        return idle(h, 'aiming')
      }
      return move(h, to + Math.PI * 0.51 * h.flank, 0.58, 'circling', dt, to)
    }
    if (airborne && dist(h, landing) < 11) return move(h, to + Math.PI, 1.23, 'dodging', dt)
    const careful = h.personality === 'duelist' || s.style === 'ambush'
    if (h.cooldown > 0.6 && d < 7 + growth && (careful || h.courage < 0.7))
      return move(h, to + 2.32 * h.flank, 0.81, 'retreating', dt, to)
    if (exposed && d < 15 + growth && (careful || s.style === 'pincer') && d > reach + 0.4)
      return move(h, to + 1.06 * h.flank, 1.06, 'flanking', dt)
    if (d > reach + 0.32) return goTo(h, landing, 1.1, 'charging', dt)
    move(h, to + Math.PI * 0.51 * h.flank, 0.58, 'circling', dt, to)
  }
  function think(h, dt) {
    h.cooldown -= dt
    h.dodge -= dt
    h.hesitate -= dt
    h.rethink -= dt
    h.jump = Math.max(0, h.jump - dt)
    h.jumpLock -= dt
    h.panic -= dt
    h.fear = Math.max(0, h.fear - dt * 0.055)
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
      h.state = 'staggered'
      h.action = 'hurt'
      h.phase = clamp(1 - h.stun * 1.8)
      h.speed = 0
      return
    }
    if (!boss.hp || h.hesitate > 0) return idle(h)
    const d = dist(h, boss)
    react(h, boss.telegraph)
    if (h.jump <= 0 && canLeap(h)) {
      h.jump = 0.6
      h.jumpLock = 1.63
    }
    if ((h.dodge > 0 && now >= h.reactionTime) || h.jump > 0) {
      h.attacking = 0
      if (h.work) release(h)
      return move(h, h.evade ?? face(boss, h), h.jump > 0 ? 0.55 : 1.32, 'dodging', dt)
    }
    if (h.fear > h.courage + 0.19 && d < 21 && h.panic <= 0) {
      h.panic = roll(1.1, 2.9)
      h.fear *= 0.35
      h.attacking = 0
      release(h)
    }
    if (h.panic > 0 && d < 33) return move(h, face(boss, h) + 0.38 * h.flank, 1.26, 'fleeing', dt)
    if (h.work) return work(h, dt)
    if (!h.attacking) {
      if (h.item && (h.item.removed || h.deadline < now || d < 13)) release(h)
      if (h.order < now) {
        h.ally = healTarget(h)
        h.order = now + roll(0.51, 0.77)
      }
      if (h.ally && h.food && h.ally.hp > 0 && h.ally.hp < 66) {
        if (d < 10) return move(h, face(boss, h), 1.25, 'withdrawing', dt)
        if (dist(h, h.ally) > 2.27) return goTo(h, h.ally, 1.12, 'assisting', dt)
        h.work = {
          action: 'eat',
          target: h.ally,
          state: h.ally === h ? 'eating' : 'healing',
          time: 0,
          duration: 0.95,
        }
        return work(h, dt)
      }
      if (h.escort && !player.boat && player.hp > 0 && now < 18 && d > 31 && dist(player, boss) > 40) {
        const medic = h.personality === 'medic'
        const yaw = Math.PI + (player.yaw || 0) + (medic ? -0.84 : 0.57) + 0.31 * Math.sin(now * 1.7)
        const radius = (medic ? 5 : 10) + 1.9 * Math.sin(now * 1.23)
        const dest = { x: player.x + Math.sin(yaw) * radius, z: player.z + Math.cos(yaw) * radius }
        if (dist(h, dest) > 2.3) return goTo(h, dest, medic ? 1.1 : 1.18, 'scouting', dt)
        h.yaw = turn(h.yaw, medic ? face(h, player) : face(h, boss), dt * 5)
        return idle(h, 'guarding')
      }
      chooseSupply(h, d)
      if (h.item) {
        const tree = h.item.kind === 'tree'
        if (dist(h, h.item) > (tree ? 2.15 : 1.45)) return goTo(h, h.item, 1.01, 'foraging', dt)
        h.work = {
          action: tree ? 'attack' : 'gather',
          target: h.item,
          state: tree ? 'chopping' : 'gathering',
          time: 0,
          duration: tree ? 0.61 : 0.67,
        }
        return work(h, dt)
      }
    }
    fight(h, dt, d)
  }
  function update(h, dt) {
    think(h, dt)
    comment(h)
  }
  return { beginFrame, think: update, hurt }
}
