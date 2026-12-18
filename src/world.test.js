import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createWorld } from './world.js'
import { runner } from './traversal.js'

test('seed controls terrain, vegetation, chest rarity and forage across restarts', () => {
  const scene = new T.Scene()
  const fog = new T.Fog(0xffe743, 2, 75)
  scene.fog = fog
  const sample = (seed) => {
    const w = createWorld(scene, seed)
    const result = { trees: w.trees, items: w.items, volcano: w.volcano, slope: w.height(42.25, -4) }
    const where = (o) => w.biome(o.x, o.z)
    assert.equal(where(w.volcano), 'lava')
    assert.equal(where(w.spawn), w.region)
    assert.ok(w.height(w.spawn.x, w.spawn.z) > 0)
    assert.ok(w.trees.length >= 190)
    assert.ok(w.items.every((i) => !['water', 'lava'].includes(where(i))))
    assert.ok(w.items.some((i) => i.rarity === 'legendary'))
    const fruit = w.items.filter((i) => i.kind === 'berry'),
      caps = w.items.filter((i) => i.kind === 'mushroom')
    assert.equal(fruit.length, 14)
    assert.equal(caps.length, 10)
    const sticks = w.items.filter((o) => o.kind === 'stick')
    assert.equal(sticks.length, 15)
    for (const a of sticks)
      for (const b of sticks) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 17)
    assert.equal(w.items.filter((o) => o.kind === 'chest').length, 26)
    assert.equal(w.items.filter((o) => o.kind === 'rock').length, 39)
    assert.equal(w.items.filter((o) => o.kind === 'ore').length, 16)
    assert.ok(fruit.every((i) => ['meadow', 'jungle'].includes(where(i))))
    assert.ok(caps.every((i) => ['swamp', 'jungle'].includes(where(i))))
    w.dispose()
    assert.equal(scene.children.length, 0)
    assert.equal(scene.fog, fog)
    return result
  }
  const first = sample(86)
  assert.deepEqual(sample(86), first)
  assert.notDeepEqual(sample(78).volcano, first.volcano)
})

test('the rendered triangles match the collision surfaces and lava burns', () => {
  const scene = new T.Scene(),
    w = createWorld(scene, 1111)
  const sectors = scene.children[0].children.filter((o) => o.name === 'Terrain')
  assert.ok(sectors.length > 8)
  for (const terrain of sectors) {
    const {
      attributes: { position },
      index,
      groups,
    } = terrain.geometry
    const corners = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
    const center = new T.Vector3()
    for (const group of groups) {
      for (let i = group.start; i < group.start + group.count; i += 3 * 41) {
        center.setScalar(0)
        for (let j = 0; j < 3; j++) center.add(corners[j].fromBufferAttribute(position, index.getX(i + j)))
        center.divideScalar(3)
        const { x, y, z } = center
        assert.ok(Math.abs(w.height(x, z) - y) < 1e-5)
        if (y > 0.01) assert.equal(w.biome(x, z) === 'lava', group.materialIndex === 1)
      }
    }
  }
  w.dispose()
})

test('spectator occlusion resets, then struck trees bend and fall only once', () => {
  const scene = new T.Scene(),
    w = createWorld(scene, 123)
  const tree = w.trees[0]
  const batch = scene.getObjectByName(tree.species)
  const count = batch.count
  const pose = () => Array.from(batch.instanceMatrix.array.slice(0, 16))
  const start = pose()
  w.clearSight({ x: tree.x, y: tree.y + 2, z: tree.z }, w.spawn)
  assert.notDeepEqual(pose(), start)
  w.update(0.016, 0.016, 1, w.spawn)
  assert.deepEqual(pose(), start)
  w.chop(tree, 0.6)
  w.update(0.05, 0.066, 1, w.spawn)
  assert.notDeepEqual(pose(), start)
  w.remove(tree)
  w.remove(tree)
  assert.equal(tree.removed, true)
  w.update(0.33, 0.396, 1, w.spawn)
  assert.equal(batch.count, count)
  w.update(0.6, 0.996, 0, w.spawn, 0)
  assert.equal(batch.count, count - 1)
  assert.ok(w.moonDirection.y > 0.5)
  assert.ok(w.sunDirection.y < 0)
  w.dispose()
})

