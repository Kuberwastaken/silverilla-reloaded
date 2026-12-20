import * as T from 'three'
import { harvestBurst } from './worldHarvest.js'
import { carveOre, carvePickup, isPickup } from './worldPickups.js'
import { paintedTile, projectUV, randomStream } from './worldTexture.js'

const { sin, cos, PI, hypot } = Math
const tau = 2 * PI

// Build one vertex-painted mesh per species. No geometry or materials per tree.
function shape() {
  const positions = [],
    colors = [],
    color = new T.Color()
  function tri(a, b, c, tint, k = 1) {
    positions.push(...a, ...b, ...c)
    color.set(tint).multiplyScalar(k)
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
  }
  function quad(a, b, c, d, tint, k = 1) {
    tri(a, b, c, tint, k)
    tri(c, d, a, tint, k)
  }
  function block(x, y, z, w, h, d, col) {
    const a = x - w / 2,
      b = x + w / 2,
      c = y - h / 2,
      e = y + h / 2,
      f = z - d / 2,
      g = z + d / 2
    quad([a, e, g], [b, e, g], [b, e, f], [a, e, f], col, 1.07)
    quad([a, c, f], [b, c, f], [b, c, g], [a, c, g], col, 0.74)
    quad([a, c, g], [b, c, g], [b, e, g], [a, e, g], col)
    quad([b, c, f], [a, c, f], [a, e, f], [b, e, f], col, 0.93)
    quad([b, c, g], [b, c, f], [b, e, f], [b, e, g], col)
    quad([a, c, f], [a, c, g], [a, e, g], [a, e, f], col, 0.88)
  }
  // A tapered pole between two points. Used for branches, tusks and trunks.
  function pole(start, end, r1, r2, sides, col, angle = 0, caps = false) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end)
    const n = b.clone().sub(a).normalize()
    const u = new T.Vector3(1, 0, 0)
    if (Math.abs(n.x) > 0.96) u.set(0, 0, 1)
    const v = new T.Vector3().crossVectors(n, u).normalize()
    u.crossVectors(v, n)
    const ring = (p, r, t) =>
      p
        .clone()
        .addScaledVector(u, r * cos(t))
        .addScaledVector(v, r * sin(t))
        .toArray()
    for (let i = 0; i < sides; i++) {
      const t = angle + (i * tau) / sides,
        s = angle + ((i + 1) * tau) / sides
      const pa = ring(a, r1, t),
        pb = ring(a, r1, s),
        pc = ring(b, r2, s),
        pd = ring(b, r2, t)
      quad(pa, pb, pc, pd, col, i % 2 ? 0.88 : 1)
      if (caps) {
        tri(pd, pc, end, col, 1.23)
        tri(pb, pa, start, col, 0.65)
      }
    }
  }
  function gem(x, y, z, rx, ry, rz, col, sides = 6, angle = 0.3) {
    const edge = (t) => [x + rx * cos(t), y + ry * 0.13, z + rz * sin(t)]
    for (let i = 0; i < sides; i++) {
      const a = edge(angle + (i * tau) / sides),
        b = edge(angle + ((i + 1) * tau) / sides)
      tri(b, a, [x, y + ry, z], col, i % 2 ? 1.1 : 1)
      tri(a, b, [x, y - ry, z], col, 0.72)
    }
  }
  // Layered lobes of foliage. Irregular shoulders keep the outer contour
  // broken, while darker undersides give each bough its own pocket of shade.
  function crown(x, y, z, w, h, tint, a, count = 6) {
    const base = [x, y - h * 0.77, z],
      top = [x - 0.16 * w, y + h, z + 0.09 * w]
    function ring(t, rise, scale) {
      const r = w * scale * (1 + 0.13 * sin(t * 3 + a) + 0.08 * cos(t * 7 + z))
      return [x + r * cos(t), y + h * (rise + 0.19 * sin(t * 5 + z)), z + r * sin(t)]
    }
    for (let i = 0; i < count; i++) {
      const t = a + (i * tau) / count,
        u = a + ((i + 1) * tau) / count
      const p = ring(t, -0.36, 1),
        q = ring(u, -0.36, 1)
      const b = ring(u + 0.12, 0.44, 0.89),
        c = ring(t + 0.12, 0.44, 0.89)
      tri(p, q, base, tint, 0.54)
      quad(p, c, b, q, tint, i % 2 ? 0.95 : 0.82)
      tri(c, top, b, tint, 1.35)
    }
  }
  // Folded, toothed fronds. Broad rectangular tips let light through the crown.
  function leaf(x, y, z, angle, length, width, lift, sag, tints, detail) {
    function point(t, w, h = 0) {
      const r = length * t
      return [
        x + cos(angle) * r + sin(angle) * w,
        y + lift * t - sag * t * t + h,
        z + sin(angle) * r - cos(angle) * w,
      ]
    }
    const steps = detail === true ? 6 : detail === false ? 3 : detail
    for (let i = 0; i < steps; i++) {
      const u = i / steps,
        v = (i + 1) / steps
      const w = width * (0.28 + 0.72 * sin((u * 0.94 + 0.1) * PI))
      const end = i === steps - 1 ? 0.09 * width : w * (detail && i % 2 ? 0.74 : 0.96)
      for (const side of [-1, 1]) {
        const a = point(u, 0),
          b = point(v, 0)
        const c = point(v - (detail ? 0.012 : 0), side * end, -0.38 * end)
        const d = point(u + 0.022, side * w, -0.38 * w)
        const tint = tints[side === 1 ? 0 : 1]
        const light = 0.78 + u * 0.48
        if (side === 1) quad(b, a, d, c, tint, light)
        else quad(a, b, c, d, tint, light)
      }
    }
  }
  function geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    projectUV(g)
    return g
  }
  return { tri, quad, block, pole, gem, leaf, crown, geometry }
}

export function fruitGeometry() {
  return carvePickup('apple', shape())
}

function palm() {
  const { pole, gem, leaf, geometry } = shape()
  const path = (t) => [1.4 * t * t * (2.35 - 1.35 * t), t * 6, 0]
  for (let i = 0; i < 11; i++) {
    const radius = 0.39 - i * 0.015
    pole(
      path(i === 0 ? -0.08 : i / 11),
      path((i + 1) / 11),
      radius + (i === 0 ? 0.24 : 0.026),
      radius - 0.02,
      7,
      i % 2 ? 0xb76d39 : 0xc88b50
    )
  }
  gem(1.4, 5.94, 0, 0.58, 0.69, 0.63, 0x855024)
  for (let i = 0; i < 10; i++) {
    const t = (tau * i) / 10
    const colors = i % 2 ? [0x64c839, 0x4da736] : [0x2caa4a, 0x409735]
    leaf(1.4, 6, 0, t, 4.1 + 0.23 * sin(3.4 * i), 0.79, 2.45 + 0.47 * cos(4.3 * i), 4.1, colors, true)
  }
  for (let i = 0; i < 6; i++) {
    const t = (tau * i) / 6 + 0.34
    leaf(
      1.4,
      6.05,
      0,
      t,
      2.62 + 0.32 * sin(4 * i),
      0.57,
      3.37 + 0.27 * cos(i),
      2.02,
      [0x78cf2f, 0xa9e13c],
      true
    )
  }
  for (let i = 0; i < 5; i++) {
    const t = (tau * i) / 5
    gem(
      1.4 + 0.49 * cos(t),
      5.72 + 0.12 * sin(i * 3),
      0.49 * sin(t),
      0.29,
      0.37,
      0.29,
      i % 2 ? 0xab6839 : 0x8f4d25,
      5
    )
  }
  return geometry()
}

