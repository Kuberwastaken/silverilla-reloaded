import test from 'node:test'
import assert from 'node:assert/strict'
import { createBattle } from '../src/combatSim.js'

function fixture(seed = 43, demo = false) {
  const player = { x: 0, y: 1, z: 47, hp: 100, boat: false, vx: 0, vy: 0, vz: 0 }
  const world = {
    spawn: { x: 0, z: 47 },
    trees: [],
    height: (x, z) => (Math.hypot(x, z) < 80 ? 1 : -2),
    biome: (x, z) => (Math.hypot(x, z) < 80 ? 'meadow' : 'water'),
  }
  const kills = [],
    injuries = [],
    effects = []
  const battle = createBattle(world, player, seed, {
    demo,
    kill: (a, cause) => kills.push([a, cause]),
    damage: (amount, cause) => injuries.push([amount, cause]),
    fx: (name) => effects.push(name),
  })
  return { battle, player, kills, injuries, effects }
}

// Isolate the intended target of a ballistics test. In ordinary play a
// nearer contestant can intercept any shot, even an enchanted arrow.
function clearFiringLane(battle) {
  for (const h of battle.humans) {
    h.x = 27 + h.id % 10
    h.z = Math.floor(h.id / 10)
    h.hesitate = 3
  }
}

test('the seed reproduces a full cast and combat choices', () => {
  const a = fixture(),
    b = fixture(),
    other = fixture(72123)
  assert.equal(a.battle.humans.length, 99)
  assert.equal(new Set(a.battle.humans.map((h) => h.personality)).size, 8)
  assert.equal(new Set(a.battle.humans.map((h) => h.name)).size, 99)
  assert.equal(new Set(a.battle.humans.map((h) => h.squad)).size, 11)
  assert.notEqual(a.battle.humans[10].x, other.battle.humans[10].x)
  for (let i = 0; i < 600; i++) {
    a.battle.update(1 / 30)
    b.battle.update(1 / 60)
    b.battle.update(1 / 60)
  }
  assert.deepEqual(a.effects, b.effects)
  assert.deepEqual(
    a.battle.humans.map((h) => h.hp),
    b.battle.humans.map((h) => h.hp)
  )
  assert.ok(a.kills.length > 0)
  assert.ok(a.battle.boss.hp < a.battle.boss.maxHp)
})

test('spear flies from the eye, damages once and returns to the thrower', () => {
  const { battle } = fixture()
  clearFiringLane(battle)
  assert.equal(battle.throwSpear(0, 0.08, -0.996, 61), true)
  assert.equal(battle.throwSpear(0, 0.08, -0.996, 61), false)
  assert.equal(battle.spearOut, true)
  battle.update(0.78)
  assert.equal(battle.boss.hp, battle.boss.maxHp - 61)
  assert.equal(battle.spearOut, true)
  battle.update(0.46)
  assert.equal(battle.spearOut, false)
  assert.equal(battle.boss.hp, battle.boss.maxHp - 61)
  assert.equal(battle.throwSpear(0, 1, 0, 61), true)
})

test('a lethal hit never emits two kills or lets a downed boss attack', () => {
  const { battle, kills, injuries } = fixture()
  const boss = battle.boss
  assert.ok(battle.hit(boss, boss.hp, 'player'))
  assert.equal(battle.hit(boss, boss.hp + 1, 'player'), false)
  battle.update(8)
  assert.equal(boss.hp, 0)
  assert.equal(boss.action, 'dead')
  assert.deepEqual(kills, [[boss, 'player']])
  assert.equal(injuries.length, 0)
})

test('escape makes the pilot a priority but changing course dodges the boulder', () => {
  for (const evade of [false, true]) {
    const { battle, player, injuries } = fixture()
    Object.assign(player, { boat: true, y: 0, z: 86 })
    battle.update(2.5)
    assert.equal(battle.boss.target, player)
    assert.equal(battle.boss.telegraph.type, 'boulder')
    if (evade) player.x = 9
    battle.update(2)
    assert.equal(
      injuries.some(([_, cause]) => cause === 'Flying boulder'),
      !evade
    )
    assert.equal(player.hp, 100, 'Health belongs to the player controller')
  }
})