test('the overlook has starter supplies, a safe vista and a concealed distant boss', () => {
  for (const seed of [0, 7, 46819, 0xffffffff]) {
    const scene = new T.Scene()
    const w = createWorld(scene, seed)
    const { spawn: p, bossSpawn: b, height } = w
    const distance = (q) => Math.hypot(q.x - p.x, q.z - p.z)
    assert.ok(distance(b) > 105)
    assert.ok(w.items.some((o) => o.kind === 'rock' && distance(o) < 2.3))
    assert.ok(w.items.some((o) => o.kind === 'stick' && distance(o) < 2.3))
    assert.ok(w.items.some((o) => o.kind === 'chest' && distance(o) < 9))
    assert.ok(w.items.some((o) => o.kind === 'ore' && distance(o) < 11))
    assert.ok(w.trees.some((o) => distance(o) < 8))
    const head = height(b.x, b.z) + 11
    const eye = height(p.x, p.z) + 1.7
    let cover = 0
    for (let i = 0; i <= 100; i++) {
      const u = i * 0.01
      const x = p.x + u * (b.x - p.x),
        z = p.z + u * (b.z - p.z)
      cover = Math.max(cover, height(x, z) - (eye + u * (head - eye)))
    }
    assert.ok(cover > 3)
    if (w.fall) assert.ok(height(w.fall.x, w.fall.z) > 21)
    assert.equal(w.biome(w.lake.x, w.lake.z), 'water')
    const mythic = w.items.filter((o) => o.rarity === 'mythic')
    assert.equal(mythic.length, 5)
    assert.ok(mythic.every((o) => o.y >= 7 && distance(o) > 47 && Number.isFinite(o.rotation)))
    for (const item of mythic) {
      let clear = 0
      for (let i = 0; i < 16; i++) {
        const t = (i * Math.PI) / 8
        const safe = [1, 1.6, 2.25].every((r) => {
          const x = item.x + r * Math.sin(t),
            z = item.z + r * Math.cos(t)
          return (
            Math.abs(height(x, z) - item.y) < 1.1 &&
            w.biome(x, z) !== 'lava' &&
            !w.trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < tree.r + 0.49)
          )
        })
        if (i === 0) assert.ok(safe, 'clear staging point 2.25m due south')
        if (safe) clear++
      }
      assert.ok(clear >= 12)
    }
    const children = scene.children[0].children.length
    w.remove(mythic[0], true)
    w.update(1 / 60, 0, 1, p)
    assert.ok(mythic[0].removed)
    assert.equal(scene.children[0].children.length, children)
    w.dispose()
  }
})

// Find a route independently of placement. Use the real controller to follow
// its turns and climbs rather than assuming grid connectivity is sufficient.
function dryRoutes(world) {
  const r = 142,
    s = 2 * r + 1
  const id = (x, z) => x + r + (z + r) * s
  const prior = new Int32Array(s * s).fill(-1)
  const terrain = new Float32Array(s * s)
  for (let z = -140; z <= 140; z++)
    for (let x = -140; x <= 140; x++) {
      const i = id(x, z)
      terrain[i] = world.height(x, z)
      if (terrain[i] > 0.08 && Math.hypot(x - world.bossSpawn.x, z - world.bossSpawn.z) > 5) prior[i] = 0
    }
  for (let z = -140; z <= 140; z++)
    for (let x = -140; x <= 140; x++) {
      if (world.biome(x, z) !== 'lava') continue
      for (let dz = -2; dz <= 2; dz++) prior.fill(-1, id(x - 2, z + dz), id(x + 3, z + dz))
    }
  for (const tree of world.trees) {
    for (let x = Math.floor(tree.x) - 2; x <= tree.x + 2.5; x++)
      for (let z = Math.floor(tree.z) - 2; z <= tree.z + 2.5; z++)
        if (Math.hypot(x - tree.x, z - tree.z) < tree.r + 0.9) prior[id(x, z)] = -1
  }
  for (let i = 0; i < prior.length; i++)
    if (prior[i] === 0)
      for (const offset of [1, -1, s, -s]) {
        if (Math.abs(terrain[i + offset] - terrain[i]) > 1.15) prior[i] = -1
      }
  const start = id(world.spawn.x, world.spawn.z)
  prior[start] = start
  const queue = [start]
  for (const here of queue)
    for (const next of [here + 1, here - 1, here + s, here - s]) {
      if (prior[next] !== 0 || Math.abs(terrain[next] - terrain[here]) > 0.88) continue
      prior[next] = here
      queue.push(next)
    }
  return (item) => {
    const path = []
    for (let i = id(item.x, item.z); i !== start; i = prior[i]) {
      assert.ok(i > 0, 'no dry route from camp')
      path.push({ x: (i % s) - r, z: Math.floor(i / s) - r })
    }
    return path.reverse()
  }
}