function silhouette(type) {
  const { pole, leaf, crown, gem, geometry } = shape()
  if (type === 'palm') {
    pole([0, -0.4, 0], [1.4, 6, 0], 0.44, 0.22, 5, 0xb87841)
    for (let i = 0; i < 7; i++) {
      leaf(1.4, 6, 0, (i * tau) / 7, 4.15, 1.01, 2.45 + 0.47 * cos(4.3 * i), 4.1, [0x55b436, 0x409735], 2)
    }
    for (let i = 0; i < 4; i++)
      leaf(1.4, 6, 0, (i * tau) / 4 + 0.34, 2.62, 0.82, 3.37, 2.02, [0x79cf2e, 0x8ad935], 1)
  } else {
    const dry = type === 'acacia',
      wet = type === 'mangrove'
    const h = dry ? 4 : wet ? 4.6 : 6.8
    const low = dry ? 0xc4c341 : wet ? 0x347f49 : 0x188448
    const high = dry ? 0xe2cc4a : wet ? 0x54ad4b : 0x42b23d
    pole([0, -0.4, 0], [0, h, 0], 0.51, 0.23, 5, 0x76432c)
    for (let i = 0; i < 4; i++) {
      const t = (i * tau) / 4
      gem(
        1.75 * cos(t),
        h + 0.46 * sin(2 * i),
        1.75 * sin(t),
        2.23,
        dry ? 0.82 : 1.87,
        2.29,
        i % 2 ? low : high,
        4,
        t
      )
    }
    if (!dry) crown(0, h + 1.61, 0, 2.39, 1.48, high, 0.6, 5)
  }
  return geometry()
}

function painted(style) {
  return new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    color: new T.Color(1.16, 1.16, 1.21),
    map: paintedTile(style),
  })
}

export function createPalm() {
  const trunk = new T.Mesh(palm(), painted('bark'))
  const group = new T.Group()
  trunk.castShadow = trunk.receiveShadow = true
  group.add(trunk)
  return group
}

function hardwood(style) {
  const { block, pole, gem, leaf, crown, geometry } = shape()
  const mangrove = style === 'mangrove',
    dry = style === 'acacia'
  const bark = mangrove ? 0x5d4230 : dry ? 0x985134 : 0x784432
  const y = dry ? 4 : mangrove ? 4.6 : 6.8
  const green = mangrove
    ? [0x27794f, 0x54ad4b, 0x6ab13a]
    : dry
      ? [0x94ad35, 0xc4c341, 0xe2cc4a]
      : [0x158047, 0x2ca144, 0x63bd2f]
  pole([0, -0.42, 0], [0, y, 0], 0.52, 0.24, 7, bark)
  for (let i = 0; i < 6; i++) {
    const t = (i * tau) / 6,
      x = cos(t),
      z = sin(t)
    if (mangrove) {
      pole([0, 1.8, 0], [x * 0.94, 1, z * 0.94], 0.24, 0.21, 5, bark)
      pole([x * 0.94, 1, z * 0.94], [x * 1.36, -0.3, z * 1.36], 0.21, 0.1, 5, bark)
    } else pole([0, 1.21, 0], [x * 1.17, -0.3, z * 1.17], 0.34, 0.14, 5, bark)
    const r = 2.1 + 0.46 * sin(i * 8),
      h = y + 0.8 * sin(i * 4.4)
    pole([0, y * 0.48, 0], [x * r, h, z * r], 0.25, 0.14, 5, bark)
    const size = 2.76 + 0.44 * cos(i * 2)
    const layer = dry ? 0.87 : 1.82
    crown(x * r, h, z * r, size * 0.67, layer * 0.89, green[i % 2], t)
    crown(x * r * 0.86, h + layer * 0.56, z * r * 0.86, size * 0.5, layer * 0.62, green[1 + (i % 2)], t + 0.4)
    crown(
      x * (r + 1.29),
      h - layer * 0.05,
      z * (r + 1.29),
      size * 0.32,
      layer * 0.47,
      green[i % 3],
      t + 0.6,
      5
    )
    if (!dry)
      for (let j = 0; j < 5; j++) {
        const angle = t + 0.52 * j - 1.08
        const startX = x * r + cos(angle) * size * 0.56,
          startZ = z * r + sin(angle) * size * 0.56
        leaf(
          startX,
          h + sin(j * 3) * 0.54,
          startZ,
          angle,
          0.84 + 0.36 * cos(j * 7),
          0.37,
          0.44,
          0.98 + 0.54 * sin(j * 4 + i),
          [green[(i + j) % 3], green[(i + j + 1) % 3]],
          2
        )
      }
    if (mangrove)
      for (let j = 0; j < 3; j++) {
        const len = 1.5 + sin(3 * i + j * 2)
        block(
          x * (r + 1) + j * 0.28 - 0.28,
          h - len * 0.47 - 0.73,
          z * (r + 1) - j * 0.18,
          0.16,
          len,
          0.13,
          j === 0 ? 0x379c49 : 0x5ab133
        )
      }
    if (!mangrove && !dry && i % 2) {
      gem(x * r, h - layer * 0.54, z * r, 0.24, 0.31, 0.24, 0xff9922, 5)
      gem(x * r + 0.4, h - layer * 0.52, z * r + 0.36, 0.22, 0.27, 0.23, 0xffbd25, 5)
    }
  }
  if (!dry) {
    crown(0, y + 1.27, 0, 2.39, 1.91, green[1], 0.6)
    crown(0.25, y + 2.47, -0.2, 1.53, 1.08, green[2], 0.11)
  }
  return geometry()
}

