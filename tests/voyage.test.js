import test from 'node:test'
import assert from 'node:assert/strict'
import { makePlayer, craft } from '../src/rules.js'
import {
  advanceBuild,
  wreckImpact,
  bill,
  buildSeconds,
  shipReady,
  provision,
  completeness,
  chart,
  sailing,
  atWreck,
} from '../src/voyage.js'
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
    Object.assign(p, wreck)
    Object.assign(p.fitted, bill)
    advanceBuild(p, wreck, buildSeconds)
    assert.ok(control.launch())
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

test('the final delivery starts an eight-second build that pauses away from the wreck', () => {
  for (const fps of [24, 60, 144]) {
    const p = Object.assign(makePlayer(), wreck, bill)
    const ship = sailing(p, wreck, chart(wreck, 0))
    p.berries--
    assert.ok(provision(p))
    assert.equal(advanceBuild(p, wreck, 12), false)
    assert.equal(p.buildTime, 0)
    p.berries++
    assert.ok(provision(p))
    assert.equal(ship.launch(), false)
    for (let i = 0; i < fps * 3; i++) advanceBuild(p, wreck, 1 / fps)
    const kept = p.buildTime
    p.x += 12
    assert.equal(advanceBuild(p, wreck, 10), false)
    assert.equal(p.buildTime, kept)
    p.x -= 12
    assert.equal(provision(p), false)
    for (let i = 1; i < fps * 5; i++) advanceBuild(p, wreck, 1 / fps)
    assert.equal(shipReady(p), false)
    assert.equal(advanceBuild(p, wreck, 1 / fps), true)
    assert.equal(advanceBuild(p, wreck, 1), false)
    assert.equal(shipReady(p), true)
    p.x += 12
    assert.equal(ship.launch(), false)
    p.x -= 12
    assert.equal(ship.launch(), true)
    assert.equal(ship.launch(), false)
  }
})

test('volcanic damage interrupts the build but preserves a route out of the island', () => {
  const p = Object.assign(makePlayer(), wreck, bill)
  provision(p)
  advanceBuild(p, wreck, buildSeconds)
  assert.equal(wreckImpact(p, wreck, 10, 119, 1.4), false)
  assert.equal(wreckImpact(p, wreck, 0, 115, 1.4), true)
  assert.equal(shipReady(p), false)
  assert.deepEqual(p.fitted, bill)
  assert.equal(p.buildTime, 6)
  assert.ok(advanceBuild(p, wreck, 2))
  assert.ok(sailing(p, wreck, chart(wreck, 89)).launch())
  assert.equal(wreckImpact(p, wreck, 0, 119, 1.4), false)
})
