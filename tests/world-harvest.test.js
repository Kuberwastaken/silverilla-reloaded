import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createWorld } from '../src/world.js'

test('workers get visible, separate resources without replacing the starting kit', () => {
  for (const seed of [0, 1, 2, 4, 7, 18, 89]) {
    const w = createWorld(new T.Scene(), seed)
    const { spawn: p } = w
    const distance = (a) => Math.hypot(a.x - p.x, a.z - p.z)
    const crew = [...w.items, ...w.trees].filter((o) => o.forCrew)
    assert.deepEqual(
      crew.map((o) => o.kind),
      ['chest', 'tree']
    )
    assert.equal(crew[0].rarity, 'common')
    const lateral = (o) => (o.x - p.x) * Math.cos(p.yaw) - (o.z - p.z) * Math.sin(p.yaw)
    assert.ok(lateral(crew[0]) * lateral(crew[1]) < 0)
    for (const o of crew) {
      assert.ok(-Math.sin(p.yaw) * (o.x - p.x) - Math.cos(p.yaw) * (o.z - p.z) > 0.79 * distance(o))
      assert.ok(distance(o) > 8 && distance(o) < 16)
      assert.ok(o.y > 0.2)
    }
    assert.ok(w.items.some((o) => !o.forCrew && o.kind === 'chest' && distance(o) < 9))
    assert.ok(w.trees.some((o) => !o.forCrew && distance(o) < 8))
    w.dispose()
  }
})

test('a worker opens the lid and fells the tree away from their grip, then effects expire', () => {
  const s = new T.Scene(),
    w = createWorld(s, 89)
  const tree = w.trees.find((o) => o.forCrew)
  const chest = w.items.find((o) => o.forCrew)
  const mesh = s.getObjectByName(tree.species)
  const matrix = new T.Matrix4()
  let index = -1
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    if (Math.abs(matrix.elements[12] - tree.x) < 0.001) index = i
  }
  assert.ok(index >= 0)
  w.remove(tree, false, { x: tree.x - 1, z: tree.z })
  w.remove(chest, false, w.spawn)
  assert.ok(tree.removed && chest.removed)
  w.update(0.53, 0.53, 1, w.spawn)
  mesh.getMatrixAt(index, matrix)
  assert.ok(matrix.elements[4] > 0.5)
  assert.ok(s.getObjectByName('Lid hinge').rotation.x < -Math.PI / 2)
  assert.ok(s.getObjectByName('Falling leaves').visible)
  assert.ok(s.getObjectByName('Treasure sparkles').visible)
  w.update(1.2, 1.73, 1, w.spawn)
  for (const name of ['Opened chest', 'Treasure sparkles', 'Falling leaves'])
    assert.equal(s.getObjectByName(name), undefined)
  w.dispose()
})