function tuft(type) {
  const { tri, pole, block, leaf, gem, crown, geometry } = shape()
  if (type === 'chalk') {
    crown(0, 0.18, 0, 0.78, 0.57, 0xead4ac, 0.11, 6)
    crown(0.61, 0.09, 0.27, 0.44, 0.34, 0xc79771, 0.73, 5)
    gem(-0.51, 0.07, -0.49, 0.4, 0.24, 0.32, 0xffebc1, 5)
    gem(0.33, 0.06, -0.72, 0.23, 0.17, 0.28, 0xcaa580, 5)
  } else if (type === 'scrub') {
    for (let i = 0; i < 11; i++) {
      const t = (i * tau) / 11,
        r = 0.44 + 0.14 * sin(i * 4.3),
        h = 0.43 + 0.24 * cos(i * 4.67)
      const x = cos(t),
        z = sin(t)
      const tint = [0x8c9741, 0xcb9e3b, 0xeac95a, 0xbe8038][i % 4]
      tri([-0.09 * z, -0.07, 0.09 * x], [0.09 * z, -0.07, -0.09 * x], [r * x, h, r * z], tint)
      tri(
        [0.19 * x - 0.05 * z, 0.08, 0.19 * z + 0.05 * x],
        [0.19 * x + 0.05 * z, 0.08, 0.19 * z - 0.05 * x],
        [r * 1.33 * x, h * 0.65, r * 1.33 * z],
        tint
      )
    }
    for (const t of [0.42, 2.3, 4.61]) {
      const x = 0.23 * cos(t),
        z = 0.23 * sin(t)
      pole([0, -0.04, 0], [x, 0.57, z], 0.032, 0.021, 3, 0xa66635)
      gem(x, 0.58, z, 0.076, 0.126, 0.071, 0xffd773, 4)
    }
  } else if (type === 'fern') {
    for (let i = 0; i < 8; i++)
      leaf(
        0,
        -0.04,
        0,
        (i * tau) / 8,
        0.77 + 0.32 * cos(i * 5.1),
        0.22,
        1.92 + 0.41 * sin(i * 4),
        1.34,
        i % 2 ? [0x48be57, 0x269843] : [0x79cc35, 0x5ea82e],
        false
      )
  } else if (type === 'cactus') {
    pole([0, -0.32, 0], [0, 1.88, 0], 0.27, 0.22, 6, 0x35965a, 0, true)
    for (const j of [-1, 1]) {
      const h = 0.83 + j * 0.2
      block(j * 0.3, h, 0, 0.61, 0.26, 0.27, 0x2d9657)
      pole([j * 0.52, h - 0.13, 0], [j * 0.52, h + 0.56, 0], 0.16, 0.138, 6, 0x52ab59, 0, true)
    }
    gem(0.03, 1.97, 0, 0.13, 0.18, 0.13, 0xef3953, 5)
  } else if (type === 'rocks') {
    gem(0, 0.15, 0, 0.91, 0.67, 0.81, 0x807a85, 7)
    gem(0.64, 0.05, 0.39, 0.46, 0.39, 0.54, 0xa29992, 6)
    gem(-0.6, 0, 0.46, 0.29, 0.28, 0.3, 0x635964, 5)
  } else {
    const reed = type === 'reed',
      dry = type === 'dry'
    for (let i = 0; i < 8; i++) {
      const t = i * 2.35,
        x = 0.26 * cos(t),
        z = 0.26 * sin(t)
      const h = (reed ? 1.1 : 0.4) * (0.8 + 0.34 * sin(i * 2.6))
      const w = reed ? 0.048 : 0.095
      const green = dry ? (i % 2 ? 0xdc973a : 0xf7cc57) : i % 2 ? 0x9bd730 : 0x61af35
      tri(
        [x - w * sin(t), -0.12, z + w * cos(t)],
        [x + w * sin(t), -0.12, z - w * cos(t)],
        [x * 1.74, h, z * 1.74],
        green
      )
      if (reed && i % 2) block(x * 1.74, h, z * 1.74, 0.08, 0.27, 0.08, 0x9c6132)
      if (type === 'flower' && i % 3 === 0)
        gem(x * 1.74, h, z * 1.74, 0.126, 0.126, 0.117, i ? 0xff5644 : 0xffcb26, 4)
    }
  }
  return geometry()
}

function loot(type, part = 'closed') {
  if (type === 'ore') return carveOre(shape())
  if (isPickup(type)) return carvePickup(type, shape())
  const { block, pole, gem, geometry } = shape()
  const rare = type === 'rare',
    epic = type === 'legendary'
  const mythic = type === 'mythic'
  const wood = mythic ? 0xcf083e : epic ? 0x7924b4 : rare ? 0x1c7ac4 : 0xb45926
  const trim = mythic ? 0x72fff0 : epic ? 0xffbd1d : rare ? 0xb8eaff : 0xffb633
  const accent = mythic ? 0xffde55 : epic ? 0xff51ff : rare ? 0x21ecff : 0xffee83
  if (part !== 'lid' && part !== 'jewel') {
    block(0, 0.32, 0, 1.49, 0.72, 0.94, 0x46212a)
    for (let i = 0; i < 3; i++) block(0, 0.14 + i * 0.25, 0, 1.52, 0.22, 0.96, wood)
    block(0, 0.73, 0, 1.56, 0.074, 1, trim)
    block(0, 0.75, 0, 1.39, 0.066, 0.84, 0x29192d)
    block(0, 0.05, 0, 1.56, 0.1, 1, trim)
    for (const j of [-1, 1]) {
      block(j * 0.61, 0.34, 0, 0.15, 0.78, 1.014, trim)
      block(0, 0.7, 0.53 * j, 0.34, 0.36, 0.095, trim)
      block(0, 0.72, 0.59 * j, 0.11, 0.15, 0.046, 0x341d35)
      for (const k of [-1, 1])
        for (const h of [0.19, 0.58]) block(j * 0.61, h, k * 0.52, 0.062, 0.065, 0.036, accent)
    }
  }
  if (part === 'closed' || part === 'lid') {
    block(0, 0.85, 0, 1.54, 0.2, 0.97, wood)
    block(0, 1, 0, 1.54, 0.18, 0.79, wood)
    if (mythic)
      for (const j of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          pole(
            [j * 0.48, 0.94, 0.18 * i - 0.18],
            [j * (0.84 + 0.13 * i), 1.24 + 0.08 * i, 0.18 * i - 0.18],
            0.118,
            0.015,
            4,
            0xffd443,
            0,
            true
          )
        }
      }
    for (const j of [-1, 1]) {
      block(j * 0.61, 0.85, 0, 0.15, 0.2, 1.014, trim)
      block(j * 0.61, 1, 0, 0.15, 0.23, 0.85, trim)
      for (const k of [-1, 1]) block(j * 0.61, 0.85, k * 0.52, 0.062, 0.065, 0.036, accent)
    }
  }
  if (part === 'closed' || part === 'jewel') gem(0, 1.18, 0, 0.22, 0.29, 0.22, accent, 4, 0)
  return geometry()
}

