import { fleet } from './sea.js'
import { createCutaway, makeHero } from './cutaway.js'
import { createSpare } from './spare.js'
import { fractures } from './fractures.js'
import * as T from 'three'
import { createWorld } from './world.js'
import { createCombat } from './combat.js'
import { createHands } from './models.js'
import { createFinale } from './finale.js'
import { makeTorch, effects } from './effects.js'

const { sin, cos, PI, max, min, abs } = Math
const mix = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp,
  smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b)
const skyNight = new T.Color(0x8aa9ff),
  skyDay = new T.Color(0xfff7e3),
  warm = new T.Color(0xff9461)
const groundNight = new T.Color(0x483b80),
  groundDay = new T.Color(0xe3b895)
const moon = new T.Color(0x85adff),
  sun = new T.Color(0xfff6de),
  gold = new T.Color(0xff873c)
const up = new T.Vector3(0, 1, 0),
  side = new T.Vector3(),
  focus = new T.Vector3()
export function createEngine(canvas, settings) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    alpha: false,
  })
  renderer.autoClear = false
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    fg = new T.Scene()
  const camera = new T.PerspectiveCamera(72, 1, 0.055, 650)
  camera.rotation.order = 'YXZ'
  const handCamera = new T.PerspectiveCamera(72, 1, 0.01, 8)
  const spare = createSpare()
  const hands = createHands(),
    torch = makeTorch()
  const lamp = new T.PointLight(0xff9d3e, 0, 19, 1.45)
  const sunLight = new T.DirectionalLight(),
    hemi = new T.HemisphereLight()
  const rim = new T.DirectionalLight(0xffc785, 1.3)
  const handSky = new T.HemisphereLight(0xffffff, 0xc39b8c, 1.8)
  const handSun = new T.DirectionalLight(0xffedc0, 2.25)
  handSun.position.set(-3, 4, 1)
  hands.position.set(0.046, -0.04, -0.065)
  fg.add(spare, hands, torch, handSky, handSun)
  scene.add(lamp, sunLight, sunLight.target, hemi, rim, rim.target)
  const shadow = sunLight.shadow
  Object.assign(shadow.camera, { left: -31, right: 31, bottom: -31, top: 31, near: 1, far: 172 })
  shadow.camera.updateProjectionMatrix()
  shadow.bias = -0.00035
  shadow.normalBias = 0.047
  shadow.radius = 1.7
  let dynamic = 1,
    frameCount = 0,
    measured = 0,
    previousView = null
  function resize() {
    const w = innerWidth,
      h = innerHeight,
      ratio = w / h
    const scale =
      settings.quality === 'Auto'
        ? dynamic
        : settings.quality === 'Low'
          ? 0.68
          : settings.quality === 'High'
            ? 1.5
            : 1
    renderer.setPixelRatio(Math.min(devicePixelRatio, scale, Math.sqrt(3700000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = handCamera.aspect = ratio
    camera.updateProjectionMatrix()
    handCamera.updateProjectionMatrix()
    spare.scale.x = hands.scale.x = torch.scale.x = min(1, ratio / 0.97)
    const res = settings.quality === 'High' ? 2048 : settings.quality === 'Low' ? 512 : 1024
    if (shadow.mapSize.x !== res) {
      shadow.map?.dispose()
      shadow.map = null
      shadow.mapSize.set(res, res)
    }
    renderer.shadowMap.enabled = sunLight.castShadow = settings.shadows
    // Resizing clears WebGL, including the frozen frame behind a paused menu.
    if (previousView !== null) draw(previousView)
  }
  resize()
  window.addEventListener('resize', resize)
  function adjust(dt) {
    if (settings.quality !== 'Auto' || dt > 0.25 || !dt) return
    measured += dt
    frameCount++
    if (measured > 2.5) {
      const fps = frameCount / measured
      const next = clamp(
        dynamic + (fps < 38 ? -0.125 : fps > 55 ? 0.125 : 0),
        0.625,
        min(1.25, devicePixelRatio)
      )
      if (next !== dynamic) {
        dynamic = next
        resize()
      }
      frameCount = measured = 0
    }
  }
  const cracks = fractures(scene)
  const fx = effects(scene),
    finale = createFinale(scene)
  const hero = makeHero(scene),
    cutaway = createCutaway(scene, camera, fx, hero, settings)
  const sea = fleet(scene, camera, hero, settings)
  let world,
    battle,
    seed,
    elapsed = 0,
    player,
    orbit = 0
  const center = new T.Vector3()
  let firstAngle = 0
  function level(next, force = false) {
    battle?.dispose()
    fx.clear()
    cutaway.clear()
    cracks.clear()
    finale.clear()
    sea.clear()
    if (!world || next !== seed || force) {
      world?.dispose()
      seed = next
      world = createWorld(scene, seed)
    }
  }
  function preview(next, force = false) {
    level(next, force)
    player = { x: 0, y: 0, z: 47, hp: 100, boat: false }
    battle = createCombat(scene, world, player, seed, {
      demo: true,
      view: camera.position,
      fx: fx.burst,
      kill() {},
      damage() {},
    })
    const b = battle.boss
    center.set(b.x, b.y, b.z)
    firstAngle = b.yaw
    elapsed = orbit = 0
  }
  function start(next, p, events, force) {
    level(next, force)
    player = p
    Object.assign(p, world.spawn)
    p.y = world.height(p.x, p.z)
    sea.wrecked(world.wreck, p, seed)
    battle = createCombat(scene, world, p, seed, { ...events, view: camera.position })
    return { battle, world, fx, camera, hands, sea, cracks, cutaway, hero, scene }
  }
  function environment(dt, t, phase, hasTorch = false, demo = false) {
    const daylight = smooth(-0.48, 0.48, -cos(phase * 2 * PI))
    const warmth = 1 - abs(2 * daylight - 1)
    world.update(dt, t, daylight, camera.position, phase)
    const sunDir = daylight < 0.36 ? world.moonDirection : world.sunDirection
    hemi.color
      .copy(skyNight)
      .lerp(skyDay, daylight)
      .lerp(warm, 0.2 * warmth)
    hemi.groundColor.copy(groundNight).lerp(groundDay, daylight)
    hemi.intensity = 0.46 + daylight * 1.25
    sunLight.color.copy(moon).lerp(sun, daylight).lerp(gold, warmth)
    sunLight.intensity = 0.65 + daylight * 1.74
    sunLight.target.position.copy(camera.position)
    sunLight.position.set(-45, 64, 29)
    if (sunDir) {
      sunLight.position.copy(sunDir)
      sunLight.position.y = max(0.22, sunLight.position.y)
      sunLight.position.normalize().multiplyScalar(85)
    }
    sunLight.position.add(camera.position)
    rim.target.position.copy(camera.position)
    camera.getWorldDirection(rim.position)
    rim.position.y = 0.65
    rim.position.x += 0.52
    rim.position.add(camera.position)
    rim.intensity = demo ? 1.85 : 0.22 + 0.27 * daylight
    rim.color.copy(moon).lerp(gold, daylight)
    if (!demo) {
      const flicker = 0.93 + 0.07 * sin(t * 33) + 0.045 * cos(t * 16)
      spare.userData.update(t, player)
      torch.visible = hasTorch
      if (player.offhand === 'torch') {
        torch.visible = true
        torch.userData.advance(t, player.speed)
        torch.userData.lit(hasTorch)
      }
      lamp.position.set(-0.48, 0.15, -0.87).applyQuaternion(camera.quaternion).add(camera.position)
      lamp.intensity = hasTorch ? 17 * flicker : 0
      handSky.intensity = 0.62 + daylight * 1.3
      handSky.color.copy(hemi.color)
      handSun.color.copy(hasTorch ? warm : sunLight.color)
      handSun.intensity = hasTorch ? 2.9 * flicker : sunLight.intensity
      const boss = battle.boss
      if (player.boat) {
        world.clearSight(camera.position, { x: player.x, z: player.z, y: player.y - 2 })
        lamp.position.set(player.x, 4, player.z)
        lamp.intensity = 26 * (1 - daylight)
      }
      const reveal = player.boat
        ? 1
        : boss.telegraph?.reveal
          ? 1
          : boss.sightTime != null
            ? 1 - smooth(3, 7, t - boss.sightTime)
            : 0
      scene.fog.density = 0.0039 + (1 - daylight) ** 3 * (hasTorch ? 0.027 : 0.057) * (1 - reveal * 0.89)
      if (reveal > 0.2 && !boss.engaged && !player.boat)
        world.clearSight(camera.position, {
          x: boss.x + Math.sin(boss.yaw) * 3 * (boss.size || 1),
          y: boss.y + 5.4 * (boss.size || 1) - 4.85,
          z: boss.z + Math.cos(boss.yaw) * 3 * (boss.size || 1),
        })
    } else {
      lamp.intensity = 0
      scene.fog.density = 0.0041
    }
    fx.update(dt)
    return daylight
  }
  function draw(foreground = true) {
    previousView = foreground
    renderer.clear()
    renderer.render(scene, camera)
    if (foreground) {
      renderer.clearDepth()
      renderer.render(fg, handCamera)
    }
  }
  function spectator(dt) {
    // Glide between a low close-up, an overhead orbit and an island establishing shot.
    // Use lens shift rather than yaw to keep the giant clear of the title.
    elapsed += dt
    const rate = 0.39 + 0.54 * smooth(0, 8, elapsed)
    orbit += dt * rate
    battle.update(dt * rate, orbit)
    const b = battle.boss
    if (orbit > 66 || b.hp <= 0) {
      preview(seed)
      return spectator(0)
    }
    const t = elapsed % 44,
      portrait = camera.aspect < 1
    const wide = smooth(3, 13, t) * (1 - smooth(31, 43, t))
    const aerial = smooth(13, 23, t) * (1 - smooth(24, 32, t))
    const theta = firstAngle + 0.22 - elapsed * 0.151
    const size = b.size || 1
    const radius = (portrait ? 18 : 14.85) * size + wide * 7 + aerial * 59
    const x = sin(theta),
      z = cos(theta)
    const jump = Math.max(0, b.y - world.height(b.x, b.z))
    center.lerp(focus.set(b.x, b.y - jump * 0.36, b.z), 1 - Math.exp(-dt * 8))
    const floor = world.height(center.x, center.z) + jump * 0.29
    const high = mix(4.65, 9.3, wide) * size + aerial * 34
    // Keep the camera and the segment to the subject above the new ridges.
    let py = floor + high
    for (let d = radius; d > radius * 0.18; d -= 1.6) {
      const terrain = world.height(center.x + x * d, center.z + z * d) + 2.65
      const eye = center.y + 4.1 * size
      py = max(py, eye + ((terrain - eye) * radius) / d)
    }
    const safe = world.height(center.x + x * radius, center.z + z * radius) + 2.1
    camera.position.set(
      center.x + x * radius,
      elapsed === dt
        ? py
        : max(safe, mix(camera.position.y, py, 1 - Math.exp(-dt * (py > camera.position.y ? 8 : 3)))),
      center.z + z * radius
    )
    const fov = portrait ? 68 : 52 + wide * 4
    camera.fov = fov
    camera.updateProjectionMatrix()
    focus.copy(center)
    focus.y += (portrait ? 4.8 : 4.85) * size + aerial * 3
    side.subVectors(focus, camera.position).cross(up).normalize()
    if (!portrait)
      focus.addScaledVector(
        side,
        -0.405 * min(camera.aspect, 2.15) * Math.tan((PI * fov) / 360) * camera.position.distanceTo(focus)
      )
    camera.lookAt(focus)
    environment(dt, elapsed, 0.676 + 0.028 * sin(elapsed * 0.12) - 0.14 * aerial, false, true)
    world.clearSight(camera.position, b)
    scene.fog.density -= 0.0014 * aerial
    draw(false)
  }
  let shotAngle = 0,
    previousShot = -1
  function briefing(dt, shot, t) {
    orbit += dt * 0.45
    battle.update(dt * 0.45, orbit)
    const b = battle.boss,
      v = world.volcano
    camera.fov = 58
    camera.updateProjectionMatrix()
    if (shot === 0) {
      const angle = Math.atan2(world.spawn.x, world.spawn.z) + t * 0.11 - 0.56
      camera.position.set(sin(angle) * 185, 106 - t * 5, cos(angle) * 185)
      camera.lookAt(v.x, 18, 0)
    } else if (shot === 1) {
      if (previousShot !== 1) shotAngle = b.yaw
      const angle = shotAngle + 0.39 - t * 0.13
      const size = b.size || 1
      camera.position.set(b.x + sin(angle) * 17 * size, b.y + 3.7 * size, b.z + cos(angle) * 17 * size)
      camera.position.y = max(camera.position.y, world.height(camera.position.x, camera.position.z) + 2)
      camera.lookAt(b.x, b.y + 3.25 * size, b.z)
    } else {
      const angle = 0.82 - 0.08 * min(4, t)
      camera.position.set(v.x + sin(angle) * 85, v.y + 26, v.z + cos(angle) * 83)
      camera.lookAt(v.x, v.y * 0.72, v.z)
    }
    elapsed += dt
    environment(dt, elapsed, shot === 2 ? 0.714 : 0.37, false, true)
    previousShot = shot
    scene.fog.density = shot === 1 ? 0.005 : 0.00245
    if (shot === 1) world.clearSight(camera.position, b)
    const clouds = scene.getObjectByName('Clouds')
    if (clouds) clouds.visible = shot === 1
    draw(false)
    if (clouds) clouds.visible = true
  }
  return {
    briefing,
    get island() {
      return world
    },
    preview,
    start,
    draw,
    apple: fx.apple,
    finale: finale.update,
    environment,
    spectator,
    resize,
    adjust,
    renderer,
  }
}
