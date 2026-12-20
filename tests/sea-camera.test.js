import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { makeHero } from '../src/cutaway.js'
import { fleet } from '../src/sea.js'
import { advanceBuild, bill, buildSeconds } from '../src/voyage.js'
import { makePlayer } from '../src/rules.js'

function fixture(aspect, motion = true) {
  const scene = new T.Scene()
  const hero = makeHero(scene)
  const camera = new T.PerspectiveCamera(72, aspect, 0.055, 650)
  camera.rotation.order = 'YXZ'
  const p = makePlayer()
  const sea = fleet(scene, camera, hero, { motion })
  const wreck = { x: 110, z: 49, y: 0.14, yaw: Math.atan2(110, 49) }
  sea.wrecked(wreck, p, 89)
  Object.assign(p, wreck)
  Object.assign(p.fitted, bill)
  assert.equal(sea.launch(), false)
  assert.equal(hero.body.visible, false)
  advanceBuild(p, wreck, buildSeconds)
  assert.equal(sea.launch(), true)
  return { scene, hero, camera, p, sea, wreck }
}

test('the launch seats the equipped hero and frames all six gates through the turn on desktop and touch', () => {
  for (const aspect of [16 / 9, 844 / 390]) {
    const { scene, hero, camera, p, sea } = fixture(aspect)
    const ship = sea.ship
    assert.equal(hero.body.parent, ship.userData.deck)
    assert.equal(hero.body.visible, true)
    assert.equal(ship.userData.sails.visible, true)
    const projection = new T.Vector3()
    const target = new T.Vector3()
    let finished = false
    for (let i = 0; i < 820 && !finished; i++) {
      const v = p.voyage
      const gate = v.course.gates.find((g) => !g.state)
      if (i === 280) sea.boost()
      const input = { x: gate ? (gate.lane - v.offset) * 0.45 : 0, z: 0 }
      finished = sea.advance(1 / 30, input).finished
      sea.update(p, (i + 1) / 30)
      camera.updateMatrixWorld()
      // Rider, masthead and steering position stay inside the frame throughout.
      for (const y of [2.1, 6.91]) {
        projection.set(0, y, y > 4 ? 0.48 : -1.87)
        ship.userData.deck.localToWorld(projection)
        projection.project(camera)
        assert.ok(Math.abs(projection.x) < 0.82 && Math.abs(projection.y) < 0.79)
      }
      if (gate && gate.s - v.progress < 24) {
        target.set(gate.x, 2, gate.z).project(camera)
        assert.ok(Math.abs(target.x) < 0.8 && Math.abs(target.y) < 0.8)
      }
      if (i === 170) {
        const foam = scene.getObjectByName('Turning wake')
        assert.ok(foam.visible && foam.geometry.drawRange.count > 0)
        assert.ok(Math.abs(ship.getObjectByName('Brass helm').rotation.z) > 0.01)
      }
    }
    assert.ok(finished)
    assert.equal(p.voyage.passed, 6)
    sea.clear()
    assert.equal(hero.body.parent, scene)
    assert.equal(hero.body.visible, false)
    assert.equal(scene.getObjectByName('Turning wake').visible, false)
  }
})

test('a warning exposes the water through the sail without boost zoom or roll in reduced motion', () => {
  const { p, sea, camera, wreck } = fixture(2.16, false)
  let initial
  for (let i = 0; i < 56; i++) {
    if (i === 4) sea.boost()
    sea.advance(1 / 60, { x: 0.35, z: 0 })
    sea.update(p, (i + 1) / 60, { boss: { telegraph: { type: 'boulder' } } })
    initial ??= camera.fov
    assert.equal(camera.fov, initial)
    assert.ok(Math.abs(camera.rotation.z) < 0.001)
  }
  assert.ok(sea.ship.userData.canvas.opacity < 0.5)
  sea.wrecked(wreck, makePlayer(), 2026)
  assert.equal(sea.ship.userData.canvas.opacity, 1)
  assert.equal(sea.ship.userData.sails.visible, false)
})