// Project a jagged cut directly on the bark. Every hit drives the central
// split further up the grain and opens smaller forks along its edges.
function crackedBark(shader) {
  const varying = 'varying vec3 localBark; varying float damage;\n'
  shader.vertexShader =
    varying +
    'attribute float chopProgress;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      localBark=position;
      damage=chopProgress;
    `
    )
  shader.fragmentShader =
    varying +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    if(damage>0. && localBark.y<2.78) {
      float arc=atan(localBark.x+.00001,localBark.z)*.63662;
      float u=fract(arc+.5)-.5;
      float y=localBark.y-1.28;
      float grain=floor(y*22.)/22.;
      float jagged=.108*sin(grain*9.)+.036*cos(grain*27.)+.024*sin(grain*53.);
      float width=.026+.075*damage;
      float cut=abs(u-jagged)+max(0.,abs(y)-.21-damage*.99)*2.;
      float forkA=abs(u-.56*y-.053*sin(grain*22.))+max(0.,abs(y)-.14-.59*damage)*2.;
      float forkB=abs(u+.62*y+.057*sin(grain*26.)-.12)+max(0.,abs(y)-.085-.70*damage)*2.;
      float cutArc=floor(arc*36.)/36.;
      float split=abs(y-.083*cos(cutArc*13.)-.044*sin(cutArc*36.));
      float edge=min(min(cut,min(forkA*1.72,forkB*1.48)),split*.82);
      if(edge<width*1.38) diffuseColor.rgb=vec3(1.,.52,.14);
      if(edge<width*.82) diffuseColor.rgb=vec3(.045,.012,.004);
      if(edge<width*.42) diffuseColor.rgb=vec3(.009,.003,.001);
    }
  `
    )
}