test('spectator camera can fly through the melee without taking aggro', () => {
  const { battle, player, injuries } = fixture(11, true)
  for (let i = 0; i < 300; i++) {
    player.x = battle.boss.x
    player.z = battle.boss.z
    battle.update(0.1)
    assert.notEqual(battle.boss.target, player)
  }
  assert.equal(injuries.length, 0)
})

test('a headless round drives all 3D rigs, flattens trees and cleans up', async () => {
  const { Scene } = await import('three')
  const { createWorld } = await import('../src/world.js')
  const { createCombat } = await import('../src/combat.js')
  const scene = new Scene()
  const world = createWorld(scene, 89)
  const player = { x: 0, z: 47, y: world.height(0, 47), hp: 100 }
  const round = createCombat(scene, world, player, 89, { damage() {}, kill() {}, fx() {} })
  for (let i = 0; i < 120; i++) round.update(0.25)
  assert.ok(world.trees.some((t) => t.removed))
  for (const a of [round.boss, ...round.sharks, ...round.humans]) {
    assert.ok(a.mesh.position.toArray().every(Number.isFinite))
  }
  round.dispose()
  world.dispose()
  assert.equal(scene.children.length, 0)
})

test('only player strikes count as hit markers and overkill is capped', () => {
  const markers = []
  const battle = createBattle(
    { spawn: { x: 0, z: 47 }, height: () => 1, biome: () => 'meadow', trees: [] },
    { x: 0, y: 1, z: 47, hp: 100 },
    51,
    {
      damage() {},
      kill() {},
      fx(type, x, y, z, n, weapon) {
        if (type === 'hit') markers.push([n, weapon])
      },
    }
  )
  clearFiringLane(battle)
  battle.hit(battle.boss, 3, 'Contestant')
  battle.hit(battle.boss, 20, 'player')
  battle.throwSpear(0, 0.08, -0.996, 50)
  battle.update(0.78)
  battle.hit(battle.sharks[0], 300, 'player')
  assert.deepEqual(markers, [
    [20, 'melee'],
    [50, 'throw'],
    [45, 'melee'],
  ])
})

test('the chest drum emits three advancing waves with a jump window', () => {
  const { battle, player, injuries } = fixture()
  for (let i = 0; i < 1000 && battle.boss.action !== 'drum'; i++) battle.update(1 / 60)
  assert.equal(battle.boss.action, 'drum')
  Object.assign(player, { x: battle.boss.x + 9, z: battle.boss.z })
  const fronts = new Set()
  for (let frame = 0; frame < 143; frame++) {
    // Clear the first two outer waves, then land before the third one.
    player.y = frame < 110 ? 2.2 : 1
    battle.update(1 / 60)
    for (const w of battle.waves) if (w.cause === 'Thunder drums') fronts.add(w)
  }
  assert.equal(fronts.size, 3)
  assert.deepEqual(
    injuries.filter(([_, cause]) => cause === 'Thunder drums'),
    [[12, 'Thunder drums']]
  )
})

test('bow shots resolve independently from spear recalls, stop at terrain and count exact damage', () => {
  for (const ridge of [false, true]) {
    const launches = []
    const world = {
      spawn: { x: 0, z: 80 },
      bossSpawn: { x: 0, z: -40 },
      trees: [],
      biome: () => 'meadow',
      height: (x, z) => (ridge && z > 51 && z < 57 ? 12 : 1),
    }
    const battle = createBattle(world, { x: 0, y: 1, z: 80, hp: 100 }, 123, {
      damage() {},
      kill() {},
      fx(type, x, y, z, n, source) {
        if (type === 'hit') launches.push([n, source])
      },
    })
    clearFiringLane(battle)
    battle.shootArrow(0, 0.07, -0.9975, 61, true)
    assert.equal(battle.spearOut, false)
    assert.ok(battle.throwSpear(1, 0, 0, 25))
    battle.update(2.48)
    assert.equal(battle.shots.filter((o) => o.owner === 'player').length, 0)
    assert.deepEqual(launches, ridge ? [] : [[61, 'arrow']])
  }
})

