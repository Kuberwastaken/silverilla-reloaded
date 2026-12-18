import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4 } from 'three'
import { createDebris } from '../src/combatDebris.js'

function setup(height, seed = 5) {
  const root = new Group()
  const debris = createDebris(root, { height, biome: () => 'jungle' }, seed)
  const rocks = root.getObjectByName('Thrown stone')
  const frames = (n) => {
    for (let i = 0; i < n; i++) debris.tick(1 / 60)
  }
  function pose(i = 0) {
    const matrix = new Matrix4()
    rocks.getMatrixAt(i, matrix)
    return matrix.elements
  }
  return { root, debris, rocks, frames, pose }
}

test('rocks spin, fall, follow a newly gouged crater and expire', () => {
  let ground = 4
  const { root, debris, rocks, frames, pose } = setup(() => ground)
  debris.burst(0, ground, 0, 6, 'slam')
  frames(9)
  assert.ok(rocks.count > 0)
  const first = pose()
  assert.ok(first[13] > ground)
  frames(7)
  assert.notDeepEqual(pose().slice(0, 3), first.slice(0, 3), 'visible rotation')
  frames(212)
  assert.ok(rocks.count > 0)
  const settled = pose()[13]
  assert.ok(settled >= ground && settled < ground + 1)
  frames(2)
  assert.equal(pose()[13], settled)
  ground -= 2
  frames(32)
  assert.ok(Math.abs(pose()[13] - settled + 2) < 0.001)
  frames(240)
  assert.ok(root.children.every((m) => !m.visible && !m.count))
})

test('overlapping debris stays bounded and repeatable on sloped terrain', () => {
  const height = (x, z) => Math.max(0.21, 3 + 0.22 * x - 0.071 * z)
  const runs = [setup(height), setup(height)]
  const kinds = ['wall', 'jump', 'charge', 'slam', 'swipe', 'drum', 'boulder']
  for (const { root, rocks, pose, debris, frames } of runs) {
    for (let i = 0; i < 80; i++) {
      debris.burst(0, 3, 0, 10, kinds[i % kinds.length])
      frames(1)
    }
    assert.equal(root.children.length, 4)
    for (const m of root.children) {
      assert.ok(m.count <= m.instanceMatrix.count)
      assert.ok(m.instanceMatrix.array.every(Number.isFinite))
    }
    for (let j = 0; j < rocks.count; j++) {
      const p = pose(j)
      assert.ok(p[13] >= height(p[12], p[14]) - 0.0001)
    }
  }
  assert.deepEqual(runs[0].rocks.instanceMatrix.array, runs[1].rocks.instanceMatrix.array)
})
