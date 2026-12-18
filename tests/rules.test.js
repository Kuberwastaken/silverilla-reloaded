import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clearChannel, craft, recipes, timeOfDay, makePlayer, dayTime, warning } from '../src/rules.js'
test('an empty backpack cannot craft, each purchase charges once', () => {
  const p = makePlayer()
  assert.equal(p.weapon, 'rock')
  for (const [kind, [wood, stone, , iron = 0]] of Object.entries(recipes)) {
    assert.equal(craft(p, kind), false)
    p.iron = iron
    p.wood = wood
    p.stone = stone
    assert.equal(craft(p, kind), true)
    assert.equal(p.wood + p.stone, 0)
    p.iron = iron
    p.wood = wood
    p.stone = stone
    if(kind==='planks'){
      assert.equal(craft(p,kind),true)
      assert.equal(p.planks,8)
    }else{
      assert.equal(craft(p, kind), false)
      assert.equal(p.wood + p.stone, wood + stone)
    }
    p.wood = p.stone = 0
  }
  assert.equal(p.weapon, 'ironSword')
  assert.ok(p.lit)
})
test('boat launch rejects inland water and a beach blocked by a sandbar', () => {
  assert.ok(!clearChannel(() => -1, -50.25, 36.5))
  assert.ok(!clearChannel((x) => (x >= 124 && x <= 125 ? 0.38 : -1), 118, 0))
  assert.ok(clearChannel(() => -0.3, 0, -112))
})
test('a full cycle crosses midnight without losing the starting hour', () => {
  assert.equal(dayTime(timeOfDay(0.75, 36)), '00:00')
  assert.equal(dayTime(timeOfDay(0.75, 72)), '06:00')
  assert.equal(dayTime(timeOfDay(0.75, 144)), '18:00')
})
test('warn along the whole charge path and let the player time a jump', () => {
  const p = makePlayer()
  const contact = { x: 13, z: 0, fromX: -13, fromZ: 0, radius: 3, type: 'charge' }
  assert.match(warning(p, contact, []), /CHARGE/)
  const slam = { x: 6, z: 0, radius: 12, type: 'slam', left: 0.8 }
  assert.match(warning(p, slam, []), /READY/)
  slam.left = 0.05
  assert.match(warning(p, slam, []), /JUMP/)
  p.x = 3
  assert.match(warning(p, slam, []), /AWAY/)
})
