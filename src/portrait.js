import * as T from 'three'
import { heldItem } from './rules.js'
import { createHuman, createWeapon } from './models.js'
import { avatarFace } from './portraitFace.js'
import { Sculpt, ease, group } from './models-mesh.js'

const art = {
  chestplate: [
    '................',
    '..###......###..',
    '.#wws######ssm#.',
    '#wsswb####bmlsm#',
    '#slsswbbbbmmslm#',
    '#lmmswwsssmmlmd#',
    '.##wsllggllms##.',
    '...#ssgyygml#...',
    '...#mlsggsml#...',
    '...#dmmllmmd#...',
    '...#slmddmls#...',
    '...#dssllsmd#...',
    '...#bbgyygbb#...',
    '...#mmmbbmmd#...',
    '....########....',
    '................',
  ],
  offhand: [
    '................',
    '.......kk.......',
    '.....kkssk......',
    '...kkssllskkk...',
    '..kssllllllssk..',
    '..ksllddddllsk..',
    '..ksllddddllmk..',
    '..ksllddddllmk..',
    '...kmlddddlmk...',
    '...kmlddddlmk...',
    '....kmlldlmk....',
    '....kmllmlmk....',
    '.....kmllmk.....',
    '......kmmk......',
    '.......kk.......',
    '................',
  ],
}
const palette = {
  '#': '141328',
  w: 'fffbed',
  s: 'ddeaff',
  l: 'aabfd9',
  m: '627498',
  d: '354162',
  b: '613825',
  g: 'df8a29',
  y: 'ffe55f',
}
const muted = { k: '151326', s: '736f82', l: '514c61', m: '443e55', d: '312e42' }
export function armorSprite(key) {
  const paths = {}
  if (!art[key]) return ''
  const colors = key === 'offhand' ? muted : palette
  art[key].forEach((line, y) => {
    for (let x = 0; x < line.length; x++) {
      const c = line[x]
      if (colors[c]) paths[c] = (paths[c] || '') + 'M' + x + ' ' + y + 'h1v1h-1Z'
    }
  })
  return (
    '<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
    Object.entries(paths)
      .map(([c, d]) => '<path fill="#' + colors[c] + '" d="' + d + '"/>')
      .join('') +
    '</svg>'
  )
}

const iron = 0x8ba2b9,
  bright = 0xc8e1f5,
  steel = 0x435474,
  dark = 0x20293f,
  brass = 0xe7a545
export function cuirass({ spine, sides }) {
  const b = new Sculpt()
  // Segment the abdomen and rivet the breastplate down its centerline.
  b.shape(
    dark,
    [
      [0.026, 0.192, 0.158],
      [0.307, 0.222, 0.173],
      [0.419, 0.282, 0.162],
      [0.521, 0.153, 0.126],
    ],
    10
  )
  for (let i = 0; i < 3; i++) {
    const y = 0.042 + i * 0.078,
      x = 0.191 + 0.016 * i
    b.shape(
      i === 1 ? 0x64799b : iron,
      [
        [y, x, 0.171],
        [y + 0.046, x + 0.012, 0.178],
        [y + 0.075, x + 0.008, 0.159],
      ],
      10
    )
  }
  for (const s of [-1, 1]) {
    b.oval(iron, s * 0.121, 0.361, 0.101, 0.164, 0.15, 0.139, 0.116 * s)
      .oval(bright, s * 0.128, 0.432, 0.139, 0.138, 0.057, 0.104, 0.142 * s)
      .box(steel, s * 0.208, 0.446, 0.183, 0.064, 0.117, 0.057, 0.243, -0.48, 0.077 * s, -0.13 * s)
      .oval(brass, s * 0.207, 0.434, 0.221, 0.019, 0.019, 0.014)
      .oval(brass, s * 0.129, 0.177, 0.148, 0.014, 0.014, 0.014)
      .oval(brass, s * 0.117, 0.098, 0.153, 0.014, 0.014, 0.014)
  }
  b.box(steel, 0, 0.346, 0.228, 0.147, 0.147, 0.042, 0.113, 0, 0, 0.785)
    .box(brass, 0, 0.346, 0.254, 0.108, 0.108, 0.032, 0.147, 0, 0, 0.785)
    .box(0xffeabe, 0, 0.346, 0.278, 0.064, 0.064, 0.015, 0.061, 0, 0, 0.785)
  const parts = [b.build(spine)]
  for (const { arm, s } of sides) {
    const pad = new Sculpt()
    pad
      .shape(
        steel,
        [
          [-0.158, 0.138, 0.16, 0, 0.016 * s],
          [-0.068, 0.143, 0.166, 0, 0.016 * s],
          [0.016, 0.124, 0.151],
        ],
        8
      )
      .oval(iron, 0.019 * s, 0.021, 0, 0.165, 0.13, 0.176)
      .oval(bright, 0.022 * s, 0.111, 0, 0.121, 0.057, 0.136)
      .oval(brass, 0.022 * s, 0.025, 0.169, 0.024, 0.024, 0.019)
    parts.push(pad.build(arm))
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.31 })
  for (const part of parts) part.material = material
  return parts
}

