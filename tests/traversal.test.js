import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Group } from 'three'
import { runner } from '../src/traversal.js'
import { makePlayer, hotbar, craft, selectWeapon, relics, escapeRadius } from '../src/rules.js'

function fixture(height = () => 0) {
  const p = makePlayer(),
    camera = new PerspectiveCamera(),
    boat = new Group()
  boat.userData.animate = () => {}
  const events = []
  const r = runner(
    p,
    { height, trees: [], biome: () => 'meadow' },
    { x: 40, z: 40, hp: 100 },
    boat,
    camera,
    { motion: true, fov: 74 },
    { fx() {} },
    () => {},
    (result) => events.push(result)
  )
  const tick = (frames, z = 1, dt = 1 / 60) => {
    for (let i = 0; i < frames; i++) r.move(dt, i * dt, { x: 0, z, dx: 0, dy: 0 }, 0, 0)
  }
  return { p, camera, r, tick, events }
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
test('the runner jumps, lands and can scramble up a cliff instead of walking straight through it', () => {
  const { p, r, tick } = fixture((x, z) => Math.min(10, Math.max(0, -z - 3) * 2.8))
  tick(60)
  assert.ok(p.z >= -3.15)
  r.jump()
  tick(10)
  assert.ok(p.y > 0.75)
  r.move(1 / 60, 1.2, { x: 0, z: 1, dx: 0, dy: -0.45 }, 0, 0)
  tick(130)
  assert.ok(p.z < -7 && p.grounded && p.y === 10)
})
test('boat points away from the shore and must cross the open-sea boundary', () => {
  const { p, r, events, tick } = fixture(() => -2)
  p.x = 120
  p.z = 0
  r.launch()
  tick(45)
  assert.ok(p.x > 120 && p.x < escapeRadius)
  assert.deepEqual(events, [])
  for (let i = 0; i < 500 && !events.length; i++) tick(1)
  assert.equal(events[0], 'Sea escape')
})
test('mythic gear cannot be crafted, and re-equipping a stored tool always puts it back on the belt', () => {
  const p = makePlayer()
  p.wood = p.stone = 100
  assert.equal(craft(p, 'ironSword'), false)
  p.iron = 3
  for (const k of ['axe', 'pickaxe', 'ironSword', 'woodSword', 'stoneSword', 'bow']) assert.ok(craft(p, k))
  assert.equal(p.iron, 0)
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
