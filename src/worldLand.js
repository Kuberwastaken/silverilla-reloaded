// The same triangles drive physics, the map and the painted terrain.
import * as T from 'three'
import { paintedTile, randomStream } from './worldTexture.js'
import { makeLava, makeVents } from './worldLava.js'

import { relief } from './worldRelief.js'
import { impactField, paintImpact } from './worldCraters.js'

const { sin, cos, floor, abs, min, max } = Math
const clamp = (t) => max(0, min(1, t))

const palettes = {
  meadow: [0x83c84e, 0x57ad48, 0xacd750],
  jungle: [0x57ab46, 0x3e953b, 0x7ebf42],
  swamp: [0x679f59, 0x519055, 0x87ac51],
  desert: [0xffc26d, 0xeb9c55, 0xffdb87],
  beach: [0xffe69b, 0xffd986, 0xffeab1],
  water: [0x69ccac, 0x4eb2a7, 0x64c0ac],
  basalt: [0x5e5067, 0x363447, 0x957074],
  lava: [0xff6816, 0xff2c0e, 0xffdc3a],
}
for (const palette of Object.values(palettes)) for (const i in palette) palette[i] = new T.Color(palette[i])

export function buildLand(root, seed) {
  const rand = randomStream(seed)
  const { a, b, d, surface, ...geography } = relief(rand)
  const { volcano } = geography
  const R = 149,
    S = 2 * R + 1
  const heights = new Float32Array(S * S),
    regions = []
  for (let z = -R; z <= R; z++)
    for (let x = -R; x <= R; x++) {
      const [y, type] = surface(x, z)
      heights[regions.length] = y
      regions.push(type)
    }
  // Burn a bare basalt margin, so tree roots never occupy a lava channel.
  for (let i = 0; i < regions.length; i++)
    if (regions[i] === 'lava') {
      for (let x = -2; x <= 2; x++)
        for (let z = -2; z <= 2; z++) {
          const j = i + x + z * S
          if (regions[j] !== 'water' && regions[j] !== 'lava') regions[j] = 'basalt'
        }
    }
  function height(x, z) {
    if (abs(x) >= R || abs(z) >= R) return -3
    const u = floor(x),
      v = floor(z),
      i = (v + R) * S + u + R
    const tx = x - u,
      tz = z - v
    if (tx + tz <= 1) return heights[i] * (1 - tx - tz) + heights[i + 1] * tx + heights[i + S] * tz
    return heights[i + S + 1] * (tx + tz - 1) + heights[i + S] * (1 - tx) + heights[i + 1] * (1 - tz)
  }
  function molten(i, j, k) {
    return (regions[i] === 'lava') + (regions[j] === 'lava') + (regions[k] === 'lava') >= 2
  }
  function biome(x, z) {
    if (height(x, z) < 0) return 'water'
    const type = regions[(Math.round(z) + R) * S + Math.round(x) + R]
    const u = floor(x),
      v = floor(z),
      i = (v + R) * S + u + R
    if (molten(i + 1, i + S, x - u + (z - v) <= 1 ? i : i + S + 1)) return 'lava'
    return type === 'lava' ? 'basalt' : type === 'water' ? 'beach' : type
  }

  const cells = Array.from({ length: 25 }, () => ({ rock: [], lava: [], bounds: new T.Box3() }))
  const pos = [],
    rgb = [],
    uv = [],
    color = new T.Color()
  const limestone = new T.Color(0x827d70),
    sandstone = new T.Color(0xb76039)
  const lightRock = new T.Color(0xb1b29b),
    darkRock = new T.Color(0x384151)
  const lavaIndices = new Map(),
    sources = []
  for (let i = 0; i < heights.length; i++) {
    const x = (i % S) - R,
      z = floor(i / S) - R,
      y = heights[i]
    const type = regions[i]
    const palette = palettes[type === 'lava' ? 'basalt' : type]
    const shade =
      0.55 * sin(x * 0.3 + z * 0.13 + a) + 0.4 * cos(z * 0.37 + b) * sin(x * 0.18 + d) + rand() * 0.8 - 0.4
    color.copy(palette[0]).lerp(palette[shade < 0 ? 1 : 2], clamp(abs(shade)))
    if (type === 'basalt') {
      color.lerp(palette[1], clamp(y / 30))
      if (
        regions[i - 1] === 'lava' ||
        regions[i + 1] === 'lava' ||
        regions[i - S] === 'lava' ||
        regions[i + S] === 'lava'
      )
        color.lerp(palettes.lava[0], 0.25)
    }
    if (type === 'lava') color.lerp(palettes.lava[1], 0.38)
    if (abs(y) < 0.6 && type !== 'basalt') color.lerp(palettes.beach[1], 0.68)
    const sx = (heights[i + 1] - heights[i - 1]) * 0.5 || 0
    const sz = (heights[i + S] - heights[i - S]) * 0.5 || 0
    const steep = clamp((Math.hypot(sx, sz) - 0.52) * 1.56)
    if (y > 0.15 && steep > 0 && type !== 'lava') {
      const stone = type === 'desert' ? sandstone : limestone
      const strata = floor(y * 0.77 + 0.62 * sin(x * 0.41 + z * 0.29))
      const shade = 0.65 + 0.25 * sin(strata * 5.72 + d) + 0.22 * cos(strata * 1.03 + a)
      if (type !== 'basalt') color.lerp(stone, steep * 0.96)
      if (type === 'basalt') color.lerp(darkRock, steep * 0.4)
      if (steep > 0.66 && type !== 'desert') color.lerp(lightRock, 0.14 + shade * 0.18)
      color.multiplyScalar(1 - steep * (1 - shade) * 0.7)
    }
    if (y > 0 && type !== 'lava') {
      // Shaded hollows around cliffs and ridgelines. Bake only static terrain.
      let occlusion = 0
      for (const step of [4, -4, 4 * S, -4 * S, 3 + 3 * S, 3 - 3 * S, -3 + 3 * S, -3 - 3 * S]) {
        occlusion += clamp(((heights[i + step] ?? y) - y) * 0.14)
      }
      color.multiplyScalar(1 - occlusion * 0.066)
    }
    pos.push(x, y, z)
    rgb.push(color.r, color.g, color.b)
    uv.push(0.15 * x + 0.11 * y, 0.15 * z + 0.14 * y)
  }
  function magma(i) {
    if (!lavaIndices.has(i)) {
      const v = pos.length / 3
      let core = 0
      for (const offset of [-1, 1, -S, S]) if (regions[i + offset] === 'lava') core += 0.25
      const x = (i % S) - R,
        z = floor(i / S) - R
      if (core > 0.49 && rand() < 0.34) sources.push(x, heights[i], z)
      pos.push(x, heights[i], z)
      rgb.push(1, 1, 1)
      uv.push(max(0, core * 2 - 1), 0)
      lavaIndices.set(i, v)
    }
    return lavaIndices.get(i)
  }
  const point = new T.Vector3()
  function triangle(i, j, k) {
    if (max(heights[i], heights[j], heights[k]) < -1.86) return
    const cell = cells[floor((i % S) / 60) + 5 * floor(i / S / 60)]
    if (molten(i, j, k)) cell.lava.push(magma(i), magma(j), magma(k))
    else cell.rock.push(i, j, k)
    cell.bounds.expandByPoint(point.fromArray(pos, i * 3))
    cell.bounds.expandByPoint(point.fromArray(pos, j * 3))
    cell.bounds.expandByPoint(point.fromArray(pos, k * 3))
  }
  for (let i = 0; i < heights.length - S; i++)
    if (i % S < S - 1) {
      triangle(i, i + S, i + 1)
      triangle(i + 1, i + S, i + S + 1)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  // Reuse one vertex pool and one set of smooth normals across sector edges.
  // Culling a sector removes only its draw, never a neighbouring AO update.
  geometry.setIndex(cells.flatMap((cell) => cell.rock.concat(cell.lava)))
  geometry.computeVertexNormals()
  const impacts = impactField({ geometry, heights, regions, lavaIndices, geography, stride: S, extent: R })
  const rock = new T.MeshLambertMaterial({
    vertexColors: true,
    map: paintedTile('ground'),
    flatShading: true,
    color: new T.Color(1.11, 1.13, 1.2),
  })
  const { material: hot, updateMagma } = makeLava(volcano)
  const rise = makeVents(root, sources)
  rock.onBeforeCompile = (shader) => {
    paintImpact(shader)
    shader.vertexShader =
      'varying vec3 shelf;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      shelf=position;
    `
      )
    shader.fragmentShader =
      'varying vec3 shelf;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 slopeNormal=normalize(cross(dFdx(shelf),dFdy(shelf)));
      float rockFace=1.-smoothstep(.24,.84,abs(slopeNormal.y));
      if(rockFace>.01){
        vec3 p=floor(shelf*6.)/6.;
        float stratum=p.y*.47+sin(p.x*.42+p.z*.23)*.21+cos(p.x*.21-p.z*.4)*.14;
        float plane=floor(stratum);
        float seam=smoothstep(.89,.995,fract(stratum));
        float tone=1.+.18*sin(plane*4.19)+.09*cos(plane*2.62)-.22*seam;
        vec3 flecks=texture2D(map,vec2(p.x+p.z,p.y)*.13).rgb;
        diffuseColor.rgb*=mix(vec3(1.),tone*flecks*1.2,rockFace);
      }
    `
      )
  }
  for (const cell of cells) {
    if (cell.bounds.isEmpty()) continue
    const g = new T.BufferGeometry()
    for (const [name, attribute] of Object.entries(geometry.attributes)) g.setAttribute(name, attribute)
    g.setIndex(cell.rock.concat(cell.lava))
    if (cell.rock.length) g.addGroup(0, cell.rock.length, 0)
    if (cell.lava.length) g.addGroup(cell.rock.length, cell.lava.length, 1)
    g.boundingSphere = cell.bounds.getBoundingSphere(new T.Sphere())
    g.boundingSphere.radius += 4
    const terrain = new T.Mesh(g, [rock, hot])
    terrain.name = 'Terrain'
    terrain.receiveShadow = true
    root.add(terrain)
  }
  // A small removable contact shadow grounds props even without shadow maps.
  // Multiplicative colors let overlapping trees be felled in any order.
  function shade(x, z, radius, strength, remove = false) {
    const att = geometry.attributes.color
    for (let a = max(-R, floor(x - radius)); a <= min(R, x + radius); a++)
      for (let b = max(-R, floor(z - radius)); b <= min(R, z + radius); b++) {
        const d2 = (a - x) ** 2 + (b - z) ** 2
        if (d2 >= radius ** 2) continue
        const i = (b + R) * S + a + R
        const v = 1 - strength * (1 - d2 / radius ** 2) ** 2
        const k = remove ? 1 / v : v
        att.setXYZ(i, att.getX(i) * k, att.getY(i) * k, att.getZ(i) * k)
      }
    if (remove) {
      const left = max(-R, floor(x - radius)),
        right = min(R, Math.ceil(x + radius))
      for (let row = max(-R, floor(z - radius)); row <= min(R, z + radius); row++)
        att.addUpdateRange(((row + R) * S + left + R) * 3, (right - left + 1) * 3)
    }
    att.needsUpdate = true
  }
  const { wreck } = geography
  wreck.y = height(wreck.x, wreck.z)
  return {
    height,
    impacts,
    biome,
    shade,
    ...geography,
    updateMagma(t) {
      updateMagma(t)
      rise(t)
    },
  }
}
