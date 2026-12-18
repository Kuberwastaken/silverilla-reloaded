import * as T from 'three'
import { createShip } from './models-ship.js'
import { Sculpt } from './models-mesh.js'
import { chart, completeness, sailing } from './voyage.js'
const { sin, cos, PI, min, max } = Math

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
  post.build(gate)
  return gate
}
function marker() {
  const b = new Sculpt()
  for (const s of [-1, 1]) {
    const x = s * 4.5
    b.oval(0x34243b, x, 0.08, 0, 0.74, 0.33, 0.74)
      .oval(0xffb838, x, 0.28, 0, 0.54, 0.64, 0.54)
      .box(0x492333, x, 1.51, 0, 0.14, 3.14, 0.14)
      .box(0xfffcaa, x, 3.1, 0, 0.27, 0.28, 0.27)
      .box(0x17c78a, x + 0.62 * s, 2.5, 0, 1.31, 0.97, 0.12)
      .box(0xfdffdb, x + 0.62 * s, 2.5, -0.08, 0.184, 0.7, 0.04)
      .box(0xfdffdb, x + 0.62 * s, 2.5, -0.08, 0.696, 0.185, 0.04)
  }
  const root = new T.Group()
  const flags = b.build(root)
  flags.castShadow = false
  const line = new T.Mesh(new T.BoxGeometry(8.7, 0.035, 0.36), new T.MeshBasicMaterial({ color: 0x46ffd5 }))
  line.position.y = 0.09
  root.add(line)
  return root
}
export function fleet(scene, camera, hero) {
  const ship = createShip(),
    course = new T.Group()
  const finish = finishLine()
  course.add(finish)
  const flags = []
  const markerRoot = marker()
  for (let j = 0; j < 6; j++) {
    flags[j] = markerRoot.clone()
    course.add(flags[j])
  }
  const routeEdges = new T.InstancedMesh(new T.OctahedronGeometry(0.6), new T.MeshBasicMaterial(), 56)
  const matrix = new T.Matrix4(),
    tint = new T.Color()
  routeEdges.frustumCulled = false
  course.add(routeEdges)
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
  const target = new T.Vector3()
  let courseRun
  function clear() {
    ship.visible = course.visible = column.visible = gem.visible = false
    if (hero.body.parent !== scene) scene.add(hero.body)
    hero.body.visible = false
    hero.body.scale.setScalar(1)
    courseRun = null
  }
  clear()
  function wrecked(w, p, seed) {
    clear()
    ship.visible = column.visible = gem.visible = true
    ship.position.set(w.x, w.y, w.z)
    ship.rotation.set(0, w.yaw, 0)
    ship.userData.repair(0)
    ship.userData.reef(0)
    column.position.set(w.x, 24, w.z)
    gem.position.set(w.x, 5, w.z)
    const route = chart(w, seed)
    courseRun = sailing(p, w, route)
    const end = route.sample(route.length)
    finish.position.set(end.x, 0, end.z)
    finish.rotation.y = end.a
    route.gates.forEach((g, i) => {
      const post = flags[i]
      post.position.set(g.x, 0, g.z)
      post.rotation.y = g.a
    })
    let n = 0
    for (let s = 0; s <= 260; s += 10) {
      for (const sign of [-1, 1]) {
        const pt = route.sample(
          s,
          sign * (4 + 8 * T.MathUtils.smoothstep(s, route.coast - 4, route.coast + 18))
        )
        matrix.makeScale(1, 1.8, 1).setPosition(pt.x, 0.11, pt.z)
        routeEdges.setMatrixAt(n, matrix)
        routeEdges.setColorAt(n++, tint.set(s === 260 ? 0x85ff72 : 0xffbd3a))
      }
    }
    routeEdges.count = n
    routeEdges.instanceMatrix.needsUpdate = routeEdges.instanceColor.needsUpdate = true
  }
  function launch() {
    courseRun.launch()
    column.visible = gem.visible = false
    course.visible = true
    ship.userData.repair(1)
    ship.userData.deck.add(hero.body)
    hero.body.position.set(0, 1.4, -1.75)
    hero.body.rotation.set(0, 0, 0)
    hero.body.scale.setScalar(0.95)
    hero.body.visible = true
  }
  function update(p, t) {
    if (!p.boat) {
      const progress = completeness(p)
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
    const a = v.heading
    ship.position.set(p.x, 0, p.z)
    ship.rotation.y = PI + p.yaw
    ship.userData.reef(0.7 * T.MathUtils.smoothstep(v.age, 0.6, 2.7))
    ship.userData.animate(t, p.speed)
    ship.userData.deck.rotation.z -= 0.11 * v.steer
    hero.pose(p, t, null, v.steer)
    flags.forEach((flag, i) => {
      flag.visible = !v.course.gates[i].state
      flag.position.y = 0.06 + 0.073 * sin(3 * t + i)
    })
    // Follow the path instead of snapping the camera on each rudder input.
    const lateral = 3.25 + 2.4 * T.MathUtils.smoothstep(v.age, 2, 6) + v.steer * 0.66
    camera.position.set(
      p.x - 12.4 * sin(a) - cos(a) * lateral,
      8.55 + sin(t * 3) * 0.08,
      p.z - 12.4 * cos(a) + sin(a) * lateral
    )
    const lead = v.course.sample(v.progress + 12)
    target.set(lead.x - cos(a) * v.offset * 0.47, 0.94, lead.z + sin(a) * v.offset * 0.47)
    camera.lookAt(target)
    camera.fov = 65 + v.turbo * 10
    camera.updateProjectionMatrix()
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