function torch() {
  const root = group()
  const b = new Sculpt()
  b.shard(0x804329, [0, -0.196, 0], [0, 0.412, 0], 0.041, 0.041, 7, 1.43)
  for (let i = 0; i < 4; i++)
    b.oval(i % 2 ? 0x352333 : 0x965122, 0, 0.33 + 0.046 * i, 0, 0.085 + i * 0.009, 0.058, 0.086 + i * 0.009)
  b.build(root)
  const flame = group(root, 0, 0.48, 0)
  const fire = new Sculpt()
  fire
    .shard(0xff5b15, [0, -0.02, 0], [-0.057, 0.391, -0.02], 0.136, 0.117, 6)
    .shard(0xffb724, [0, -0.02, 0.041], [0.074, 0.284, 0.04], 0.116, 0.128, 7)
    .shard(0xffface, [0, -0.017, 0.099], [-0.026, 0.221, 0.133], 0.074, 0.07, 6)
  fire.build(flame).material = new T.MeshBasicMaterial({ vertexColors: true })
  const glow = new T.PointLight(0xff812e, 1, 2.15, 1.8)
  glow.position.set(-0.084, 0.58, 0.059)
  root.add(glow)
  root.userData.animate = (t) => {
    flame.scale.y = 0.95 + 0.121 * Math.sin(15 * t) + 0.053 * Math.cos(31 * t)
    flame.rotation.z = 0.144 * Math.sin(11 * t)
    glow.intensity = 1.22 * flame.scale.y
  }
  return root
}