test('the boss starts across the island, builds rage, vaults overhead and cools down', () => {
  const world = {
    spawn: { x: 0, z: 80 },
    bossSpawn: { x: 0, z: -48 },
    trees: [],
    height: () => 1,
    biome: () => 'meadow',
  }
  const battle = createBattle(world, { x: 0, y: 1, z: 80, hp: 100 }, 8, { damage() {}, kill() {}, fx() {} })
  const b = battle.boss
  assert.equal(b.z, -48)
  assert.equal(b.raging, false)
  battle.hit(b, 1950, 'player')
  let peak = 0,
    widest = 0
  for (let i = 0; i < 120; i++) {
    battle.update(0.1)
    peak = Math.max(b.y, peak)
    for (const w of battle.waves) widest = Math.max(widest, w.radius)
    if (i < 80) assert.equal(b.raging, true)
  }
  assert.ok(peak >= 43)
  assert.ok(widest >= 32)
  battle.update(0.2)
  assert.equal(b.raging, false)
})

test('player escort calls out and heals a wounded ally through the aid callback', () => {
  const world = {
    spawn: { x: 0, z: 80 },
    bossSpawn: { x: 0, z: -48 },
    trees: [],
    height: () => 1,
    biome: () => 'meadow',
  }
  const player = { x: 0, y: 1, z: 80, hp: 34 }
  const aid = []
  const battle = createBattle(world, player, 176, {
    damage() {},
    kill() {},
    fx() {},
    aid(amount, medic) {
      aid.push([amount, medic.personality])
      player.hp += amount
    },
  })
  for (let i = 0; i < 40; i++) battle.update(0.2)
  assert.deepEqual(aid, [[25, 'medic']])
  assert.ok(battle.humans.some((h) => h.shoutUntil > 0 && h.shout.length))
  assert.ok(battle.humans.some((h) => h.escort && Math.hypot(h.x - player.x, h.z - player.z) < 14))
})

test('a full sailing chase keeps the giant enraged ashore and alternates sharks with aimed volleys', () => {
  const { battle, player, injuries } = fixture()
  const boss = battle.boss
  for (const h of battle.humans) h.hp = 0
  Object.assign(player, { boat: true, y: 1.4 })
  const throws = new Set(),
    landings = new Set()
  let first = 0,
    last = 0
  for (let i = 0; i < 24 * 60; i++) {
    const a = ((i / 60) * 10.7) / 86
    Object.assign(player, {
      x: Math.sin(a) * 86,
      z: Math.cos(a) * 86,
      vx: Math.cos(a) * 10.7,
      vz: -Math.sin(a) * 10.7,
    })
    battle.update(1 / 60)
    assert.equal(boss.size, 4)
    assert.equal(boss.raging, true)
    assert.equal(boss.target, player)
    const w = boss.telegraph
    if (w?.type === 'jump') {
      assert.ok(Math.hypot(w.x, w.z) < 80)
      landings.add(w)
    } else if (w?.type === 'boulder') {
      assert.ok(w.naval)
      if (!throws.has(w)) {
        if (throws.size) assert.ok(i - last > 60 * 4, 'allow time for the pilot to straighten out')
        else first = i
        last = i
        throws.add(w)
      }
    }
    if (boss.y <= 1) assert.ok(Math.hypot(boss.x, boss.z) < 80)
  }
  assert.ok(first < 3 * 60 && throws.size >= 5)
  assert.ok(landings.size >= 3)
  const rocks = injuries.filter(([_, cause]) => cause === 'Flying boulder')
  assert.ok(rocks.length >= 4)
  assert.ok(rocks.every(([amount]) => amount === 35))
  assert.ok(injuries.some(([damage, cause]) => damage === 28 && cause === 'Shark bite'))
})

test('a finishing arrow keeps ranged credit while the player switches weapons', () => {
  const kills = []
  const battle = createBattle(
    { spawn: { x: 0, z: 47 }, height: () => 1, biome: () => 'meadow', trees: [] },
    { x: 0, y: 1, z: 47, hp: 100, weapon: 'rock' },
    230,
    {
      damage() {},
      kill(a, source, kind) {
        kills.push([a.kind, source, kind])
      },
      fx() {},
    }
  )
  clearFiringLane(battle)
  battle.shootArrow(0, 0, -1, 5000, true)
  battle.update(0.6)
  assert.deepEqual(kills, [['gorilla', 'player', 'arrow']])
})

