import test from 'node:test'
import assert from 'node:assert/strict'
import { createBattle } from '../src/combatSim.js'

function lane(obstacle) {
  const player = { x: 0, y: 1, z: 0, hp: 100, yaw: 0 }
  const hits = [],
    kills = []
  const tree = { x: 0, y: 1, z: -1.5, r: 0.39 }
  const world = {
    spawn: { x: 0, z: 0 },
    bossSpawn: { x: 0, z: -24 },
    trees: obstacle === 'tree' ? [tree] : [],
    height: (x, z) => {
      if (obstacle === 'inlet' && z > -8) return -1
      return obstacle === 'ridge' && z < -1.34 && z > -1.65 ? 4 : 1
    },
    biome: () => 'meadow',
  }
  const battle = createBattle(world, player, 92, {
    fx(key, x, y, z, n, source, kind) {
      if (key === 'hit') hits.push([n, source, kind])
    },
    kill(a, source, kind) {
      kills.push([a.id, source, kind])
    },
    damage() {},
  })
  for (const h of battle.humans) {
    h.x = 14 + (h.id % 10)
    h.z = Math.floor(h.id / 10)
    h.hesitate = 3
  }
  // Put the more distant target first in the array.
  const far = battle.humans[0],
    near = battle.humans[1]
  Object.assign(near, { x: 0, y: 1, z: -2.6 })
  Object.assign(far, { x: 0, y: 1, z: -6 })
  return { battle, player, near, far, hits, kills, tree }
}

test('melee interrupts, knocks back and flashes a contestant; overkill credits one elimination', () => {
  const { battle, near, hits, kills } = lane()
  near.attacking = 0.42
  assert.equal(battle.hit(near, 27, 'player', 'melee'), true)
  assert.equal(near.hp, 73)
  assert.equal(near.action, 'hurt')
  assert.equal(near.attacking, 0)
  assert.equal(near.hitFlash, 0.22)
  assert.ok(near.shout && near.shoutUntil > 0)
  battle.update(0.1)
  assert.ok(near.hitFlash > 0 && near.hitFlash < 0.22)
  assert.ok(near.z < -2.6 && near.y > 1)
  battle.update(0.15)
  assert.equal(near.hitFlash, 0)
  battle.hit(near, 100, 'player', 'melee')
  assert.equal(battle.hit(near, 2, 'player'), false)
  assert.equal(near.action, 'dead')
  assert.deepEqual(kills, [[near.id, 'player', 'melee']])
  assert.deepEqual(hits, [
    [27, 'melee', 'human'],
    [73, 'melee', 'human'],
  ])
  assert.equal(battle.boss.engaged, false)
})

test('a fast arrow resolves the nearest live hit even between frame endpoints', () => {
  const { battle, near, far, kills, hits } = lane()
  // At 62m/s, a 60Hz frame steps from -2.067 to -3.1, straddling this entire hitbox.
  battle.shootArrow(0, 0, -1, 130, true)
  battle.update(0.35)
  assert.equal(near.hp, 0)
  assert.equal(far.hp, 100)
  assert.equal(battle.boss.hp, battle.boss.maxHp)
  assert.deepEqual(kills, [[near.id, 'player', 'arrow']])
  battle.shootArrow(0, 0, -1, 34)
  battle.update(0.4)
  assert.equal(far.hp, 66)
  assert.deepEqual(hits, [
    [100, 'arrow', 'human'],
    [34, 'arrow', 'human'],
  ])
})

test('the spear hits once on the way out and is harmless on recall', () => {
  const { battle, near, far, hits } = lane()
  battle.throwSpear(0, 0, -1, 50)
  battle.update(0.1)
  assert.ok(battle.spearOut)
  assert.equal(near.hp, 50)
  assert.equal(far.hp, 100)
  battle.update(0.8)
  assert.equal(battle.spearOut, false)
  assert.deepEqual(hits, [[50, 'throw', 'human']])
  assert.equal(battle.boss.engaged, false)
})

for (const obstacle of ['tree', 'ridge'])
  test('melee, arrows and spears stop at a ' + obstacle, () => {
    const { battle, near, hits, tree } = lane(obstacle)
    assert.equal(battle.clearStrike(near), false)
    assert.equal(battle.hit(near, 100, 'player'), false)
    battle.shootArrow(0, 0, -1, 100)
    battle.throwSpear(0, 0, -1, 100)
    battle.update(0.95)
    assert.deepEqual(hits, [])
    assert.equal(near.hp, 100)
    assert.equal(battle.spearOut, false)
    if (obstacle === 'tree') {
      tree.removed = true
      assert.equal(battle.clearStrike(near), true)
      battle.shootArrow(0, 0, -1, 20)
      battle.update(0.15)
      assert.equal(near.hp, 80)
    }
  })

test('same-frame contestants are sorted by first contact, including a shark in front', () => {
  const { battle, player, near, far, hits } = lane('inlet')
  player.y = near.y = far.y = -0.5
  Object.assign(battle.sharks[0], { x: 0, y: -0.29, z: -3.6, cooldown: 0 })
  battle.shootArrow(0, 0, -1, 30)
  battle.update(0.1)
  assert.equal(near.hp, 100)
  assert.equal(far.hp, 100)
  assert.deepEqual(hits, [[30, 'arrow', 'shark']])
})

test('reticle selects the closest visible contestant within reach, skipping obstructions and bodies', () => {
  for (const obstacle of [null, 'tree', 'ridge']) {
    const { battle, near, far } = lane(obstacle)
    const eye = { x: 0, y: 2.6, z: 0 }
    const forward = { x: 0, y: 0, z: -1 }
    assert.equal(battle.meleeTarget(eye, forward, 2), undefined)
    assert.equal(battle.meleeTarget(eye, { x: 1, y: 0, z: 0 }, 4), undefined)
    assert.equal(battle.meleeTarget(eye, forward, 4), obstacle ? undefined : near)
    if (obstacle) continue
    near.hp = 0
    assert.equal(battle.meleeTarget(eye, forward, 4), undefined)
    assert.equal(battle.meleeTarget(eye, forward, 6), far)
  }
})
