import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { runner, fallDamage } from '../src/traversal.js'
import {
  makePlayer,
  hotbar,
  moveStack,
  syncPack,
  offhand,
  craft,
  selectWeapon,
  relics,
} from '../src/rules.js'

function fixture(height = () => 0) {
  const p = makePlayer(),
    camera = new PerspectiveCamera()
  const injuries = []
  const r = runner(
    p,
    { height, trees: [], biome: () => 'meadow' },
    { x: 40, z: 40, hp: 100 },
    camera,
    { motion: true, fov: 74 },
    { fx() {} },
    (amount, cause) => injuries.push([amount, cause])
  )
  const tick = (frames, z = 1, dt = 1 / 60, jump = false) => {
    for (let i = 0; i < frames; i++) r.move(dt, i * dt, { x: 0, z, dx: 0, dy: 0, jump }, 0, 0)
  }
  return { p, camera, r, tick, injuries }
}
test('sprint travel is stable at 30 and 60 fps and dash respects its cooldown', () => {
  const a = fixture(),
    b = fixture()
  a.tick(60)
  b.tick(30, 1, 1 / 30)
  assert.ok(Math.abs(a.p.z - b.p.z) < 0.35)
  b.r.dash()
  b.tick(9)
  assert.ok(b.p.z < a.p.z - 2)
  const left = b.p.dashCool
  b.r.dash()
  b.tick(1)
  assert.ok(b.p.dashCool < left)
})
test('steep ramps require an intentional uphill scramble', () => {
  const { p, r, tick } = fixture((x, z) => Math.min(10, Math.max(0, -z - 3) * 2.15))
  tick(60)
  assert.ok(p.z >= -3.15)
  r.jump()
  tick(10)
  assert.ok(p.y > 0.75)
  r.move(1 / 60, 1.2, { x: 0, z: 1, dx: 0, dy: -0.45 }, 0, 0)
  tick(25)
  assert.ok(p.y < 3)
  tick(215, 1, 1 / 60, true)
  assert.ok(p.z < -7 && p.grounded && p.y === 10)
})
test('mythic gear cannot be crafted, and re-equipping a stored tool always puts it back on the belt', () => {
  const p = makePlayer()
  p.wood = p.stone = 100
  assert.equal(craft(p, 'ironSword'), false)
  p.iron = 3
  for (const k of ['axe', 'pickaxe', 'ironSword', 'woodSword', 'stoneSword', 'bow']) assert.ok(craft(p, k))
  assert.equal(p.iron, 0)
  moveStack(p, p.slots.indexOf('axe'), 30)
  assert.equal(hotbar(p).includes('axe'), false)
  assert.equal(selectWeapon(p, 'axe'), true)
  assert.ok(hotbar(p).includes('axe'))
  for (const k of relics) {
    assert.equal(craft(p, k), false)
    assert.equal(selectWeapon(p, k), false)
    p.owned.push(k)
    assert.equal(selectWeapon(p, k), true)
    assert.ok(hotbar(p).includes(k))
  }
})
test('stacks survive moves, crafting, equipping the chestplate and swapping the spare hand', () => {
  const p = makePlayer()
  p.iron = 5
  p.wood = 7
  p.stone = 5
  syncPack(p)
  assert.ok(moveStack(p, p.slots.indexOf('iron'), 27))
  assert.ok(craft(p, 'chestplate'))
  assert.equal(p.armor, true)
  assert.equal(p.iron, 0)
  assert.ok(!syncPack(p).includes('iron'))
  assert.ok(!syncPack(p).includes('chestplate'))
  p.armor = false
  assert.ok(syncPack(p).includes('chestplate'))
  assert.ok(craft(p, 'torch'))
  assert.equal(p.offhand, 'torch')
  assert.equal(p.lit, true)
  assert.ok(craft(p, 'axe'))
  assert.ok(offhand(p, 'rock'))
  assert.equal(p.lit, false)
  assert.equal(p.weapon, 'axe')
  assert.ok(selectWeapon(p, 'rock'))
  assert.equal(p.offhand, 'axe')
  assert.ok(syncPack(p).includes('torch'))
  assert.equal(p.slots.filter((k) => k === 'rock').length, 1)
  assert.ok(!p.slots.includes('axe'))
  assert.equal(offhand(p, 'iron'), false)
})

