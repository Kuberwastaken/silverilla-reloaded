import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { createVolcanicImpact } from '../src/volcanicImpact.js'
import { effects } from '../src/effects.js'

function setup() {
  const scene = new Scene()
  const actor = (x) => ({ x, y: 2, z: 0, hp: 100 })
  const player = actor(0.2),
    human = actor(2),
    airborne = actor(0.42)
  airborne.y += 2
  const battle = {
    humans: [human, airborne],
    boss: actor(31),
    hit(a, n) {
      a.hp -= n
    },
  }
  const cracked = [],
    cleared = [],
    chopped = [],
    removed = []
  const world = {
    trees: [],
    items: [],
    impacts: { revision: 0 },
    height: (x, z) => (x < -1 ? -1 : 2 + 0.04 * z),
    remove(o, broken) {
      assert.equal(broken, true)
      removed.push(o)
      o.removed = true
    },
    chop(o) {
      chopped.push(o)
    },
  }
  const cracks = {
    remove(o) {
      cleared.push(o)
    },
    hit(o) {
      cracked.push(o)
    },
  }
  const damage = (n) => {
    player.hp -= n
  }
  const bind = [world, battle, player, cracks, damage, 817]
  const system = createVolcanicImpact(scene, ...bind, () => {})
  return {
    scene,
    world,
    system,
    actor,
    player,
    human,
    airborne,
    battle,
    cracked,
    cleared,
    chopped,
    removed,
    bind,
  }
}

test('bombs fell nearby trees and break ore and chests, with partial damage at blast edges', () => {
  const { world, system, actor, cracked, chopped, cleared, removed } = setup()
  const tree = { ...actor(0.3), kind: 'tree', r: 0.45 },
    trunk = { ...actor(3.45), kind: 'tree', r: 0.45 }
  const chest = { ...actor(0.31), kind: 'chest' },
    ore = { ...actor(0.85), kind: 'ore' }
  const outer = { ...actor(3.5), kind: 'chest' },
    nearby = { ...actor(0.17), kind: 'wreck' }
  world.trees.push(tree, trunk)
  world.items.push(chest, ore, outer, nearby)
  system.impact(0, 0, 1)
  assert.deepEqual(removed, [tree, chest, ore])
  assert.deepEqual(cleared, removed)
  assert.deepEqual(cracked, [outer])
  assert.deepEqual(chopped, [trunk])
  assert.equal(nearby.cut, undefined)
  assert.ok(trunk.cut > 0 && trunk.cut < 6)
  system.dispose()
})

test('overlapping lava advances, heats nearby ground contacts only, follows a crater and cools', () => {
  const { scene, world, system, player, human, airborne } = setup()
  system.impact(0, 0, 1.51)
  system.impact(0, 0, 1.51)
  system.update(0.04)
  assert.equal(player.hp, 89)
  assert.equal(human.hp, 100)
  const mesh = scene.getObjectByName('Cooling lava')
  assert.ok(mesh.visible)
  const index = 84
  assert.equal(mesh.geometry.attributes.position.getY(index), 2)
  for (let i = 0; i < 30; i++) system.update(0.1)
  assert.ok(human.hp < 100)
  assert.equal(airborne.hp, 100)
  world.height = () => 1.29
  world.impacts.revision++
  system.update(0.1)
  assert.ok(Math.abs(mesh.geometry.attributes.position.getY(index) - 1.29) < 0.001)
  system.update(4)
  player.y = 1.29
  player.hp = 100
  system.update(1)
  assert.equal(player.hp, 100)
  system.update(3)
  assert.ok(scene.children.every((m) => !m.visible))
  system.dispose()
  assert.equal(scene.children.length, 0)
})

test('submerged impacts and small stones have no persistent fire, and clearing cancels active projectiles', () => {
  const { scene, system, world, player, bind } = setup()
  const tree = { x: -0.54, y: 2, z: 0, kind: 'tree' }
  world.trees.push(tree)
  assert.equal(system.impact(-1.5, 0, 1.7), true)
  assert.equal(tree.removed, undefined)
  system.impact(0, 0, 0.8)
  system.update(1)
  assert.equal(player.hp, 100)
  assert.ok(scene.children.every((m) => !m.visible))
  system.dispose()
  const fx = effects(scene)
  fx.bindVolcano(...bind)
  const hits = []
  for (const x of [-1.5, 0]) fx.lava({ x: 0, y: 6, z: 0 }, x, 3, 0, 1, (...args) => hits.push(args), 1.58)
  fx.update(1.1)
  assert.deepEqual(hits, [
    [0, 2, 0, 1.58, false],
    [-1.5, 0, 0, 1.58, true],
  ])
  fx.lava({ x: 0, y: 6, z: 0 }, 1, 2, 0, 1, () => assert.fail('cleared bomb hit'))
  fx.clear()
  fx.update(2)
  assert.equal(scene.getObjectByName('Cooling lava'), undefined)
})
