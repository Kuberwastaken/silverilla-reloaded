import * as T from 'three'
import { createShip } from './models-ship.js'
import { Sculpt } from './models-mesh.js'
import { chart, buildSeconds, sailing } from './voyage.js'
import { chaseCamera } from './seaCamera.js'
import { seaWake } from './seaWake.js'
import { racingLine } from './seaMarkers.js'
const { sin, PI } = Math

function finishLine() {
  const post = new Sculpt()
  for (const dir of [-1, 1]) {
    const x = dir * 14
    post
      .oval(0xf68221, x, 0.36, 0, 1.12, 1.45, 1.12)
      .box(0x563222, x, 5.9, 0, 0.3, 11.8, 0.3)
      .oval(0xffc443, x, 11.97, 0, 0.52, 0.52, 0.52)
  }
  for (let i = 0; i < 28; i++)
    for (let j = 0; j < 2; j++) {
      const x = i - 13.5,
        y = 9.4 + j + 0.006 * x * x
      post.box((i + j) % 2 ? 0xffe48c : 0x231c2e, x, y, 0, 1.02, 1.02, 0.12)
    }
  const gate = new T.Group()
  gate.add(new T.Mesh(post.geometry(), new T.MeshBasicMaterial({ vertexColors: true })))
  return gate
}
export function fleet(scene, camera, hero, settings = {}) {
  const ship = createShip(),
    course = new T.Group()
  const finish = finishLine()
  course.add(finish)
  const line = racingLine(course)
  const column = new T.Mesh(
    new T.CylinderGeometry(0.32, 1.4, 46, 8, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffb436,
      transparent: true,
      opacity: 0.41,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  )
  const gem = new T.Mesh(new T.OctahedronGeometry(0.96), new T.MeshBasicMaterial({ color: 0xffdf58 }))
  scene.add(ship, course, column, gem)
  const chase = chaseCamera(camera, settings)
  const wake = seaWake(course)
  let courseRun
  function clear() {
    ship.visible = course.visible = column.visible = gem.visible = false
    if (hero.body.parent !== scene) scene.add(hero.body)
    hero.body.visible = false
    hero.body.scale.setScalar(1)
    hero.body.rotation.set(0, 0, 0)
    courseRun = null
    wake.clear()
    chase.reset()
  }
  clear()
  function wrecked(w, p, seed) {
    clear()
    ship.visible = column.visible = gem.visible = true
    ship.position.set(w.x, w.y, w.z)
    ship.rotation.set(0, w.yaw, 0)
    ship.userData.repair(0)
    ship.userData.reef(0)
    ship.userData.canvas.opacity = 1
    column.position.set(w.x, 24, w.z)
    gem.position.set(w.x, 5, w.z)
    const route = chart(w, seed)
    courseRun = sailing(p, w, route)
    const end = route.sample(route.length)
    finish.position.set(end.x, 0, end.z)
    finish.rotation.y = end.a
    line.setup(route)
  }
  function launch() {
    if (!courseRun?.launch()) return false
    column.visible = gem.visible = false
    course.visible = true
    ship.userData.repair(1)
    ship.userData.deck.add(hero.body)
    hero.body.position.set(0, 1.4, -1.87)
    hero.body.rotation.set(0, 0, 0)
    hero.body.scale.setScalar(0.95)
    hero.body.visible = true
    return true
  }
  function update(p, t, battle) {
    if (!p.boat) {
      const progress = p.buildTime / buildSeconds
      ship.userData.repair(progress)
      ship.userData.animate(t, 0)
      const d = Math.hypot(p.x - ship.position.x, p.z - ship.position.z)
      column.material.opacity = (0.16 + 0.04 * sin(t * 2)) * T.MathUtils.smoothstep(d, 12, 38)
      gem.visible = d > 11
      gem.position.y = 5 + progress * 3.9 + sin(t * 2) * 0.32
      gem.rotation.y = t * 2.25
      return
    }
    const v = p.voyage
    const view = chase.update(p, battle)
    ship.position.set(p.x, 0, p.z)
    ship.rotation.y = PI + p.yaw
    const running = T.MathUtils.smoothstep(v.age, 0.64, 2.59)
    ship.userData.reef(0.14 * running + 0.51 * view.danger)
    ship.userData.canvas.opacity = 1 - 0.17 * running - 0.58 * view.danger
    ship.userData.animate(t, p.speed, view.turn, view.turbo)
    hero.pose(p, t, null, view.turn)
    hero.body.rotation.z = 0.079 * view.turn
    hero.body.rotation.x = -0.042 * view.turbo
    wake.update(p, t)
    line.update(v, t)
  }
  return {
    clear,
    wrecked,
    launch,
    update,
    advance(dt, input) {
      return courseRun.advance(dt, input)
    },
    boost() {
      courseRun?.boost()
    },
    ship,
  }
}