test('a boulder aims ahead of the bow, then locks so the pilot can evade', () => {
  for (const turn of [false, true]) {
    const { battle, player, injuries } = fixture()
    Object.assign(player, { boat: true, x: 0, z: 86, y: 1.4, vx: 11, vz: 0 })
    battle.update(1.1)
    const w = battle.boss.telegraph
    assert.equal(w.type, 'boulder')
    assert.ok(w.x > 20 && w.x < 23)
    const target = [w.x, w.z]
    for (let i = 0; i < 120; i++) {
      const yaw = turn && i >= 21 ? 0.42 : 0
      player.x += (11 * Math.cos(yaw)) / 60
      player.z += (11 * Math.sin(yaw)) / 60
      battle.update(1 / 60)
      assert.deepEqual([w.x, w.z], target)
    }
    assert.equal(
      injuries.some(([_, cause]) => cause === 'Flying boulder'),
      !turn
    )
  }
})

test('a bystander gets a nearby sighting inside the first minute without being attacked', () => {
  const player = { x: 0, y: 1, z: 80, hp: 100, yaw: Math.PI / 2, speed: 0 }
  const world = {
    spawn: { x: 0, z: 80 },
    bossSpawn: { x: 0, z: -47 },
    trees: [],
    height: (x, z) => (x < -11 && x > -16 && Math.abs(z - 80) < 2 ? 31 : 1),
    biome: () => 'meadow',
  }
  const sightings = [],
    injuries = []
  const b = createBattle(world, player, 89, {
    kill() {},
    damage(n, cause) {
      injuries.push(cause)
    },
    fx(type, x, y, z) {
      if (type === 'sighting') sightings.push({ x, y, z })
    },
  })
  // Isolate the encounter from stray projectiles and confirm that no
  // remaining NPC targets doesn't force the boss to hunt the player.
  for (const h of b.humans) b.hit(h, 100, 'Lava')
  for (let i = 0; i < 600; i++) {
    b.update(0.1)
    assert.notEqual(b.boss.target, player)
    assert.equal(b.boss.engaged, false)
  }
  assert.ok(b.boss.sighted)
  assert.ok(b.boss.sightTime > 0 && b.boss.sightTime < 60)
  assert.equal(sightings.length, 1)
  const seen = sightings[0]
  assert.ok(seen.x < -18 && seen.x > -50)
  assert.ok(Math.abs(seen.z - 80) > 4, 'Landing must be visible around the obstruction')
  assert.deepEqual(injuries, [])
  player.speed = 1
  for (let i = 0; i < 45; i++) {
    const yaw = Math.atan2(b.boss.x - player.x, b.boss.z - player.z)
    player.x += Math.sin(yaw)
    player.z += Math.cos(yaw)
    b.update(0.1)
    if (b.boss.engaged) break
  }
  assert.equal(b.boss.engaged, true)
})

test('rage scales the giant and its projectile hitbox together before returning to normal', () => {
  const { battle } = fixture()
  const boss = battle.boss
  assert.equal(boss.size, 1)
  assert.equal(boss.engaged, false)
  battle.hit(boss, 1950, 'player')
  assert.equal(boss.engaged, true)
  battle.update(0.48)
  assert.ok(boss.size > 1 && boss.size < 4)
  battle.update(0.75)
  assert.equal(boss.size, 4)
  // Shot 11 m off center would sail past his ordinary 3.8 m hitbox.
  const health = boss.hp
  clearFiringLane(battle)
  battle.shootArrow(0.399, 0, -0.917, 90)
  battle.update(0.55)
  assert.ok(boss.hp <= health - 90)
  battle.update(11)
  assert.equal(boss.size, 1)
  assert.equal(boss.raging, false)
})

test('a nearby spectator takes no spillover from a drum attack and can opt in by attacking', () => {
  const { battle, player, injuries } = fixture()
  const boss = battle.boss
  player.speed = 0
  for (let i = 0; i < 1000 && boss.action !== 'drum'; i++) battle.update(1 / 60)
  assert.equal(boss.action, 'drum')
  Object.assign(player, { x: boss.x + 8, z: boss.z })
  battle.update(2.4)
  assert.equal(boss.engaged, false)
  assert.notEqual(boss.target, player)
  assert.equal(
    injuries.some(([, cause]) => cause === 'Thunder drums'),
    false
  )
  battle.hit(boss, 10, 'player')
  assert.equal(boss.engaged, true)
})

