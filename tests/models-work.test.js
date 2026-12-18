import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createHuman } from '../src/models-human.js'

function setup(index, weapon) {
  let rig
  const model = createHuman(index, (r) => (rig = r))
  model.userData.equip(weapon)
  const target = { x: 0, y: 0, z: 1.22, r: 0.327 }
  const actor = { x: 0, y: 0, z: 0, yaw: 0, hp: 100, work: { target, recipe: 'axe' } }
  let t = 0
  function pose(action, phase) {
    t += 0.18
    model.userData.animate(t, action, phase, 0, 4, actor)
    model.updateMatrixWorld()
  }
  return { rig, model, target, actor, pose }
}

test('tree strikes place the tool edge on the trunk at contact across hunter builds', () => {
  for (const item of ['axe', 'rock'])
    for (const i of [1, 3, 7, 12, 19]) {
      const { rig, target, pose } = setup(i, item)
      const edge = () =>
        rig.grip.children[0].localToWorld(
          item === 'axe' ? new Vector3(0, 0.588, -0.311) : new Vector3(0, 0.117, 0)
        )
      pose('chop', 0.291)
      const wind = edge()
      pose('chop', 0.53)
      const strike = edge()
      assert.ok(Math.abs(strike.z - (target.z - target.r)) < 0.105)
      assert.ok(Math.abs(strike.x) < 0.1)
      assert.ok(wind.y > strike.y + 0.28 && wind.z < strike.z - 0.5)
      rig.figure.material.dispose()
    }
})

test('opening lifts both wrists and interruption stows crafting parts', () => {
  const { rig, model, pose, actor } = setup(4, 'rock')
  pose('open', 0.41)
  const pos = new Vector3()
  const height = rig.grip.getWorldPosition(pos).y
  pose('open', 1)
  assert.ok(rig.grip.getWorldPosition(pos).y > height + 0.25)
  actor.work.target = actor
  for (const recipe of ['axe', 'spear']) {
    actor.work.recipe = recipe
    for (const f of [0.11, 0.35, 0.69, 0.8, 0.89]) {
      pose('craft', f)
      assert.ok(model.getObjectByName('Crafting parts').visible)
      assert.equal(rig.grip.children[0].visible, false)
      model.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    }
    pose('run', 0)
    assert.equal(model.getObjectByName('Crafting parts').visible, false)
    assert.ok(rig.grip.children[0].visible)
  }
  rig.figure.material.dispose()
})