test('seed 89 permits sprinting and scrambling into interaction range of every mythic chest', () => {
  const w = createWorld(new T.Scene(), 89)
  const routeTo = dryRoutes(w)
  const boss = { ...w.bossSpawn, hp: 1, y: w.height(w.bossSpawn.x, w.bossSpawn.z) }
  const items = w.items.filter((o) => o.rarity === 'mythic')
  assert.equal(items.length, 5)
  for (const item of items) {
    const route = routeTo(item)
    const p = {
      ...w.spawn,
      y: w.height(w.spawn.x, w.spawn.z),
      vx: 0,
      vy: 0,
      vz: 0,
      grounded: true,
      boat: false,
      charms: [],
      speed: 0,
    }
    const controls = runner(
      p,
      w,
      boss,
      new T.PerspectiveCamera(),
      { motion: false, fov: 71 },
      { fx() {} },
      (n, cause) => assert.fail(cause)
    )
    let i = 0
    const dist = (o) => Math.hypot(p.x - o.x, p.z - o.z)
    const reached = () => dist(item) < 1.72 && Math.abs(p.y - item.y) < 1.4
    // Look slightly upwards and hold forward to climb steep slopes.
    for (let n = 0; n < 90 * 30 && !reached(); n++) {
      while (i < route.length - 1 && dist(route[i]) < 0.75) i++
      const desired = Math.atan2(p.x - route[i].x, p.z - route[i].z)
      const input = { x: 0, z: n ? 1 : 0, dx: n ? p.yaw - desired : 0, dy: n ? 0 : -0.3, jump: true }
      controls.move(1 / 30, n / 30, input, 0, 0)
    }
    assert.ok(reached(), `missed chest at ${item.x},${item.z}`)
  }
  w.dispose()
})

test('floating pickups leave mining geometry in register and despawn from the visible batch', () => {
  const scene = new T.Scene()
  const w = createWorld(scene, 89)
  const stick = scene.getObjectByName('stick'),
    ore = scene.getObjectByName('ore')
  const startingStick = w.items.find((o) => o.kind === 'stick')
  const pose = (mesh) => Array.from(mesh.instanceMatrix.array.slice(0, 16))
  const still = pose(ore),
    start = pose(stick),
    count = stick.count
  w.update(0.1, 0.57, 1, w.spawn)
  assert.notDeepEqual(pose(stick), start)
  assert.ok(pose(stick)[13] - startingStick.y > 0.6)
  assert.deepEqual(pose(ore), still)
  ore.geometry.computeBoundingBox()
  const size = ore.geometry.boundingBox.getSize(new T.Vector3())
  assert.ok(size.x > 1.45 && size.x < 1.57 && size.y > 1 && size.y < 1.24)
  w.remove(startingStick)
  w.update(0.1, 0.67, 1, w.spawn)
  assert.equal(stick.count, count - 1)
  w.dispose()
})

test('seed changes drainage topology, coastline and opening view, with room for the ship', () => {
  const regions = new Set(),
    lakes = new Set(),
    channels = new Set(),
    falls = new Set(),
    shorelines = new Set(),
    headings = new Set()
  for (const seed of [0, 1, 2, 4, 7, 8, 18, 89, 1234]) {
    const scene = new T.Scene()
    const w = createWorld(scene, seed)
    const { spawn, region, wreck, height, trees } = w
    regions.add(region)
    lakes.add(w.lakes.length)
    channels.add(w.rivers.length)
    falls.add(!!w.fall)
    headings.add(Math.round(spawn.yaw))
    assert.equal(w.biome(spawn.x, spawn.z), region)
    const route = Math.hypot(wreck.x - spawn.x, wreck.z - spawn.z)
    assert.ok(route > 49 && route < 90)
    assert.ok(wreck.y > 0 && wreck.y < 0.28)
    const signature = []
    for (let i = 0; i < 36; i++) {
      const t = (i * Math.PI) / 18
      let r = 140
      while (r && height(Math.sin(t) * r, Math.cos(t) * r) <= 0) r -= 5
      signature.push(r)
    }
    shorelines.add(signature.join(','))
    const fx = -Math.sin(spawn.yaw),
      fz = -Math.cos(spawn.yaw)
    for (let d = 0; d <= 9; d += 0.25) {
      const x = spawn.x + d * fx,
        z = spawn.z + d * fz
      assert.ok(trees.every((t) => Math.hypot(t.x - x, t.z - z) > t.r + 0.4))
      assert.ok(height(x, z) < height(spawn.x, spawn.z) + 1.62)
    }
    let previous = height(spawn.x, spawn.z)
    for (let i = 1; i <= 180; i++) {
      const x = spawn.x + ((wreck.x - spawn.x) * i) / 180,
        z = spawn.z + ((wreck.z - spawn.z) * i) / 180
      const h = height(x, z)
      assert.ok(h > 0 && (Math.abs(h - previous) * 180) / route < 1.05)
      assert.notEqual(w.biome(x, z), 'lava')
      assert.ok(trees.every((t) => Math.hypot(t.x - x, t.z - z) > t.r + 0.38))
      previous = h
    }
    const dx = Math.sin(wreck.yaw),
      dz = Math.cos(wreck.yaw)
    for (let offset = -2; offset <= 2; offset++)
      for (let r = 0; r < 151 - Math.hypot(wreck.x, wreck.z); r += 0.5) {
        assert.ok(height(wreck.x + r * dx + offset * dz, wreck.z + r * dz - offset * dx) < 0.28)
      }
    w.dispose()
  }
  assert.equal(regions.size, 6)
  assert.ok(headings.size >= 4)
  assert.ok(lakes.size >= 3 && channels.size >= 3)
  assert.equal(falls.size, 2)
  assert.equal(shorelines.size, 9)
})