test('sprinting exhausts the runner, and resting restores stamina before another dash', () => {
  const { p, r, tick } = fixture()
  tick(640)
  assert.equal(p.stamina, 0)
  assert.ok(p.exhausted)
  r.dash()
  tick(1, 0)
  assert.equal(p.dashCool, 0)
  tick(320, 0)
  assert.equal(p.stamina, 100)
  assert.ok(!p.exhausted)
  r.dash()
  tick(1, 0)
  assert.equal(p.stamina, 82)
})
test('a regular jump costs stamina but does not cause fall damage', () => {
  const { p, r, tick, injuries } = fixture()
  r.jump()
  tick(1, 0)
  assert.equal(p.stamina, 92)
  tick(60, 0)
  assert.ok(p.grounded)
  assert.deepEqual(injuries, [])
})
test('real drops hurt once, with deep water absorbing the impact', () => {
  for (const fps of [30, 60]) {
    for (const water of [0, 0.7, 2]) {
      const { p, tick, injuries } = fixture((x, z) => (z > -3 ? 16 : -water))
      p.y = 16
      tick(fps * 2, 1, 1 / fps)
      const hit = fallDamage(16, water)
      assert.deepEqual(injuries, hit ? [[hit, 'Fall damage']] : [])
    }
  }
  assert.equal(fallDamage(5), 0)
  assert.ok(fallDamage(12) > fallDamage(8))
  assert.ok(fallDamage(20) >= 100)
  assert.equal(fallDamage(80, 2), 0)
})

test('sheer walls reject jumps, repeated dashes and slow stick movement at different frame rates', () => {
  for (const fps of [24, 60, 144]) {
    const { p, r, tick } = fixture((x, z) => Math.min(22, Math.max(0, -z - 2) * 4.8))
    r.move(1 / fps, 0, { x: 0, z: 0, dx: 0, dy: -0.7 }, 0, 0)
    for (let attempt = 0; attempt < 4; attempt++) {
      r.dash()
      r.jump()
      tick(fps * 2, attempt === 2 ? 0.25 : 1, 1 / fps, true)
    }
    assert.ok(p.y < 2.5)
    assert.ok(p.z > -2.6)
  }
})
test('short drops are forgiving without making the high cliffs safe', () => {
  assert.equal(fallDamage(7), 0)
  assert.equal(fallDamage(8), 3)
  assert.ok(fallDamage(11) < 25)
  assert.ok(fallDamage(22) >= 100)
})

test('foothills are walkable and a level camera can climb a sustained mountain face', () => {
  for (const fps of [24, 60, 144]) {
    const hill = fixture((x, z) => Math.min(12, Math.max(0, -z) * 1.28))
    hill.tick(fps * 2, 1, 1 / fps)
    assert.equal(hill.p.y, 12)
    const mountain = fixture((x, z) => Math.min(26, Math.max(0, -z - 1) * 3.04))
    mountain.tick(fps, 1, 1 / fps)
    assert.equal(mountain.p.climbing, 'ready')
    assert.ok(mountain.p.y < 0.25)
    mountain.r.jump()
    mountain.tick(fps * 6, 0.8, 1 / fps, true)
    assert.equal(mountain.p.y, 26)
    assert.ok(mountain.p.stamina > 0 && mountain.p.stamina < 40)
    assert.deepEqual(mountain.injuries, [])
  }
})
test('diagonal movement along a sheer face preserves sideways travel without gaining height', () => {
  const { p, r } = fixture((x, z) => Math.max(0, -z - 1) * 5)
  for (let i = 0; i < 120; i++) r.move(1 / 60, i / 60, { x: 1, z: 1, dx: 0, dy: 0, jump: true }, 0, 0)
  assert.ok(p.x > 10 && p.z >= -1.01 && p.y < 0.1)
})
