import test from 'node:test'
import assert from 'node:assert/strict'
import { createBattle } from '../src/combatSim.js'

function camp() {
  const tree = { kind: 'tree', x: -4, y: 1, z: 70, r: 0.5, forCrew: true }
  const chest = { kind: 'chest', rarity: 'common', x: 4, y: 1, z: 70, forCrew: true }
  const kit = { kind: 'chest', rarity: 'common', x: 1, y: 1, z: 74 }
  const logs = [],
    progress = [],
    removals = []
  const world = {
    spawn: { x: 0, z: 80, yaw: 0 },
    bossSpawn: { x: 0, z: -40 },
    trees: [tree],
    items: [kit, chest],
    biome: () => 'meadow',
    height: () => 1,
    chop(o, f, h) {
      assert.equal(o, tree)
      assert.ok(h)
      progress.push(f)
    },
    remove(o, broken, h) {
      assert.ok(!o.removed)
      o.removed = true
      removals.push([o, h])
    },
  }
  const player = { ...world.spawn, y: 1, hp: 100 }
  const b = createBattle(world, player, 114, {
    damage() {},
    kill() {},
    fx() {},
    work(h, kind, target) {
      logs.push({ h, kind, target, weapon: h.weapon, wood: h.wood, stone: h.stone })
    },
  })
  const cutter = b.humans.find((h) => h.item === tree)
  const hunter = b.humans.find((h) => h.item === chest)
  return { b, player, tree, chest, kit, cutter, hunter, logs, removals, progress }
}

test('the opening workers use real supplies and equip only after finishing their recipes', () => {
  const { b, kit, cutter, hunter, tree, chest, logs, removals, progress } = camp()
  b.update(8)
  assert.ok(!kit.removed)
  assert.deepEqual(progress, [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1])
  assert.deepEqual(removals, [
    [chest, hunter],
    [tree, cutter],
  ])
  const actions = (h) => logs.filter((l) => l.h === h).map((l) => l.kind)
  assert.deepEqual(actions(hunter), ['open', 'craft', 'craft', 'finish'])
  assert.deepEqual(actions(cutter), [
    'chop',
    'chop',
    'chop',
    'chop',
    'chop',
    'fell',
    'craft',
    'craft',
    'finish',
  ])
  for (const e of logs) if (e.kind === 'craft') assert.equal(e.weapon, 'rock')
  assert.equal(cutter.weapon, 'axe')
  assert.equal(hunter.weapon, 'spear')
  const done = logs.find((l) => l.h === hunter && l.kind === 'finish')
  assert.equal(done.wood + done.stone, 0)
})

test('taking a claimed chest or tree during work cancels its loot and craft', () => {
  const { b, tree, chest, logs, removals, hunter, cutter } = camp()
  b.update(1.33)
  assert.equal(hunter.work.action, 'open')
  assert.equal(cutter.work.action, 'chop')
  tree.removed = chest.removed = true
  b.update(6)
  assert.equal(hunter.weapon, 'rock')
  assert.equal(cutter.weapon, 'rock')
  assert.equal(hunter.chests, 0)
  assert.equal(removals.length, 0)
  assert.ok(logs.every((l) => l.kind === 'chop'))
})

test('interrupting a craft leaves the ingredients intact and creates no weapon', () => {
  const { b, hunter, logs } = camp()
  b.update(2.65)
  assert.equal(hunter.work.action, 'craft')
  b.hit(hunter, 12, 'Impact')
  assert.equal(hunter.work, null)
  assert.equal(hunter.wood, 3)
  assert.equal(hunter.stone, 2)
  assert.equal(hunter.weapon, 'rock')
  assert.ok(!logs.some((l) => l.h === hunter && l.kind === 'finish'))
})
