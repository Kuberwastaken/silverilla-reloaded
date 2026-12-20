import test from 'node:test'
import assert from 'node:assert/strict'
import { chart, routeForSeed } from '../src/seaRoutes.js'
import { sailing, bill, buildSeconds } from '../src/voyage.js'
import { makePlayer } from '../src/rules.js'
import { createBattle } from '../src/combatSim.js'

const wreck = { x: 0, y: 0.1, z: 119, yaw: 0 }
test('seeded courses separate after clearing the launch lane and exit in deep water', () => {
  const variants = ['standard', 'alternative', 'banana']
  assert.deepEqual([87, 88, 89].map(routeForSeed), variants)
  const runs = variants.map((v) => chart(wreck, 89, v))
  for (const route of runs) {
    assert.equal(route.length, 260)
    assert.equal(route.gates.length, 6)
    assert.deepEqual(route.gates, chart(wreck, 89, route.variant).gates)
    for (let s = 0; s < route.coast; s++) assert.deepEqual(route.sample(s), runs[0].sample(s))
    for (let s = route.coast + 18; s <= 260; s++) {
      for (const offset of [-11, 11]) {
        const p = route.sample(s, offset)
        assert.ok(Math.hypot(p.x, p.z) > 140)
      }
    }
    const finish = route.sample(route.length)
    assert.ok(Math.hypot(finish.x, finish.z) > 181)
  }
  assert.ok(runs[0].sample(125).x > 0 && runs[1].sample(125).x < 0)
  assert.ok(Math.abs(runs[0].sample(91).z - runs[2].sample(91).z) > 8)
})

function run(seed, steer) {
  const p = Object.assign(makePlayer(), wreck, { fitted: { ...bill }, buildTime: buildSeconds })
  const world = {
    spawn: { x: 0, z: 70 },
    bossSpawn: { x: 0, z: -47 },
    trees: [],
    height: (x, z) => (Math.hypot(x, z) < 120 ? 1 : -3),
    biome: () => 'meadow',
  }
  const route = chart(wreck, seed)
  const sail = sailing(p, wreck, route)
  const injuries = []
  const battle = createBattle(world, p, seed, {
    fx() {},
    kill() {},
    damage(amount, cause) {
      injuries.push(cause)
      p.hull -= amount
    },
  })
  for (const h of battle.humans) h.hp = 0
  sail.launch()
  const throws = new Map()
  for (let i = 0; i < 960; i++) {
    const v = p.voyage
    const g = route.gates.find((g) => !g.state)
    const w = battle.boss.telegraph
    let x = steer && g ? (g.lane - v.offset) * 0.45 : 0
    if (w?.type === 'banana') {
      const marker = [w.x, w.z, w.dodge, w.lane]
      if (!throws.has(w)) throws.set(w, marker)
      assert.deepEqual(marker, throws.get(w))
      assert.ok(Math.abs(w.dodge) === 1)
      // The pilot takes 320ms to react, then turns toward open water.
      if (steer && w.duration - w.left > 0.32) x = (w.lane + w.dodge * 8 - v.offset) * 0.5
    }
    const result = sail.advance(1 / 30, { x, z: 0 })
    battle.update(1 / 30)
    if (p.hull <= 0) return { won: false, throws, injuries }
    if (result.finished) return { won: true, throws, injuries }
  }
  assert.fail('Voyage stalled')
}

test('all three courses can be piloted at 30fps; bananas reward timely course corrections', () => {
  for (let seed = 87; seed < 96; seed++) {
    const corrected = run(seed, true)
    assert.ok(corrected.won, 'course ' + seed)
    if (routeForSeed(seed) === 'banana') {
      assert.ok(corrected.throws.size >= 4)
      const straight = run(seed, false)
      assert.ok(!straight.won && straight.injuries.includes('Giant banana'))
      assert.ok(!corrected.injuries.includes('Giant banana'))
    } else assert.equal(corrected.throws.size, 0)
  }
})
