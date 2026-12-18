import test from 'node:test'
import assert from 'node:assert/strict'
import { createBattle } from '../src/combatSim.js'

function island(seed) {
  const spawn = { x: 77, z: 0, yaw: Math.PI / 2 }
  const height = (x, z) => (Math.hypot(x, z) < 120 ? 1 : -2)
  const items = [],
    trees = []
  const world = {
    spawn,
    bossSpawn: { x: -44, z: 0 },
    items,
    trees,
    height,
    biome: (x, z) => (height(x, z) > 0 ? 'meadow' : 'water'),
    remove(item) {
      item.removed = true
    },
  }
  for (let z = -95; z <= 95; z += 13)
    for (let x = -95; x <= 95; x += 13) {
      if (height(x, z) < 1) continue
      trees.push({ x, y: 1, z, r: 0.43, kind: 'tree' })
      const kind = ['stick', 'rock', 'chest', 'berry', 'mushroom'][items.length % 5]
      items.push({ x: x + 4, y: 1, z: z + 3, kind, rarity: 'common' })
    }
  items.push(
    { x: 70, y: 1, z: 1, kind: 'berry' },
    { x: 67, y: 1, z: 0, kind: 'chest', rarity: 'common' },
    { x: 55, y: 1, z: 19, kind: 'chest', rarity: 'mythic' },
    { x: 43, y: 1, z: 17, kind: 'chest', rarity: 'legendary' }
  )
  const player = { ...spawn, y: 1, hp: 100 }
  const battle = createBattle(world, player, seed, { kill() {}, damage() {}, fx() {} })
  return { world, battle, player }
}

test('opening parties split between escort, cover, supplies and the assault', () => {
  for (const seed of [1, 19, 243]) {
    const { battle, player } = island(seed)
    const nearby = battle.humans.filter((h) => Math.hypot(h.x - player.x, h.z - player.z) < 25)
    assert.ok(nearby.length >= 14)
    assert.ok(
      nearby.filter((h) => h.x < player.x).length >= 14,
      'parties face the east-coast player’s heading'
    )
    battle.update(2)
    assert.ok(new Set(nearby.map((h) => h.strategy)).size >= 10)
    assert.ok(new Set(nearby.map((h) => h.state)).size >= 5)
    assert.ok(nearby.some((h) => h.goal === 'Watch your flank'))
    assert.ok(nearby.some((h) => h.goal === 'Stay out of sight'))
    assert.ok(nearby.some((h) => h.goal === 'Solo the gorilla'))
    assert.ok(nearby.some((h) => h.shout))
  }
})

test('specialists actually loot, deliver, hide and rescue while the others fight', () => {
  const { battle, world, player } = island(71)
  const { humans, boss } = battle
  const seen = new Set()
  for (let i = 0; i < 330; i++) {
    battle.update(0.2)
    for (const h of humans) if (h.hp) seen.add(h.state)
    if (i === 99) {
      const away = humans.filter((h) => h.hp && Math.hypot(h.x - boss.x, h.z - boss.z) > 40)
      assert.ok(away.length >= 20)
    }
  }
  for (const state of [
    'hiding',
    'fleeing',
    'delivering',
    'patrolling',
    'healing',
    'flanking',
    'throwing',
    'striking',
  ])
    assert.ok(seen.has(state), state)
  assert.ok(humans.some((h) => h.strategy === 'treasure hunter' && h.chests > 0))
  assert.ok(humans.some((h) => h.strategy === 'gatherer' && h.delivered > 0))
  assert.ok(humans.some((h) => h.strategy === 'field medic' && h.rescues > 0))
  assert.ok(humans.filter((h) => h.strikes > 0).length > 25)
  assert.ok(boss.hp < boss.maxHp)
  const food = world.items.filter((o) => ['berry', 'mushroom'].includes(o.kind))
  assert.ok(food.filter((o) => o.removed).length <= food.length * 0.2)
  for (const o of world.items) {
    if (Math.hypot(o.x - player.x, o.z - player.z) < 18 || ['mythic', 'legendary'].includes(o.rarity))
      assert.ok(!o.removed)
  }
})

test('cover is abandoned if chopped down and replaced when safe', () => {
  const { battle, world } = island(22)
  const h = battle.humans.find((h) => h.strategy === 'survivalist')
  battle.update(3)
  const first = h.cover
  assert.ok(first)
  world.remove(first)
  battle.update(1)
  assert.ok(h.cover && h.cover !== first)
  assert.equal(h.goal, 'Stay out of sight')
})

test('a bodyguard switches from escort to covering fire when the player attacks', () => {
  const { battle, player } = island(99)
  const guard = battle.humans.find((h) => h.strategy === 'bodyguard')
  battle.update(2)
  assert.equal(guard.goal, 'Watch your flank')
  player.damage = 34
  battle.update(0.6)
  assert.equal(guard.goal, 'Cover your attack')
  battle.update(8)
  assert.equal(guard.goal, 'Watch your flank')
})
