import test from 'node:test'
import assert from 'node:assert/strict'
import { makePlayer, craft } from '../src/rules.js'
import { provision, completeness, chart, sailing, atWreck } from '../src/voyage.js'
import { discovery } from '../src/discovery.js'
const wreck = { x: 0, z: 119, y: 0.1, yaw: 0 }
test('a recipe is announced only on first availability; multi-unlocks have the actual item keys', () => {
  const p = makePlayer(),
    scan = discovery()
  assert.deepEqual(scan(p), [])
  p.wood = 1
  assert.deepEqual(scan(p), ['torch'])
  p.wood = 4
  p.stone = 2
  const batch = scan(p)
  assert.ok(
    batch.includes('axe') && batch.includes('pickaxe') && batch.includes('spear') && batch.includes('planks')
  )
  assert.ok(!batch.includes('torch') && !batch.includes('ironSword'))
  p.wood = 0
  scan(p)
  p.wood = 4
  assert.deepEqual(scan(p), [])
  p.iron = 3
  assert.deepEqual(scan(p), ['ironSword'])
})
test('repair stages accept supplies in any order and never spend surplus', () => {
  const p = makePlayer()
  assert.ok(!atWreck(p, wreck))
  assert.ok(!provision(p))
  Object.assign(p, { x: 2, z: 114, wood: 8, iron: 4, berries: 1 })
  assert.ok(atWreck(p, wreck))
  assert.ok(craft(p, 'planks'))
  assert.equal(p.planks, 4)
  assert.ok(provision(p))
  assert.deepEqual(p.fitted, { planks: 4, iron: 3, berries: 1 })
  assert.equal(p.iron, 1)
  assert.ok(completeness(p) < 1)
  p.wood = 21
  assert.equal(provision(p), false)
  assert.equal(p.wood, 21)
  assert.equal(p.fitted.planks, 4)
  for (let i = 0; i < 9; i++) assert.ok(craft(p, 'planks'))
  p.berries = 4
  assert.ok(provision(p))
  assert.equal(p.wood, 3)
  assert.equal(p.planks, 4)
  assert.equal(p.berries, 2)
  assert.equal(completeness(p), 1)
  assert.ok(!provision(p))
})
test('the helm follows a seeded route and steering through flags repairs hull damage', () => {
  for (const steer of [false, true]) {
    const p = makePlayer(),
      route = chart(wreck, 89),
      control = sailing(p, wreck, route)
    control.launch()
    p.hull = 22
    assert.ok(!atWreck(p, wreck))
    let passes = 0
    let elapsed = 0,
      finished = false
    while (!finished && elapsed < 30) {
      const gate = route.gates.find((g) => !g.state)
      const x = steer && gate ? (gate.lane - p.voyage.offset) * 0.5 : 0
      if (gate && gate.s - p.voyage.progress < 0.4) p.dashCool = 2
      const outcome = control.advance(1 / 60, { x, z: 0 })
      if (outcome.crossed) {
        passes++
        assert.equal(p.dashCool, 0)
      }
      if (outcome.reward === -1) assert.ok(p.dashCool > 0)
      assert.ok(Number.isFinite(p.voyage.knots))
      elapsed += 1 / 60
      finished = outcome.finished
      assert.ok(Number.isFinite(p.vx + p.vz + p.yaw))
    }
    assert.ok(finished && elapsed >= 22 && elapsed <= 26)
    assert.equal(p.voyage.passed, steer ? 6 : 0)
    assert.equal(passes, p.voyage.passed)
    assert.equal(p.hull, steer ? 100 : 22)
    assert.ok(Math.hypot(p.x, p.z) > 181)
  }
})