function beacons(root, treasures) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 tex;
      varying float fade;
      void main(){
        tex=uv;
        vec4 world=instanceMatrix*vec4(position,1.);
        fade=1.-smoothstep(60.,162.,distance(cameraPosition,world.xyz));
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec2 tex;
      varying float fade;
      uniform float time;
      void main(){
        float base=pow(1.-tex.y,1.7);
        float spin=smoothstep(.77,1.,sin(tex.x*25.132-tex.y*14.+time*3.));
        float wave=smoothstep(.85,1.,sin(tex.y*22.-time*3.));
        gl_FragColor=vec4(1.,.18,.45,base*fade*(.16+.31*spin+.4*wave));
      }`,
  })
  const mesh = new T.InstancedMesh(
    new T.CylinderGeometry(0.12, 0.61, 16, 8, 1, true),
    material,
    treasures.length
  )
  mesh.frustumCulled = false
  root.add(mesh)
  const m = new T.Matrix4()
  return (t) => {
    material.uniforms.time.value = t
    mesh.count = 0
    for (const item of treasures)
      if (!item.removed) {
        mesh.setMatrixAt(mesh.count++, m.makeTranslation(item.x, item.y + 9.25, item.z))
      }
    mesh.instanceMatrix.needsUpdate = true
    mesh.visible = mesh.count > 0
  }
}

// Flood the one-metre terrain lattice from camp before placing the top-tier
// rewards. A dry walking or scrambling route must exist around trees and
// the initial den, without relying on a dash up a sheer cliff.
function reachableShelves({ height, biome, spawn, bossSpawn }, trees) {
  const radius = 142,
    stride = radius * 2 + 1,
    size = stride * stride
  const ground = new Float32Array(size),
    passable = new Uint8Array(size)
  const index = (x, z) => x + radius + (z + radius) * stride
  const lava = []
  for (let z = -140; z <= 140; z++)
    for (let x = -140; x <= 140; x++) {
      const i = index(x, z)
      ground[i] = height(x, z)
      if (ground[i] <= 0.08 || (x - bossSpawn.x) ** 2 + (z - bossSpawn.z) ** 2 <= 25) continue
      if (biome(x, z) === 'lava') lava.push(i)
      else passable[i] = 1
    }
  // Leave clearance to turn without brushing a hot diagonal triangle.
  for (const cell of lava)
    for (let z = -2; z <= 2; z++) passable.fill(0, cell + z * stride - 2, cell + z * stride + 3)
  for (const tree of trees) {
    const r = tree.r + 0.9
    for (let z = Math.ceil(tree.z - r); z <= tree.z + r; z++)
      for (let x = Math.ceil(tree.x - r); x <= tree.x + r; x++) {
        if ((x - tree.x) ** 2 + (z - tree.z) ** 2 < r * r) passable[index(x, z)] = 0
      }
  }
  const queue = new Int32Array(size)
  const offsets = [1, -1, stride, -stride]
  // Avoid one-cell goat tracks where the runner would brush a sheer face
  // while turning. A one-metre shoulder also permits a clean return trip.
  for (let i = 0; i < size; i++)
    if (passable[i]) {
      for (const off of offsets)
        if (Math.abs(ground[i + off] - ground[i]) > 1.15) {
          passable[i] = 0
          break
        }
    }
  const steps = new Uint16Array(size)
  queue[0] = index(spawn.x, spawn.z)
  passable[queue[0]] = 2
  let tail = 1
  for (let n = 0; n < tail; n++) {
    const here = queue[n]
    if (steps[here] > 360) continue
    for (const offset of offsets) {
      const next = here + offset
      if (passable[next] !== 1 || Math.abs(ground[next] - ground[here]) > 0.88) continue
      passable[next] = 2
      steps[next] = steps[here] + 1
      queue[tail++] = next
    }
  }
  return (x, z) => passable[index(x, z)] === 2
}

export function populate(root, land, seed) {
  const { height, biome, spawn, bossSpawn, fall, volcano } = land
  const rand = randomStream(seed ^ 0xb532ef),
    range = (a, b) => a + (b - a) * rand()
  const batches = new Map(),
    trees = [],
    items = []
  function place(type, x, y, z, scale, rotation = rand() * tau, object) {
    if (object?.kind === 'tree') {
      land.shade(x, z, 2.85 * scale, 0.63)
      land.shade(x, z, 5 * scale, 0.22)
    } else if (object?.kind === 'chest') land.shade(x, z, 1.8, 0.72)
    else if (object || type === 'rocks' || type === 'cactus' || type === 'fern') land.shade(x, z, 1.28, 0.49)
    if (!batches.has(type)) batches.set(type, [])
    batches.get(type).push({ x, y, z, scale, rotation, object })
  }
  const fromSpawn = (x, z) => hypot(x - spawn.x, z - spawn.z)
  const fromBoss = (x, z) => hypot(x - bossSpawn.x, z - bossSpawn.z)
  const { region, trail, wreck } = land
  const fx = -sin(spawn.yaw),
    fz = -cos(spawn.yaw)
  const local = (front, side) => [spawn.x + front * fx - side * fz, spawn.z + front * fz + side * fx]
  const fromWreck = (x, z) => hypot(x - wreck.x, z - wreck.z)
  const reserved = (x, z) => fromWreck(x, z) < 11 || trail(x, z) < 2.25
  const sightline = (x, z) => {
    const u = (x - spawn.x) * fx + (z - spawn.z) * fz
    const v = Math.abs((x - spawn.x) * fz - (z - spawn.z) * fx)
    return (
      fromBoss(x, z) < 18 ||
      reserved(x, z) ||
      (u > 0 && u < 36 && v < (region === 'jungle' ? 3.2 : 6.1) + u * 0.07)
    )
  }
  const clear = (x, z, r) =>
    trees.every((tree) => (tree.x - x) ** 2 + (tree.z - z) ** 2 > r * r) &&
    items.every((item) => (item.x - x) ** 2 + (item.z - z) ** 2 > r * r)
  function slope(x, z) {
    return hypot(height(x + 0.5, z) - height(x - 0.5, z), height(x, z + 0.5) - height(x, z - 0.5))
  }
  function addTree(x, z, type, scale, rotation) {
    const y = height(x, z)
    const obj = { x, y, z, r: (type === 'palm' ? 0.44 : 0.55) * scale, kind: 'tree', species: type }
    trees.push(obj)
    place(type, x, y, z, scale, rotation, obj)
    return obj
  }
  const timber = {
    beach: 'palm',
    swamp: 'mangrove',
    desert: 'acacia',
    meadow: 'jungle',
    jungle: 'jungle',
    basalt: 'acacia',
  }[region]
  const flank = rand() < 0.5 ? 1 : -1
  // A trunk stays within reach but never in the player's forward lane or
  // along the first steps to the coast.
  for (let i = 0; i < 16 && trees.length < 2; i++) {
    const t = (i % 2 ? 1 : -1) * flank * range(1.17, 2.62),
      r = range(5.6, 7.9)
    const [x, z] = local(cos(t) * r, sin(t) * r)
    if (height(x, z) > 0.23 && !reserved(x, z) && clear(x, z, 5.31))
      addTree(x, z, timber, range(0.96, 1.35), rand() * tau)
  }
  if (!trees.length) {
    const [x, z] = [local(-3, -5), local(-3, 5)].find(([x, z]) => !reserved(x, z))
    addTree(x, z, timber, 1.07, rand() * tau)
  }
  // The densest starts use high canopies on the flanks, leaving the path open.
  if (region === 'swamp' || region === 'jungle')
    for (let i = 0; i < 18; i++) {
      const [x, z] = local(range(6, 24), (i % 2 ? 1 : -1) * range(5.3, 16))
      if (height(x, z) > 0.18 && !reserved(x, z) && clear(x, z, 4.2) && slope(x, z) < 0.46)
        addTree(x, z, timber, range(1.05, 1.74), rand() * tau)
    }
  const point = () => {
    const r = Math.sqrt(rand()) * 138,
      t = rand() * tau
    return [r * cos(t), r * sin(t)]
  }
  for (let i = 0; i < 5200 && trees.length < 510; i++) {
    const [x, z] = point(),
      y = height(x, z),
      area = biome(x, z)
    if (
      y < 0.44 ||
      area === 'basalt' ||
      area === 'lava' ||
      sightline(x, z) ||
      fromWreck(x, z) < wreck.dryRadius + 2 ||
      fromSpawn(x, z) < 9 ||
      slope(x, z) > 0.55 ||
      !clear(x, z, 4.9)
    )
      continue
    if ((area === 'desert' && rand() < 0.94) || (area === 'meadow' && rand() < 0.76)) continue
    const type =
      area === 'desert'
        ? 'acacia'
        : area === 'swamp'
          ? 'mangrove'
          : area === 'beach' || rand() < (area === 'meadow' ? 0.7 : 0.26)
            ? 'palm'
            : 'jungle'
    addTree(x, z, type, range(0.88, 1.53) * (area === 'jungle' && rand() < 0.21 ? 1.54 : 1), rand() * tau)
  }
  function drop(x, z, kind, rarity, yaw) {
    const y = height(x, z),
      obj = { x, y, z, kind }
    if (rarity) obj.rarity = rarity
    if (kind === 'ore') obj.r = 0.78
    items.push(obj)
    obj.rotation = yaw ?? (rarity ? range(-0.75, 0.75) : rand() * tau)
    place(rarity || kind, x, y, z, 1, obj.rotation, obj)
    return obj
  }
  const arc = (r, t) => local(r * cos(t), r * sin(t))
  drop(...arc(range(1.84, 1.98), range(-0.68, -0.34)), 'stick')
  drop(...arc(range(2.04, 2.24), range(0.43, 0.89)), 'rock')
  for (const kind of ['chest', 'ore']) {
    const radius = kind === 'chest' ? 8.8 : 10.65
    for (let i = 0; i < 96; i++) {
      const [x, z] = arc(range(5.15, radius), range(-PI, PI))
      const across = Math.abs((x - spawn.x) * fz - (z - spawn.z) * fx)
      const forward = (x - spawn.x) * fx + (z - spawn.z) * fz
      if (i < 64 && forward > 0 && across < forward * 0.92) continue
      if (!clear(x, z, 2.3) || reserved(x, z) || height(x, z) < 0.33 || slope(x, z) > 0.25) continue
      drop(x, z, kind, kind === 'chest' ? 'common' : undefined)
      break
    }
  }
  // Give the first two workers real resources of their own on opposite sides
  // of the player's view. Search the dry shore instead of forcing a tree into
  // a pool or parking a chest across the escape path.
  function workSite(side, tree) {
    const eye = height(spawn.x, spawn.z) + 1.61
    for (const distance of [8.8, 9.5, 10.4, 11.6, 12.8, 13.8, 8.4, 15.1]) {
      for (const spread of [0.48, 0.37, 0.56, 0.28, 0.21, 0.19, 0.63]) {
        const [x, z] = arc(distance, spread * side)
        if (reserved(x, z) || !clear(x, z, tree ? 3.05 : 2.45)) continue
        const y = height(x, z)
        if (y < 0.28 || slope(x, z) > (tree ? 0.5 : 0.31) || biome(x, z) === 'lava') continue
        let accessible = true,
          prev = eye - 1.61
        for (let i = 1; i <= 12; i++) {
          const u = i / 12,
            px = spawn.x + (x - spawn.x) * u,
            pz = spawn.z + (z - spawn.z) * u
          const h = height(px, pz)
          if (
            h < 0.16 ||
            Math.abs(h - prev) > 0.78 ||
            h > eye + u * (y + 0.62 - eye) ||
            biome(px, pz) === 'lava'
          ) {
            accessible = false
            break
          }
          prev = h
        }
        if (accessible) return { x, z }
      }
    }
  }
  const first = seed % 2 === 0 ? 1 : -1
  const treeSpot = workSite(first, true),
    chestSpot = workSite(-first, false)
  const alternateTree = (!treeSpot || !chestSpot) && workSite(-first, true)
  const alternateChest = (!treeSpot || !chestSpot) && workSite(first, false)
  const crewTree = alternateTree && alternateChest ? alternateTree : treeSpot
  const crewChest = alternateTree && alternateChest ? alternateChest : chestSpot
  if (!crewTree || !crewChest) return null
  addTree(crewTree.x, crewTree.z, timber, 1, spawn.yaw + 0.42).forCrew = true
  drop(
    crewChest.x,
    crewChest.z,
    'chest',
    'common',
    Math.atan2(spawn.x - crewChest.x, spawn.z - crewChest.z)
  ).forCrew = true

  // Distribute the five enchanted chests between high, traversable shelves.
  // Prefer a level crown within each landmark region, never on a sheer wall.
  const reached = reachableShelves(land, trees)
  const directions = Array.from({ length: 16 }, (_, i) => [sin((i * tau) / 16), cos((i * tau) / 16)])
  const ledges = []
  for (let x = -124; x <= 124; x += 2)
    for (let z = -124; z <= 124; z += 2) {
      const y = height(x, z)
      if (
        y < 7 ||
        !reached(x, z) ||
        fromWreck(x, z) < wreck.dryRadius ||
        fromSpawn(x, z) < 48 ||
        fromBoss(x, z) < 24 ||
        slope(x, z) > 0.39 ||
        (fall && hypot(x - fall.x, z - fall.z) < 12) ||
        reserved(x, z)
      )
        continue
      // Check the chest footprint and standing room on a separate, wider ring.
      // Let a shelf overlook a drop, but keep a clear approach from the south.
      let openings = 0
      for (const [dx, dz] of directions) {
        if (Math.abs(height(x + dx, z + dz) - y) > 0.55) {
          openings = 0
          break
        }
        let safe = true
        for (const r of [1.6, 2.25]) {
          const u = x + r * dx,
            v = z + r * dz
          if (Math.abs(height(u, v) - y) > 1.03 || !reached(Math.round(u), Math.round(v))) {
            safe = false
            break
          }
        }
        if (safe) openings++
        else if (dz > 0.99) break
      }
      if (openings >= 12 && clear(x, z, 4.2)) ledges.push({ x, y, z })
    }
  const mythics = []
  const targets = [land.fall || land.ridge, land.karst, land.desert, volcano, land.lake]
  for (const separation of [26, 19, 14])
    for (const target of targets) {
      if (mythics.length >= 5) break
      let best = -Infinity,
        position
      for (const p of ledges) {
        if (mythics.some((q) => hypot(p.x - q.x, p.z - q.z) < separation)) continue
        const score = Math.min(38, p.y) - 0.44 * hypot(p.x - target.x, p.z - target.z)
        if (score > best) {
          best = score
          position = p
        }
      }
      if (position) {
        mythics.push(position)
        drop(position.x, position.z, 'chest', 'mythic')
      }
    }
  if (
    mythics.length !== 5 ||
    !items.some((o) => o.kind === 'ore') ||
    !items.some((o) => o.rarity === 'common')
  )
    return null
  // Keep salvage sparse and spread out. Even collecting every loose
  // stick on the island leaves the ship short of timber.
  // Counts below exclude the starting kit, crew cache and summit loot.
  for (const [kind, count, spacing] of [
    ['ore', 15, 12],
    ['chest', 19, 14],
    ['stick', 14, 17],
    ['berry', 14, 8],
    ['mushroom', 10, 6],
    ['rock', 38, 9],
  ]) {
    let n = 0
    const attempts = kind === 'mushroom' ? 14500 : 6500
    for (let i = 0; i < attempts && n < count; i++) {
      const [x, z] = point(),
        y = height(x, z)
      if (
        y < 0.27 ||
        y > 24 ||
        slope(x, z) > (kind === 'chest' ? 0.22 : 0.36) ||
        biome(x, z) === 'lava' ||
        fromSpawn(x, z) < 16 ||
        // Every chest also grants wood, including ones broken by hand.
        ((kind === 'stick' || kind === 'chest') && fromWreck(x, z) < wreck.dryRadius) ||
        reserved(x, z) ||
        fromBoss(x, z) < 7 ||
        (kind === 'chest' && sightline(x, z)) ||
        mythics.some((o) => (x - o.x) ** 2 + (z - o.z) ** 2 < 3.6 ** 2) ||
        !clear(x, z, kind === 'chest' ? 5.4 : 1.6) ||
        items.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.kind === kind ? spacing : 4.5) ** 2)
      )
        continue
      const area = biome(x, z)
      if (kind === 'ore' && area !== 'basalt' && area !== 'desert' && rand() < 0.57) continue
      if (kind === 'berry' && area !== 'meadow' && area !== 'jungle') continue
      if (kind === 'mushroom' && area !== 'swamp' && (area !== 'jungle' || clear(x, z, 3.7))) continue
      const rarity = kind === 'chest' ? (n < 3 ? 'legendary' : n < 8 ? 'rare' : 'common') : undefined
      drop(x, z, kind, rarity)
      n++
    }
  }
  for (let i = 0; i < 15700; i++) {
    const [x, z] = point(),
      y = height(x, z),
      area = biome(x, z)
    if (y < 0.06 || area === 'lava' || fromSpawn(x, z) < 2 || reserved(x, z)) continue
    if (slope(x, z) > 1) continue
    const p = rand()
    let type = 'grass'
    if (area === 'basalt' || area === 'beach') {
      if (p < 0.86) continue
      type = 'rocks'
    } else if (area === 'swamp' && y < 1.1) type = 'reed'
    else if (area === 'desert') type = p < 0.11 ? 'cactus' : p < 0.27 ? 'rocks' : 'dry'
    else if (p < 0.04) type = 'rocks'
    else if (p < 0.13) type = 'fern'
    else if (p < 0.27) type = 'flower'
    if (
      (type === 'cactus' || type === 'rocks' || type === 'fern') &&
      (!clear(x, z, 1.7) || slope(x, z) > 0.55)
    )
      continue
    const scale = range(0.51, type === 'rocks' ? 0.86 : 1.22)
    const rotation = rand() * tau
    if (type !== 'grass') place(type, x, y, z, scale, rotation)
  }
  // Local detail uses its own stream so decorative counts cannot change
  // the positions of salvage, the worker cache or the ship's escape lane.
  const drift = randomStream(seed ^ 0x53aabd4)
  const dx = sin(wreck.yaw),
    dz = cos(wreck.yaw)
  for (let i = 0; i < 194; i++) {
    const t = drift() * tau,
      r = 5 + drift() * 25
    const x = wreck.x + r * sin(t),
      z = wreck.z + r * cos(t)
    const across = (x - wreck.x) * dz - (z - wreck.z) * dx
    if (Math.abs(across) < 4.4 || trail(x, z) < 2.5 || !clear(x, z, 1.6)) continue
    const y = height(x, z)
    if (y < 0.23 || slope(x, z) > 0.52 || biome(x, z) === 'lava') continue
    const rock = drift() < 0.29
    const scale = (0.53 + drift() * 0.74) * (rock && r < 11 ? 0.69 : 1)
    place(rock ? 'chalk' : 'scrub', x, y, z, scale, t + drift())
    land.shade(x, z, 0.85 * scale, rock ? 0.46 : 0.32)
  }
  const signal = beacons(
    root,
    items.filter((o) => o.rarity === 'mythic')
  )
  // Keep tree silhouettes across the whole island, with elaborate foliage
  // nearby. Compact instance matrices only after the viewer moves 1.6 m.
  const lowPower = globalThis.matchMedia?.('(pointer: coarse)').matches
  const materials = {},
    lods = [],
    links = new Map(),
    scaleVector = new T.Vector3()
  const wind = { value: 0 }
  const floating = []
  const pickupPose = new T.Matrix4()
  const pickupTilt = new T.Matrix4().makeRotationX(-0.24)
  function turnPickups(time) {
    for (const { mesh, index, object } of floating) {
      const { x, y, z, rotation } = object
      // Rock gently about the broad face, so a nearby item never turns edge-on.
      const turn = rotation + time * 1.39
      const yaw = Math.atan2(playerX - x, playerZ - z) + 0.68 * sin(turn)
      const hover = 0.793 + 0.064 * sin(time * 2.83 + rotation * 2)
      pickupPose
        .makeRotationY(yaw)
        .multiply(pickupTilt)
        .setPosition(x, y + hover, z)
      mesh.setMatrixAt(index, pickupPose)
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  function paint(style, moving) {
    const mat = painted(style)
    if (moving)
      mat.onBeforeCompile = (shader) => {
        crackedBark(shader)
        shader.uniforms.breeze = wind
        shader.vertexShader =
          'uniform float breeze;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        float t=breeze+instanceMatrix[3].x*.43+instanceMatrix[3].z*.24;
        float amount=max(0.,position.y-2.5)*.016;
        transformed.x+=sin(t+position.x*.63)*amount;
        transformed.z+=cos(t+position.z*.45)*amount*.61;
      `
          )
      }
    return mat
  }
  for (const [type, entries] of batches) {
    const tree = entries[0].object?.kind === 'tree',
      chest = entries[0].object?.kind === 'chest'
    const geo = tree
      ? type === 'palm'
        ? palm()
        : hardwood(type)
      : entries[0].object
        ? loot(type)
        : tuft(type)
    const style =
      type === 'palm' || type === 'stick'
        ? 'bark'
        : tree || type === 'fern'
          ? 'leaf'
          : chest
            ? 'plank'
            : 'grain'
    const key = style + (tree ? '-wind' : '')
    const material = (materials[key] ??= paint(style, tree))
    function batch(geometry, near) {
      if (tree)
        geometry.setAttribute(
          'chopProgress',
          new T.InstancedBufferAttribute(new Float32Array(entries.length), 1)
        )
      const mesh = new T.InstancedMesh(geometry, material, entries.length)
      mesh.name = type + (near ? '' : '-far')
      mesh.castShadow = near && (tree || chest)
      mesh.receiveShadow = near
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.count = 0
      root.add(mesh)
      return mesh
    }
    const near = batch(geo, true),
      far = tree ? batch(silhouette(type), false) : null
    const radius =
      (tree ? 33 : chest || type === 'cactus' ? 57 : type === 'ore' ? 35 : entries[0].object ? 28 : 31) *
      (lowPower ? 0.74 : 1)
    entries.forEach((entry) => {
      const { x, y, z, rotation, scale, object } = entry
      entry.matrix = new T.Matrix4()
        .makeRotationY(rotation)
        .scale(scaleVector.setScalar(scale))
        .setPosition(x, y, z)
      if (object) links.set(object, entry)
    })
    lods.push({ entries, near, far, range2: radius * radius })
  }
  // Promote a single instance into a hinged chest for its reward sequence.
  const opening = new Set(),
    chestParts = {}
  function openLid(slot, actor) {
    const { object: o, rotation } = slot
    if (hypot(playerX - o.x, playerZ - o.z) > 50) return
    const parts = (chestParts[o.rarity] ??= ['base', 'lid', 'jewel'].map((k) => loot(o.rarity, k)))
    const body = new T.Mesh(parts[0], materials.plank)
    const hinge = new T.Group(),
      lid = new T.Mesh(parts[1], materials.plank)
    const jewel = new T.Mesh(parts[2], new T.MeshBasicMaterial({ vertexColors: true }))
    body.name = 'Opened chest'
    hinge.name = 'Lid hinge'
    const treasure = shape()
    for (let i = 0; i < 18; i++) {
      const x = ((i % 6) - 2.5) * 0.215,
        z = (Math.floor(i / 6) - 1) * 0.21
      treasure.gem(x, 0.792 + 0.035 * sin(i), z, 0.155, 0.094, 0.14, i % 3 === 0 ? 0xffc334 : 0xffec71, 6)
    }
    const gold = new T.Mesh(treasure.geometry(), jewel.material)
    gold.position.y = -0.17
    body.add(gold)
    body.position.set(o.x, o.y, o.z)
    // Front and back are symmetric. Hinge away from the arriving player.
    const behind =
      ((actor?.x ?? playerX) - o.x) * Math.sin(rotation) +
        ((actor?.z ?? playerZ) - o.z) * Math.cos(rotation) <
      0
    body.rotation.y = rotation + (behind ? Math.PI : 0)
    hinge.position.set(0, 0.74, -0.47)
    lid.position.copy(hinge.position).negate()
    hinge.add(lid)
    body.add(hinge, jewel)
    root.add(body)
    opening.add({ body, hinge, jewel, gold, burst: harvestBurst(root, o), age: 0 })
  }
  function animateLoot(dt) {
    for (const a of opening) {
      const t = (a.age += dt)
      a.hinge.rotation.x = -1.87 * (1 - Math.exp(-7.4 * t) * Math.cos(8.2 * t))
      a.gold.position.y = -0.17 * (1 - T.MathUtils.smoothstep(t, 0.06, 0.28))
      a.burst.update(t)
      a.jewel.rotation.y = t * 6
      a.jewel.position.y = Math.sin(Math.min(1, t) * Math.PI * 0.7) * 1.17
      const shrink = Math.max(0, Math.min(1, (1.4 - t) * 3))
      a.jewel.scale.setScalar(shrink * (1 + 0.33 * T.MathUtils.smoothstep(t, 0.12, 0.42)))
      a.jewel.position.y += (1 - shrink) * 1.6
      const distance = Math.hypot(playerX - a.body.position.x, playerZ - a.body.position.z)
      a.body.scale.setScalar(Math.max(0.001, Math.min(1, distance * 0.72, (1.6 - t) * 3)))
      if (t > 1.6) {
        a.body.removeFromParent()
        a.gold.geometry.dispose()
        a.jewel.material.dispose()
        a.burst.dispose()
        opening.delete(a)
        if (!opening.size) {
          for (const parts of Object.values(chestParts)) for (const part of parts) part.dispose()
        }
      }
    }
  }
  let centerX = Infinity,
    centerZ = Infinity,
    dirty = true
  const motion = new Set(),
    pose = new T.Matrix4()
  let playerX = spawn.x,
    playerZ = spawn.z
  function chop(obj, progress, actor) {
    const slot = links.get(obj)
    if (!slot || obj.kind !== 'tree') return
    slot.progress = T.MathUtils.clamp(progress, 0, 1)
    slot.age = 0
    slot.axis = new T.Vector3(obj.z - (actor?.z ?? playerZ), 0, (actor?.x ?? playerX) - obj.x)
    if (slot.axis.lengthSq() < 0.01) slot.axis.set(0, 0, 1)
    slot.axis.normalize()
    motion.add(slot)
  }
  function stepTrees(dt) {
    for (const slot of motion) {
      slot.age += dt
      const { age, progress, axis, object, mesh, index } = slot
      const falling = object.removed
      const u = Math.min(1, age / 0.89)
      const shake = (0.11 + 0.06 * progress) * Math.exp(-age * 7) * sin(age * 23)
      // The crown accelerates into the ground, then rebounds once.
      const swing = Math.min(1, u / 0.71)
      const angle = falling
        ? shake + 1.43 * swing * swing - 0.074 * Math.sin(Math.PI * Math.max(0, (u - 0.71) / 0.29))
        : shake + 0.05 * progress
      const scale = falling ? 1 - T.MathUtils.smoothstep(u, 0.74, 1) : 1
      slot.burst?.update(age)
      if (falling && u === 1) {
        slot.burst?.dispose()
        motion.delete(slot)
        dirty = true
        continue
      }
      pose.makeRotationAxis(axis, angle).multiply(slot.matrix)
      pose.scale(scaleVector.setScalar(scale)).setPosition(slot.x, slot.y - (1 - scale) * 0.9, slot.z)
      mesh.setMatrixAt(index, pose)
      mesh.instanceMatrix.needsUpdate = true
      const attr = mesh.geometry.attributes.chopProgress
      attr.setX(index, progress)
      attr.needsUpdate = true
    }
  }
  // A cinematic camera can fly through a crown. Keep combat collisions and
  // harvesting intact, hiding only the instance along the current sightline.
  const occluded = [],
    belowIsland = new T.Matrix4().makeTranslation(0, -300, 0)
  function clearSight(camera, boss) {
    const dx = boss.x - camera.x,
      dz = boss.z - camera.z
    const eye = (boss.y ?? height(boss.x, boss.z)) + 4.85
    const d2 = dx * dx + dz * dz || 0.001
    for (const obj of trees) {
      if (obj.removed) continue
      const px = obj.x - camera.x,
        pz = obj.z - camera.z
      const t = T.MathUtils.clamp((px * dx + pz * dz) / d2, 0, 1)
      const y = camera.y + (eye - camera.y) * t
      const slot = links.get(obj)
      if (y > obj.y + 10 * slot.scale + 1 || y < obj.y - 2.2) continue
      const radius = (y > obj.y + 2.7 * slot.scale ? 4.1 : 2.8) * slot.scale + 1.1
      if ((px - t * dx) ** 2 + (pz - t * dz) ** 2 > radius ** 2) continue
      slot.mesh.setMatrixAt(slot.index, belowIsland)
      slot.mesh.instanceMatrix.needsUpdate = true
      occluded.push(slot)
    }
  }
  function updateDetail(time, viewer = spawn, dt = 0) {
    for (const slot of occluded) {
      slot.mesh.setMatrixAt(slot.index, slot.matrix)
      slot.mesh.instanceMatrix.needsUpdate = true
    }
    occluded.length = 0
    signal(time)
    wind.value = time * 1.37
    const { x, z } = viewer?.position ?? viewer ?? spawn
    playerX = x
    playerZ = z
    if (opening.size) animateLoot(dt)
    if (motion.size) stepTrees(dt)
    if (!dirty && (x - centerX) ** 2 + (z - centerZ) ** 2 < 2.56) return turnPickups(time)
    floating.length = 0
    centerX = x
    centerZ = z
    dirty = false
    for (const { entries, near, far, range2 } of lods) {
      near.count = 0
      if (far) far.count = 0
      for (const entry of entries) {
        if (entry.cleared || (entry.object?.removed && !motion.has(entry))) continue
        const mesh = (entry.x - x) ** 2 + (entry.z - z) ** 2 < range2 ? near : far
        if (!mesh) continue
        if (far) {
          entry.mesh = mesh
          entry.index = mesh.count
          const attr = mesh.geometry.attributes.chopProgress
          attr.setX(mesh.count, entry.progress || 0)
          attr.needsUpdate = true
        }
        if (entry.object && isPickup(entry.object.kind))
          floating.push({ mesh, index: mesh.count, object: entry.object })
        mesh.setMatrixAt(mesh.count++, entry.matrix)
      }
      for (const mesh of [near, far])
        if (mesh) {
          mesh.visible = mesh.count > 0
          mesh.boundingSphere = null
          mesh.instanceMatrix.needsUpdate = true
        }
    }
    turnPickups(time)
    if (motion.size) stepTrees(0)
  }
  function remove(obj, breakApart = false, actor) {
    const slot = links.get(obj)
    if (!slot) return
    obj.removed = true
    if (obj.kind === 'tree') {
      chop(obj, 1, actor)
      if (hypot(obj.x - playerX, obj.z - playerZ) < 32) slot.burst = harvestBurst(root, obj, slot.axis)
      land.shade(obj.x, obj.z, 2.85 * slot.scale, 0.63, true)
      land.shade(obj.x, obj.z, 5 * slot.scale, 0.22, true)
    } else if (obj.kind === 'chest') {
      if (!breakApart) openLid(slot, actor)
      land.shade(obj.x, obj.z, 1.8, 0.72, true)
    } else land.shade(obj.x, obj.z, 1.28, 0.49, true)
    dirty = true
    links.delete(obj)
  }
  function settle(cx, cz, radius) {
    for (const { entries, near } of lods)
      for (const entry of entries) {
        const { x, z, object } = entry
        if (Math.abs(x - cx) > radius + 2 || Math.abs(z - cz) > radius + 2) continue
        if (!object && near.name !== 'rocks' && land.impacts.damaged(x, z)) {
          entry.cleared = true
          continue
        }
        entry.y = height(x, z)
        entry.matrix.elements[13] = entry.y
        if (object) object.y = entry.y
      }
    for (const { body } of opening) body.position.y = height(body.position.x, body.position.z)
    dirty = true
  }
  return { trees, items, chop, remove, updateDetail, clearSight, settle }
}
