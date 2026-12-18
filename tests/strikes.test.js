import test from 'node:test'
import assert from 'node:assert/strict'
import { createBattle } from '../src/combatSim.js'

function impact(type, { demo = false, wall = false, sea = false } = {}) {
  const impacts = [],
    craters = []
  let level = 5
  const world = {
    spawn: { x: 0, z: 50 },
    bossSpawn: { x: 0, z: 0 },
    trees: [],
    height: (x, z) => (wall && z >= 1.5 ? 10 : sea && z >= 9 ? -2 : level),
    biome: () => 'meadow',
    crater(...args) {
      craters.push(args)
      level -= 1
      return true
    },
  }
  const b = createBattle(world, { x: 0, z: 50, y: 5, hp: 100 }, 83, {
    demo,
    fx() {},
    damage() {},
    kill() {},
    impact(...args) {
      impacts.push(args)
    },
  })
  Object.assign(b.boss, {
    x: 0,
    y: 5,
    z: 0,
    yaw: 0,
    telegraph: {
      type,
      left: 0.001,
      duration: 1,
      radius: 10,
      x: 0,
      y: 5,
      z: 10,
      fromX: 0,
      fromY: 5,
      fromZ: 0,
      apex: 28,
      size: 1,
      beats: 0,
      thrown: true,
    },
  })
  b.update(1 / 60)
  return { impacts, craters, boss: b.boss }
}
test('a swipe collides with the near face of a hill and resamples the ground after excavation', () => {
  const { impacts, craters, boss } = impact('swipe', { wall: true })
  assert.equal(impacts.length, 1)
  assert.equal(impacts[0][4], 'wall')
  assert.ok(craters[0][1] >= 1.5 && craters[0][1] < 2)
  assert.equal(boss.y, 4)
})
test('ground blows and landings leave one crater each while ocean, menu and drum beats stay intact', () => {
  for (const type of ['slam', 'swipe', 'jump', 'boulder']) {
    const { craters, impacts } = impact(type)
    assert.equal(craters.length, 1)
    assert.equal(impacts[0][4], type)
    const demo = impact(type, { demo: true })
    assert.equal(demo.craters.length, 0)
    assert.equal(demo.impacts.length, 1)
  }
  assert.equal(impact('drum').craters.length, 0)
  assert.equal(impact('boulder', { sea: true }).impacts.length, 0)
})