test('impact depresses a real terrain sector, clears grass and re-anchors pickups', () => {
  const scene = new T.Scene(),
    w = createWorld(scene, 89)
  const { x, z } = w.bossSpawn
  const terrain = scene.getObjectByName('Terrain')
  const { position, color, normal, scar } = terrain.geometry.attributes
  const center = position.array.findIndex((v, i) => i % 3 === 0 && v === x && position.array[i + 2] === z) / 3
  const h = w.height(x, z),
    distant = w.height(x + 10, z)
  const oldColor = color.getX(center)
  w.update(0.016, 1, 1, w.bossSpawn)
  const grass = scene.getObjectByName('Windblown grass')
  const initialCount = grass.count
  assert.equal(w.crater(x, z, 8, 2), true)
  w.update(0.016, 1.016, 1, w.bossSpawn)
  assert.ok(w.height(x, z) < h - 1.7)
  assert.equal(position.getY(center), w.height(x, z))
  assert.equal(w.height(x + 10, z), distant)
  assert.ok(scar.getZ(center) > 0.95)
  assert.ok(color.getX(center) < oldColor)
  assert.ok(normal.getY(center + 4) < 0.99)
  assert.ok(position.updateRanges.length > 0)
  assert.ok(grass.count < initialCount)
  for (let i = 0; i < grass.count; i++) {
    const matrix = new T.Matrix4()
    grass.getMatrixAt(i, matrix)
    assert.ok(Math.hypot(matrix.elements[12] - x, matrix.elements[14] - z) > 7)
  }
  const p = w.spawn
  const stick = w.items.find((o) => o.kind === 'stick')
  const start = stick.y
  w.crater(p.x, p.z, 9, 2.2)
  w.update(0.016, 1.032, 1, p)
  assert.ok(stick.y < start - 1)
  for (const item of [...w.items, ...w.trees]) assert.equal(item.y, w.height(item.x, item.z))
  const matrix = new T.Matrix4()
  scene.getObjectByName('stick').getMatrixAt(0, matrix)
  assert.ok(Math.abs(matrix.elements[13] - stick.y - 0.79) < 0.075)
  w.dispose()
})

test('overlapping slams stay escapable and leave sea, wreck and active caldera unchanged', () => {
  const w = createWorld(new T.Scene(), 89)
  for (const o of [w.wreck, w.volcano, { x: 160, z: 0 }]) {
    const h = w.height(o.x, o.z)
    assert.equal(w.crater(o.x, o.z, 8, 3), false)
    assert.equal(w.height(o.x, o.z), h)
  }
  const { x, z } = w.bossSpawn
  const initial = w.height(x, z)
  for (let i = 0; i < 26; i++) w.crater(x + 3 * Math.sin(i), z + 3 * Math.cos(i), 9, 6)
  assert.ok(w.height(x, z) >= initial - 3.51)
  for (let i = -8; i < 8; i++)
    for (let j = -8; j < 8; j++) {
      const h = w.height(x + i, z + j)
      assert.ok(h > 0.4)
      assert.ok(Math.abs(h - w.height(x + i + 1, z + j)) <= 0.681)
      assert.ok(Math.abs(h - w.height(x + i, z + j + 1)) <= 0.681)
    }
  w.dispose()
})