test('a bay with dry endpoints blocks charges; the boss can vault it and finish a fatal leap on land', async () => {
  const { createFooting } = await import('../src/combatEncounter.js')
  const water = (x, z) => Math.abs(x) < 3 || Math.hypot(x, z) > 78
  const world = {
    spawn: { x: 18, z: 0 },
    bossSpawn: { x: -18, z: 0 },
    trees: [],
    height: (x, z) => (water(x, z) ? -2 : 1),
    biome: (x, z) => (water(x, z) ? 'water' : 'meadow'),
  }
  const footing = createFooting(world)
  assert.equal(footing.path(world.spawn, world.bossSpawn, 3.8), false)
  assert.equal(footing.path(world.spawn, { x: 10, z: 20 }, 3.8), true)
  const player = { ...world.spawn, y: 1, hp: 100, yaw: Math.PI / 2, speed: 0 }
  const battle = createBattle(world, player, 37, { kill() {}, damage() {}, fx() {} })
  const b = battle.boss
  for (const h of battle.humans) h.hp = 0
  b.engaged = true
  let killed = false
  for (let i = 0; i < 720; i++) {
    battle.update(1 / 60)
    if (!water(b.x, b.z)) continue
    assert.ok(b.y > 1, 'water may only be crossed in the air')
    if (!killed) {
      assert.equal(b.telegraph.type, 'jump')
      assert.equal(water(b.telegraph.x, b.telegraph.z), false)
      battle.hit(b, b.hp, 'player')
      killed = true
    }
  }
  assert.ok(killed && b.x >= 3)
  assert.equal(b.y, 1)
})

test('waterlogged dens and would-be landings inside inland lakes resolve to firm ground', () => {
  for (const seed of [8, 103]) {
    const wet = (x, z) => Math.hypot(x + 29, z) < 21 || Math.hypot(x - 25, z) < 11 || Math.hypot(x, z) > 83
    const world = {
      spawn: { x: 10, z: 42 },
      bossSpawn: { x: -29, z: 0 },
      trees: [],
      height: (x, z) => (wet(x, z) ? -0.7 : 1),
      biome: (x, z) => (wet(x, z) ? 'water' : 'meadow'),
    }
    const player = { x: 25, z: 0, y: 0, hp: 100 }
    const battle = createBattle(world, player, seed, { kill() {}, damage() {}, fx() {} })
    const b = battle.boss
    assert.ok(!wet(b.x, b.z), 'resolve the wet den before the first tick')
    battle.hit(b, 1, 'player')
    for (let i = 0; i < 2700; i++) {
      battle.update(1 / 60)
      if (b.telegraph?.type === 'jump') assert.ok(!wet(b.telegraph.x, b.telegraph.z))
      if (wet(b.x, b.z)) {
        assert.equal(b.action, 'jump')
        assert.ok(b.telegraph && b.phase > 0.18 && b.y > 0.18)
      }
    }
  }
})

test('outward-facing beach spawns see a dry landing before the first minute', async () => {
  const { Group } = await import('three')
  const { buildLand } = await import('../src/worldLand.js')
  for (const seed of [7, 89, 14600, 439175]) {
    const group = new Group()
    const world = { ...buildLand(group, seed), trees: [], items: [] }
    const { x, z } = world.spawn
    const player = { x, z, y: world.height(x, z), hp: 100, speed: 0, yaw: Math.atan2(-x, -z) }
    const battle = createBattle(world, player, seed, { kill() {}, damage() {}, fx() {} })
    const b = battle.boss
    for (let i = 0; i < 3600; i++) {
      battle.update(1 / 60)
      if (b.telegraph?.shoreReveal) {
        // Same turn as the game's gentle shoreline camera assist.
        const dir = Math.atan2(x - b.telegraph.x, z - b.telegraph.z)
        player.yaw +=
          Math.atan2(Math.sin(dir - player.yaw), Math.cos(dir - player.yaw)) * (1 - Math.exp(-3.5 / 60))
      }
      if (b.telegraph?.type === 'jump') assert.ok(world.height(b.telegraph.x, b.telegraph.z) > 0.18)
      if (world.height(b.x, b.z) <= 0) assert.ok(b.telegraph?.type === 'jump' && b.y > 0.18)
    }
    assert.ok(b.sightTime > 0 && b.sightTime < 60, 'missed encounter on seed ' + seed)
    group.traverse((o) => {
      o.geometry?.dispose()
      if (o.material) for (const m of [o.material].flat()) m.dispose()
    })
  }
})
