import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createWorld } from './world.js'

test('seed controls terrain, vegetation, chest rarity and forage across restarts', () => {
  const scene = new T.Scene()
  const fog = new T.Fog(0xffe743, 2, 75)
  scene.fog = fog
  const sample = (seed) => {
    const w = createWorld(scene, seed)
    const result = { trees: w.trees, items: w.items, volcano: w.volcano, slope: w.height(42.25, -4) }
    const where = (o) => w.biome(o.x, o.z)
    assert.equal(where(w.volcano), 'lava')
    assert.equal(where(w.spawn), 'meadow')
    assert.ok(w.height(w.spawn.x, w.spawn.z) > 0)
    assert.ok(w.trees.length >= 190)
    assert.ok(w.items.every((i) => !['water', 'lava'].includes(where(i))))
    assert.ok(w.items.some((i) => i.rarity === 'legendary'))
    const fruit = w.items.filter((i) => i.kind === 'berry'),
      caps = w.items.filter((i) => i.kind === 'mushroom')
    assert.equal(fruit.length, 36)
    assert.equal(caps.length, 24)
    assert.ok(fruit.every((i) => ['meadow', 'jungle'].includes(where(i))))
    assert.ok(caps.every((i) => ['swamp', 'jungle'].includes(where(i))))
    w.dispose()
    assert.equal(scene.children.length, 0)
    assert.equal(scene.fog, fog)
    return result
  }
  const first = sample(86)
  assert.deepEqual(sample(86), first)
  assert.notDeepEqual(sample(78).volcano, first.volcano)
})

test('the rendered triangles match the collision surfaces and lava burns', () => {
  const scene = new T.Scene(),
    w = createWorld(scene, 1111)
  const sectors = scene.children[0].children.filter((o) => o.name === 'Terrain')
  assert.ok(sectors.length > 8)
  for (const terrain of sectors) {
    const {
      attributes: { position },
      index,
      groups,
    } = terrain.geometry
    const corners = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
    const center = new T.Vector3()
    for (const group of groups) {
      for (let i = group.start; i < group.start + group.count; i += 3 * 41) {
        center.setScalar(0)
        for (let j = 0; j < 3; j++) center.add(corners[j].fromBufferAttribute(position, index.getX(i + j)))
        center.divideScalar(3)
        const { x, y, z } = center
        assert.ok(Math.abs(w.height(x, z) - y) < 1e-5)
        if (y > 0.01) assert.equal(w.biome(x, z) === 'lava', group.materialIndex === 1)
      }
    }
  }
  w.dispose()
})

test('spectator occlusion resets, then struck trees bend and fall only once', () => {
  const scene = new T.Scene(),
    w = createWorld(scene, 123)
  const tree = w.trees[0]
  const batch = scene.getObjectByName('palm')
  const count = batch.count
  const pose = () => Array.from(batch.instanceMatrix.array.slice(0, 16))
  const start = pose()
  w.clearSight({ x: tree.x, y: tree.y + 2, z: tree.z }, w.spawn)
  assert.notDeepEqual(pose(), start)
  w.update(0.016, 0.016, 1, w.spawn)
  assert.deepEqual(pose(), start)
  w.chop(tree, 0.6)
  w.update(0.05, 0.066, 1, w.spawn)
  assert.notDeepEqual(pose(), start)
  w.remove(tree)
  w.remove(tree)
  assert.equal(tree.removed, true)
  w.update(0.33, 0.396, 1, w.spawn)
  assert.equal(batch.count, count)
  w.update(0.6, 0.996, 0, w.spawn, 0)
  assert.equal(batch.count, count - 1)
  assert.ok(w.moonDirection.y > 0.5)
  assert.ok(w.sunDirection.y < 0)
  w.dispose()
})

test('the overlook has starter supplies, a safe vista and a concealed distant boss', () => {
  for (const seed of [0, 7, 46819, 0xffffffff]) {
    const scene = new T.Scene()
    const w = createWorld(scene, seed)
    const { spawn: p, bossSpawn: b, height } = w
    const distance = (q) => Math.hypot(q.x - p.x, q.z - p.z)
    assert.ok(distance(b) > 105)
    assert.ok(w.items.some((o) => o.kind === 'rock' && distance(o) < 2.3))
    assert.ok(w.items.some((o) => o.kind === 'stick' && distance(o) < 2.3))
    assert.ok(w.items.some((o) => o.kind === 'chest' && distance(o) < 9))
    assert.ok(w.items.some((o) => o.kind === 'ore' && distance(o) < 11))
    assert.ok(w.trees.some((o) => distance(o) < 8))
    const head = height(b.x, b.z) + 11
    const eye = height(p.x, p.z) + 1.7
    let cover = 0
    for (let i = 0; i <= 100; i++) {
      const u = i * 0.01
      const x = p.x + u * (b.x - p.x),
        z = p.z + u * (b.z - p.z)
      cover = Math.max(cover, height(x, z) - (eye + u * (head - eye)))
    }
    assert.ok(cover > 3)
    assert.ok(height(w.fall.x, w.fall.z) > 35)
    assert.equal(w.biome(w.lake.x, w.lake.z), 'water')
    const mythic = w.items.filter((o) => o.rarity === 'mythic')
    assert.equal(mythic.length, 5)
    assert.ok(mythic.every((o) => o.y >= 7 && distance(o) > 47 && Number.isFinite(o.rotation)))
    const children = scene.children[0].children.length
    w.remove(mythic[0], true)
    w.update(1 / 60, 0, 1, p)
    assert.ok(mythic[0].removed)
    assert.equal(scene.children[0].children.length, children)
    w.dispose()
  }
})
