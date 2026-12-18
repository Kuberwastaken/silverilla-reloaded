import * as T from 'three'
import { createHuman, createWeapon } from './models.js'
import { avatarFace } from './portraitFace.js'
import { cuirass } from './portrait.js'

const { sin, cos, max, min, hypot } = Math
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b)
const mix = T.MathUtils.lerp

// Use the same character and equipment in the pack, at the wheel, and on
// the ground. Only the player's copy of the skinned geometry gets a new head.
export function makeHero(scene) {
  let rig
  const body = createHuman(3, (r) => (rig = r))
  const shirt = rig.figure.geometry.clone(),
    mail = rig.armored
  const armor = cuirass(rig)
  const face = avatarFace(rig, shirt, mail)
  scene.add(body)
  body.visible = false
  function pose(p, t, dead = null, steer = 0) {
    body.visible = true
    body.userData.animate(t, dead === null ? 'idle' : 'dead', dead || 0, 0)
    rig.figure.geometry = p.armor ? mail : shirt
    for (const part of armor) part.visible = p.armor
    rig.head.scale.setScalar(0.86)
    face(t, steer, 0, dead ? min(1, dead * 2) : 0)
    if (dead === null) {
      for (const side of rig.sides) {
        side.arm.rotation.x = -0.81 + steer * side.s * 0.28
        side.elbow.rotation.x = -0.77
      }
      rig.spine.rotation.z = steer * 0.13
    }
  }
  return { body, pose }
}

export function createCutaway(scene, camera, fx, hero, settings) {
  let state = null
  const at = new T.Vector3(),
    eye = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    side = new T.Vector3()
  const cloud = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 54)
  cloud.frustumCulled = false
  scene.add(cloud)
  const chip = new T.Object3D(),
    tint = new T.Color()
  const weapons = new Map()
  function clear() {
    cloud.visible = hero.body.visible = false
    if (state?.item) state.item.visible = false
    state = null
  }
  clear()
  function begin(p, world) {
    clear()
    const h = p.boat ? 1.42 : max(-0.13, world.height(p.x, p.z))
    const origin = new T.Vector3(p.x, h, p.z)
    const yaw = p.yaw
    const itemKey = p.weapon === 'hand' ? 'rock' : p.weapon
    if (!weapons.has(itemKey)) {
      const mesh = createWeapon(itemKey)
      scene.add(mesh)
      weapons.set(itemKey, mesh)
    }
    const item = weapons.get(itemKey)
    item.visible = true
    hero.body.position.copy(origin)
    hero.body.rotation.y = yaw + Math.PI
    state = { origin, yaw, item, clock: 0, angle: 0, shot: new T.Vector3(), started: false }
    cloud.visible = true
    for (let i = 0; i < cloud.count; i++)
      cloud.setColorAt(i, tint.set(p.boat ? 0x7eeaff : [0xec5735, 0xc7272f, 0x96172d, 0xffae42][i % 4]))
    cloud.instanceColor.needsUpdate = true
    fx.burst(p.boat ? 'splash' : 'hit', p.x, h + 0.65, p.z)
  }
  function frame(dt, p, boss, world) {
    if (!state) begin(p, world)
    const { origin: o, yaw, item, shot } = state
    const t = (state.clock += dt)
    const flight = smooth(1.77, 4.35, t)
    const lift = smooth(0, 2.46, t)
    const phase = smooth(0, 1.42, t)
    const size = boss.size || 1
    if (t < 3) {
      hero.pose(p, t, phase)
      const u = min(1, t * 0.98)
      item.position.set(o.x + 1.22 * u, o.y + 0.21 + 0.86 * (1 - u) + 3.7 * u * (1 - u), o.z + 0.38 * u)
      item.rotation.set(u * 7.83, 0.62, -u * 4.2)
      item.userData.animate?.(t, 0, false)
      cloud.visible = t < 1.4
      if (cloud.visible) {
        for (let i = 0; i < cloud.count; i++) {
          const age = t / (0.83 + 0.011 * i),
            r = age * (0.73 + (i % 7) * 0.38),
            a = i * 2.401
          const x = o.x + sin(a) * r,
            z = o.z + cos(a) * r
          chip.position.set(
            x,
            max(world.height(x, z) + 0.07, o.y + 1 + age * (2 + (i % 4)) - 7 * age * age),
            z
          )
          chip.rotation.set(a, t * 7, t * i)
          chip.scale.setScalar((0.05 + 0.03 * (i % 4)) * max(0, 1 - age))
          chip.updateMatrix()
          cloud.setMatrixAt(i, chip.matrix)
        }
        cloud.instanceMatrix.needsUpdate = true
      }
    }
    if (!state.started && flight > 0) {
      state.started = true
      state.angle = boss.yaw
    }
    const halfTurn = settings.motion ? 1.72 : 0
    const a = yaw + halfTurn * smooth(0.04, 2.36, t)
    const d = mix(0.52, 4.7, smooth(0, 1.5, t))
    eye.set(o.x + sin(a) * d, o.y + 1.62 + lift * 8, o.z + cos(a) * d)
    at.copy(o)
    at.y += 1.15 - 0.97 * phase
    if (flight > 0) {
      const orbit = state.angle + (settings.motion ? 0.156 : 0) * (t - 3.5)
      const radius = 15 + 12 * size
      const x = boss.x + sin(orbit) * radius,
        z = boss.z + cos(orbit) * radius
      const head = boss.y + size * 4.6
      let y = max(head + 4 * size, world.height(x, z) + 3)
      for (let j = 1; j < 10; j++) {
        const q = j / 10
        const rock = world.height(mix(boss.x, x, q), mix(boss.z, z, q))
        y = max(y, head + (rock + 1.6 - head) / q)
      }
      shot.set(x, min(y, head + 98), z)
      eye.lerp(shot, flight)
      eye.y += Math.min(60, 12 + hypot(o.x - x, o.z - z) * 0.29) * sin(flight * Math.PI)
      at.lerp(shot.set(boss.x, head, boss.z), flight)
      if (t > 4.3) {
        // Leave space for the end board, but keep the running battle visible.
        side.subVectors(at, eye).cross(up).normalize()
        at.addScaledVector(side, -0.27 * min(camera.aspect, 2.15) * eye.distanceTo(at) * smooth(4.3, 5.65, t))
      }
    }
    eye.y = max(eye.y, world.height(eye.x, eye.z) + 1)
    camera.position.lerp(eye, t < 0.4 ? 1 : 1 - Math.exp(-dt * 10))
    camera.position.y = max(camera.position.y, world.height(camera.position.x, camera.position.z) + 1)
    camera.fov = 62 + lift * 9 - 16 * flight
    camera.updateProjectionMatrix()
    camera.lookAt(at)
    world.clearSight(camera.position, { x: at.x, y: at.y - 4.85, z: at.z })
    if (flight > 0.8)
      world.clearSight(camera.position, { x: boss.x, y: boss.y + 4.85 * (size - 1), z: boss.z })
  }
  return { begin, frame, clear }
}
