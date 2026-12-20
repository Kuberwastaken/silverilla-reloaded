import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createWorld } from '../src/world.js'

test('the wreck has dry ground but no harvestable timber, with a clear channel and approach', () => {
  for (const seed of [0, 1, 2, 4, 7, 18, 19, 89, 110, 0xffffffff]) {
    const scene = new T.Scene(),
      w = createWorld(scene, seed)
    const { wreck: q, spawn: s, height, biome } = w
    const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
    const timber = [...w.trees, ...w.items.filter((o) => o.kind === 'stick' || o.kind === 'chest')]
    assert.ok(
      timber.every((o) => distance(o, q) >= 30),
      `timber at wreck on seed ${seed}`
    )
    assert.ok(w.trees.some((o) => distance(o, s) < 8))
    assert.ok(w.items.some((o) => o.kind === 'stick' && distance(o, s) < 2.3))
    assert.ok(w.trees.some((o) => o.forCrew))
    assert.ok(w.items.some((o) => o.forCrew && o.kind === 'chest'))
    let dry = 0
    for (let x = -30; x <= 30; x += 2)
      for (let z = -30; z <= 30; z += 2) {
        if (x * x + z * z > 900 || height(q.x + x, q.z + z) < 0) continue
        const type = biome(q.x + x, q.z + z)
        assert.ok(type === 'desert' || type === 'beach', `seed ${seed} had ${type} near wreck`)
        if (type === 'desert') dry++
      }
    assert.ok(dry > 30)
    w.update(0.016, 3, 1, q)
    for (const name of ['scrub', 'chalk']) {
      const mesh = scene.getObjectByName(name)
      assert.ok(mesh.count > 0)
      const m = new T.Matrix4()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        const x = m.elements[12],
          z = m.elements[14]
        assert.ok(w.trail(x, z) > 2.45)
        assert.ok(Math.abs((x - q.x) * Math.cos(q.yaw) - (z - q.z) * Math.sin(q.yaw)) > 4)
      }
    }
    w.dispose()
  }
})
