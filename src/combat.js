import { giantBanana } from './combatBanana.js'
import { createImpacts, createAura } from './combatImpacts.js'
import * as T from 'three'
import { createDebris } from './combatDebris.js'
import { createTrails } from './combatTrails.js'
import { createBattle } from './combatSim.js'
import { createGorilla, createHuman, createShark, createWeapon } from './models.js'

const TAU = Math.PI * 2
const up = new T.Vector3(0, 1, 0)
const scarlet = new T.Color(0xff243d),
  amber = new T.Color(0xffb51b)
const white = new T.Color(0xfff5b2),
  black = new T.Color(0x1d1242)
const aqua = new T.Color(0x64f5ff),
  lemon = new T.Color(0xffee23)

// One dynamic draw for terrain-following warning lines, shadows and shockwaves.
function createDecals(root, world) {
  const size = 49152
  const geo = new T.BufferGeometry()
  const xyz = new T.BufferAttribute(new Float32Array(size * 3), 3).setUsage(T.DynamicDrawUsage)
  const rgba = new T.BufferAttribute(new Float32Array(size * 4), 4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', xyz)
  geo.setAttribute('color', rgba)
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  root.add(mesh)
  let count = 0
  function point(x, z, h, c, o) {
    xyz.setXYZ(count, x, Math.max(0, world.height(x, z)) + h, z)
    rgba.setXYZW(count, c.r, c.g, c.b, o)
    count++
  }
  function arc(a, r, w, c, opacity, segments, y = 0.13, start = 0, len = TAU, dash = false, rise = 0) {
    const inner = Math.max(0, r - w)
    let dx = Math.sin(start),
      dz = Math.cos(start)
    for (let i = 1; i <= segments; i++) {
      const ang = start + (len * (i - (dash ? 0.25 : 0))) / segments
      const nx = Math.sin(ang),
        nz = Math.cos(ang)
      point(a.x + dx * inner, a.z + dz * inner, y + rise, c, opacity)
      point(a.x + dx * r, a.z + dz * r, y, c, opacity)
      point(a.x + nx * r, a.z + nz * r, y, c, opacity)
      if (inner > 0) {
        point(a.x + dx * inner, a.z + dz * inner, y + rise, c, opacity)
        point(a.x + nx * r, a.z + nz * r, y, c, opacity)
        point(a.x + nx * inner, a.z + nz * inner, y + rise, c, opacity)
      }
      const next = start + (len * i) / segments
      dx = dash ? Math.sin(next) : nx
      dz = dash ? Math.cos(next) : nz
    }
  }
  function lane(w, p) {
    const dx = Math.cos(w.yaw) * w.radius,
      dz = -Math.sin(w.yaw) * w.radius
    for (const side of [1, -1]) {
      const n = side * 0.93
      for (let i = 0; i < 16; i++) {
        const t = i / 16,
          u = (i + 0.75) / 16
        const x = w.fromX + (w.x - w.fromX) * t,
          z = w.fromZ + (w.z - w.fromZ) * t
        const xx = w.fromX + (w.x - w.fromX) * u,
          zz = w.fromZ + (w.z - w.fromZ) * u
        const c = t < p ? amber : scarlet
        point(x + dx * side, z + dz * side, 0.15, c, 0.95)
        point(x + dx * n, z + dz * n, 0.15, c, 0.95)
        point(xx + dx * side, zz + dz * side, 0.15, c, 0.95)
        point(x + dx * n, z + dz * n, 0.15, c, 0.95)
        point(xx + dx * n, zz + dz * n, 0.15, c, 0.95)
        point(xx + dx * side, zz + dz * side, 0.15, c, 0.95)
      }
    }
  }
  function warning(a, t) {
    const w = a.telegraph
    if (!w) return
    const p = 1 - w.left / w.duration
    const r = w.radius
    const sector = w.type === 'swipe'
    const start = sector ? w.yaw - 1.84 : -t * 0.35
    const len = sector ? 3.68 : TAU
    if (w.type === 'charge') lane(w, p)
    const y = w.type === 'bite' ? 0.19 : 0.13
    const c = w.reveal ? amber : w.type === 'bite' ? aqua : scarlet
    arc(w, r, 0.22 * Math.sqrt(w.size), c, 0.93, 80, y, start, len)
    arc(w, r - 0.26, 0.12, white, 0.8, 32, y, start, len, true)
    arc(w, r * p, 0.18, amber, 0.85, 48, y, start, len)
    arc(w, r, 0.75, c, 0.19 + 0.13 * Math.cos(t * 16), 48, y, start, len)
    if (w.type === 'banana') {
      arc(w, r, r, scarlet, 0.22, 48, 0.16)
      arc(w, r, 0.56, lemon, 0.99, 24, 0.2, t * 1.3, TAU, true)
      arc(w, r * (1 - p), 0.29, white, 0.98, 32, 0.25)
      // Twin gold chevrons point toward the viable side of the course.
      const dx = -Math.cos(w.heading) * w.dodge,
        dz = Math.sin(w.heading) * w.dodge
      for (let i = 0; i < 2; i++) {
        const push = ((t * 3) % 1) + i * 1.9
        const x = w.x + push * dx,
          z = w.z + push * dz
        for (const side of [-1, 1]) {
          point(x + dx * 1.55, z + dz * 1.55, 0.3, lemon, 1)
          point(x + side * dz * 1.64, z - side * dx * 1.64, 0.3, lemon, 1)
          point(x + dx * 0.39, z + dz * 0.39, 0.3, lemon, 1)
        }
      }
    }
    if (w.type === 'jump') {
      const ring = Math.min(r * 0.85, 4.5 * w.size) + Math.sin(t * 18) * 0.41
      arc(w, ring, ring, black, 0.42, 36, y)
      arc(w, ring, 0.41, c, 0.92, 36, y + 0.05)
      arc(w, ring + 1, 0.28, amber, 0.94, 18, y + 0.14, t, TAU, true)
    }
    if (w.type === 'jump' || w.type === 'boulder' || w.type === 'bite') {
      arc(w, 0.92, 0.22, c, 1, 16, y)
      arc(w, 0.29, 0.29, white, 0.9, 12, y)
    }
  }
  function paint(b, t, player, demo) {
    count = 0
    for (const h of b.humans)
      if (h.hp > 0 && h.mesh.visible && h.y > 0.01) {
        arc(h, 0.53, 0.53, black, 0.29, 8, 0.045)
      }
    const gorilla = b.boss
    const size = gorilla.size
    if (gorilla.hp > 0) {
      arc(gorilla, 3.45 * size, 3.45 * size, black, 0.28, 18, 0.09)
      warning(gorilla, t)
    }
    if (gorilla.raging) {
      arc(gorilla, 4.53 * size, 0.47 * Math.sqrt(size), scarlet, 0.84, 22, 0.18, -t * 1.7, TAU, true, 0.22)
      arc(gorilla, 5.68 * size, 0.15 * Math.sqrt(size), amber, 0.72, 28, 0.23, t * 2, TAU, true, 0.31)
    }
    for (const s of b.sharks) warning(s, t)
    for (const w of b.waves) {
      const fade = Math.min(1, 4 * (1 - w.r / w.radius))
      const energy = w.raging ? scarlet : amber
      const amplitude = w.raging ? 1.34 : 1
      arc(w, w.r, 2.1, energy, 0.24 * fade, 124, 0.14, 0, TAU, false, 1.78 * amplitude)
      arc(w, w.r, 0.76, energy, 0.82 * fade, 124, 0.16, 0, TAU, false, 0.72 * amplitude)
      arc(w, w.r, 0.42, white, fade, 124, 0.38, 0, TAU, false, 0.17)
      arc(w, w.r, 1.1, energy, 0.64 * fade, 86, 1.12 * amplitude, t, TAU, true, 0.24)
      if (w.r > 3) arc(w, w.r - 2.24, 0.55, energy, 0.36 * fade, 94, 0.52, -t, TAU, true, 0.43)
      arc(w, w.r, 0.2, white, fade, 68, 0.2)
      arc(w, w.r, 0.8, amber, 0.48 * fade, 40, 0.48, t, TAU, true, 0.58)
      if (w.r > 1) arc(w, w.r - 1, 0.28, white, 0.67 * fade, 40, 0.18, t, TAU, true)
    }
    if (!demo && !player.boat && player.y > 0) arc(player, 0.4, 0.4, black, 0.28, 10, 0.06)
    geo.setDrawRange(0, count)
    for (const attr of [xyz, rgba]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, count * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  return paint
}

export function createCombat(scene, world, player, seed, events) {
  const root = new T.Group()
  root.name = 'Contestants & wildlife'
  scene.add(root)
  const paint = createDecals(root, world)
  const trails = createTrails(root, seed, world)
  const impacts = createImpacts(root, world, seed)
  const aura = createAura(root)
  const debris = createDebris(root, world, seed)
  const battle = createBattle(world, player, seed, {
    ...events,
    impact(x, y, z, radius, kind) {
      debris.burst(x, y, z, radius, kind)
      events.impact?.(x, y, z, radius, kind)
    },
    work(h, kind, target) {
      const eye = events.view || player
      if ((eye.x - target.x) ** 2 + (eye.z - target.z) ** 2 > 36 ** 2) return
      trails.work(h, kind, target)
      events.work?.(h, kind, target)
    },
    timber: trails.timber,
    splashdown: trails.splashdown,
    blood: impacts.blood,
    heal: impacts.heal,
  })
  const { boss, humans, sharks } = battle
  boss.mesh = createGorilla()
  const baseSize = boss.mesh.scale.x
  // Share a second material for the brief red hit cue. Each skeleton
  // switches independently so matching outfits never flash together.
  const hurt = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    color: 0xff5555,
    emissive: 0xd12629,
  })
  for (const [i, h] of humans.entries()) {
    h.mesh = createHuman(i)
    h.figure = h.mesh.children.find((o) => o.isSkinnedMesh)
    h.normalMaterial = h.figure.material
    h.mesh.userData.equip(h.weapon)
    h.equipped = h.weapon
  }
  for (const shark of sharks) shark.mesh = createShark()
  const actors = [boss, ...humans, ...sharks]
  for (const a of actors) root.add(a.mesh)
  const spears = [],
    arrows = []
  const v = new T.Vector3()
  const grip = boss.mesh.getObjectByName('throwGrip')
  const release = new T.Vector3()
  const boulder = new T.Mesh(
    new T.DodecahedronGeometry(1.67, 0),
    new T.MeshLambertMaterial({ color: 0x736466, flatShading: true })
  )
  boulder.scale.y = 0.87
  const banana = giantBanana()
  root.add(boulder, banana)
  function drawShots(t, dt) {
    let count = 0,
      arrowCount = 0
    for (const shot of battle.shots) {
      const pool = shot.arrow ? arrows : spears
      const index = shot.arrow ? arrowCount++ : count++
      if (!pool[index]) {
        const mesh = createWeapon(shot.arrow ? 'arrow' : 'spear')
        pool.push(mesh)
        root.add(mesh)
      }
      const mesh = pool[index]
      mesh.visible = shot.returnAt === undefined || shot.age - shot.returnAt < 0.36
      mesh.position.set(shot.x, shot.y, shot.z)
      if (shot.returnAt === undefined) v.set(shot.vx, shot.vy, shot.vz)
      else v.set(player.x - shot.x, player.y + 1.25 - shot.y, player.z - shot.z)
      mesh.quaternion.setFromUnitVectors(up, v.normalize())
    }
    for (; count < spears.length; count++) spears[count].visible = false
    for (; arrowCount < arrows.length; arrowCount++) arrows[arrowCount].visible = false
    const w = boss.telegraph
    boulder.visible = w?.type === 'boulder'
    banana.visible = w?.type === 'banana'
    if (boulder.visible || banana.visible) {
      const scale = Math.sqrt(w.size)
      boulder.scale.set(scale, 0.87 * scale, scale)
      const p = Math.max(0, (1 - w.left / w.duration - 0.32) / 0.68)
      if (!w.released) {
        if (grip) grip.localToWorld(release.set(-0.3, -0.55, 0.74))
        else release.set(w.fromX, w.fromY + 5, w.fromZ)
        w.released = p > 0
      }
      if (banana.visible) {
        const dx = Math.sin(w.heading),
          dz = Math.cos(w.heading)
        const arc = Math.min(1, p / 0.6),
          skip = Math.max(0, (p - 0.6) / 0.4)
        // Skip once in front of the pilot, then spin down onto the fixed
        // impact marker. The second arc stays below the camera horizon.
        v.set(w.x + dx * 9, w.y + 1.1, w.z + dz * 9)
        banana.position
          .copy(release)
          .lerp(v, arc)
          .lerp(v.set(w.x, w.y, w.z), skip)
        banana.position.y += 4 * w.apex * arc * (1 - arc) + 28 * skip * (1 - skip)
        banana.rotation.set(0.1 * Math.sin(t * 5), w.heading, Math.PI * (4 * p - 0.16), 'YXZ')
        if (p > 0) trails.peel(banana.position, dt)
        if (skip > 0 && !w.skipped) {
          trails.splashdown({ x: w.x + dx * 9, y: w.y, z: w.z + dz * 9 })
          w.skipped = true
        }
        return
      }
      boulder.position.copy(release).lerp(v.set(w.x, w.y, w.z), p)
      boulder.position.y += (w.apex ? 4 * w.apex : 44) * p * (1 - p)
      boulder.rotation.set(t * 7, t * 3, 0)
      boulder.material.emissive.setHex(w.raging ? 0x51210a : 0)
      if (w.raging && p > 0) trails.cinders(boulder.position, dt)
    }
  }

  const simulate = battle.update
  let time = 0
  function update(dt, t = time + dt) {
    time = t
    simulate(dt)
    boss.mesh.scale.setScalar(baseSize * boss.size)
    const eye = events.view || (events.demo ? boss : player)
    for (const a of actors) {
      const mesh = a.mesh
      const far = (eye.x - a.x) ** 2 + (eye.z - a.z) ** 2
      mesh.visible = a === boss || (a.death < 3 && (events.demo || far < 112 * 112))
      if (!mesh.visible) continue
      mesh.position.set(a.x, a.y, a.z)
      mesh.rotation.y = a.yaw
      const distance = Math.sqrt(far + (eye.y - a.y) ** 2)
      const shadow = a === boss || distance < 32
      if (a.shadow !== shadow) {
        a.shadow = shadow
        mesh.traverse((o) => {
          if (o.isMesh) o.castShadow = shadow
        })
      }
      if (a.kind === 'human') a.figure.material = a.hitFlash > 0 ? hurt : a.normalMaterial
      if (a.kind === 'human' && a.equipped !== a.weapon) {
        mesh.userData.equip(a.weapon)
        a.equipped = a.weapon
      }
      mesh.userData.animate(t + (a.offset || 0), a.action, a.phase, a.speed, distance, a)
    }
    drawShots(t, dt)
    paint(battle, t, player, events.demo)
    trails.tick(dt, battle, player, events.demo)
    impacts.tick(dt)
    debris.tick(dt)
    aura(boss, t)
  }

  function dispose() {
    root.removeFromParent()
    const seen = new Set([hurt, ...humans.map((h) => h.normalMaterial)])
    root.traverse((o) => {
      if (o.geometry) seen.add(o.geometry)
      if (o.isInstancedMesh) seen.add(o)
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach((m) => seen.add(m))
        else seen.add(o.material)
      }
    })
    for (const asset of seen) asset.dispose()
  }
  update(0, 0)
  return Object.assign(battle, { update, dispose })
}