function createPortrait() {
  const renderer = new T.WebGLRenderer({ alpha: false, antialias: true, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000)
  const canvas = renderer.domElement
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y'
  canvas.setAttribute('aria-label', 'Tap to make a face')
  canvas.title = 'Tap to make a face'
  canvas.style.cursor = 'pointer'
  let clickedAt = -Infinity
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'button')
  canvas.onclick = () => {
    clickedAt = performance.now() * 0.001
  }
  canvas.onkeydown = (event) => {
    if (event.key === 'Enter' || event.code === 'Space') {
      event.preventDefault()
      if (!event.repeat) canvas.click()
    }
  }
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12)
  camera.position.set(0, 1.29, 6)
  camera.lookAt(0, 0.909, 0)
  const key = new T.DirectionalLight(0xffead0, 2.43),
    rim = new T.DirectionalLight(0x92dbff, 3.8)
  key.position.set(-3, 5, 5)
  rim.position.set(3.6, 3.6, -3)
  scene.add(new T.HemisphereLight(0xfff1e0, 0x91769a, 1.79), key, rim)
  let rig
  const hero = createHuman(3, (r) => (rig = r))
  hero.scale.set(1, 1, 1)
  scene.add(hero)
  const armor = cuirass(rig)
  const spare = group(rig.sides[1].elbow, 0, -0.398, 0.012)
  const hands = [rig.grip, spare].map((anchor) => ({ anchor, cache: new Map() }))
  // A portrait has a separate WebGL context. Clone the cached game resources
  // once per item so closing the inventory cannot dispose gameplay materials.
  function detachAssets(object) {
    object.traverse((o) => {
      if (o.geometry) o.geometry = o.geometry.clone()
      if (o.material) o.material = o.material.clone()
    })
  }
  const skin = rig.figure.geometry.clone()
  const dressed = rig.armored
  const makeFace = avatarFace(rig, skin, dressed)
  let costume = skin
  rig.figure.geometry = skin
  for (const hand of hands) {
    hand.set = (kind) => {
      if (kind === hand.kind) return
      hand.kind = kind
      hand.anchor.clear()
      hand.item = null
      if (!kind || kind === 'hand') return
      if (!hand.cache.has(kind)) {
        const item = kind === 'torch' ? torch() : createWeapon(kind)
        detachAssets(item)
        const scale = kind === 'spear' ? 0.66 : kind === 'rock' ? 0.71 : kind === 'torch' ? 0.935 : 0.806
        item.scale.setScalar(scale)
        hand.cache.set(kind, item)
      }
      hand.item = hand.cache.get(kind)
      hand.anchor.add(hand.item)
    }
  }
  function equip(player) {
    costume = player.armor ? dressed : skin
    for (const piece of armor) piece.visible = !!player.armor
    hands[0].set(heldItem(player))
    hands[1].set(player.offhand)
  }
  const focus = new T.Vector3()
  const q = new T.Quaternion(),
    euler = new T.Euler()
  let aimX = 0,
    aimY = 0,
    lookX = 0,
    lookY = 0,
    width = 0,
    height = 0
  // Look toward nearby slots and recipes. Once the player taps the
  // character, reset the gaze so the wink faces the viewer directly.
  function follow(event) {
    if (!canvas.isConnected || event.pointerType === 'touch') return
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    aimX = 0.44 * Math.tanh(1.76 * ((event.clientX - rect.left) / rect.width - 0.5))
    aimY = 0.385 * Math.tanh(2 * ((event.clientY - rect.top) / rect.height - 0.5))
  }
  window.addEventListener('pointermove', follow, { passive: true })
  canvas.onpointercancel = () => {
    aimX = aimY = 0
  }
  function draw(t) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    if (w !== width || h !== height) {
      width = w
      height = h
      const aspect = w / h,
        extent = Math.max(1.224, 0.811 / aspect)
      Object.assign(camera, { left: -extent * aspect, right: extent * aspect, top: extent, bottom: -extent })
      camera.updateProjectionMatrix()
      const ratio = Math.min(2, window.devicePixelRatio || 1, 600 / Math.max(w, h))
      renderer.setSize(Math.ceil(w * ratio), Math.ceil(h * ratio), false)
    }
    const age = t - clickedAt
    const zoom = ease(age, 0, 0.213) * ease(age, 1.581, 1.264)
    const wink = ease(age, 0.101, 0.258) * ease(age, 1.263, 0.986)
    const anticipation = 0.148 * ease(age, 0.062, 0.16) * ease(age, 0.385, 0.182)
    camera.zoom = 1 + 0.871 * zoom + anticipation
    lookX += 0.217 * (aimX * (1 - zoom) - lookX)
    lookY += 0.217 * (aimY * (1 - zoom) - lookY)
    camera.updateProjectionMatrix()
    const breath = Math.sin(2.67 * t)
    hero.userData.animate(t)
    rig.figure.geometry = costume
    hero.rotation.y = 0.105 + 0.074 * Math.sin(t * 0.95) + lookX * 0.376
    rig.head.rotation.set(
      -0.043 + 0.023 * breath + lookY * 0.319,
      -0.136 + 0.108 * Math.sin(t * 1.447) + lookX * 0.334,
      -0.031 * breath
    )
    makeFace(t, lookX, lookY, wink)
    rig.spine.rotation.set(0.035 + 0.027 * breath, 0.051 * Math.sin(t * 1.39), -0.044)
    for (let i = 0; i < 2; i++) {
      const { s, arm, elbow } = rig.sides[i],
        { kind, item, anchor } = hands[i]
      const raise = !!item
      arm.rotation.set(-0.065 + 0.061 * breath, 0, s * (0.14 + 0.012 * breath))
      elbow.rotation.set(raise ? -0.968 + 0.065 * breath : -0.239 + 0.062 * breath, 0, -s * 0.061)
      if (!item) continue
      const blade = kind.endsWith('Sword') || kind === 'sword',
        bow = kind.toLowerCase().endsWith('bow')
      const tilt = kind === 'torch' ? 0.012 : kind === 'rock' ? 0.3 : kind === 'spear' ? 0.189 : 0.279
      const twist = bow ? -0.81 : blade ? -0.73 : -0.84
      const lean = kind === 'rock' ? 0.124 : bow ? 0.166 : 0.117
      anchor.getWorldQuaternion(q).invert()
      item.quaternion.setFromEuler(euler.set(tilt + 0.035 * breath, twist, -s * lean)).premultiply(q)
      item.userData.animate?.(t, 0, true)
    }
    // Follow the actual bobbing skull during the gag, keeping the tongue,
    // sides of the head and raised brow clear of the portrait's boundary.
    rig.head.localToWorld(focus.set(0, 0.281, 0.101))
    camera.position.x = focus.x * zoom
    camera.position.y = 1.457 + (focus.y - 1.063 - 0.06 * focus.z) * zoom
    renderer.render(scene, camera)
  }
  function dispose() {
    window.removeEventListener('pointermove', follow)
    for (const hand of hands) for (const item of hand.cache.values()) scene.add(item)
    const seen = new Set([skin, dressed])
    scene.traverse((o) => {
      if (o.geometry) seen.add(o.geometry)
      if (o.material) seen.add(o.material)
      if (o.isInstancedMesh) seen.add(o)
    })
    for (const asset of seen) asset.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
  return { canvas, draw, equip, dispose }
}

// Replacing the inventory markup moves the same canvas into its new host.
// The next frame after closing releases the context and stops the loop.
let portrait,
  frame = 0,
  last = 0
function animate(now) {
  if (!portrait.canvas.isConnected) {
    portrait.dispose()
    portrait = null
    frame = 0
    return
  }
  if (now - last >= 1000 / 30) {
    portrait.draw(now * 0.001)
    last = now
  }
  frame = requestAnimationFrame(animate)
}

export function showPortrait(container, player) {
  if (!container) return
  if (!portrait) portrait = createPortrait()
  container.replaceChildren(portrait.canvas)
  portrait.equip(player)
  portrait.draw(performance.now() * 0.001)
  if (!frame) frame = requestAnimationFrame(animate)
}
