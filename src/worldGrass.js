import * as T from 'three'
import { randomStream } from './worldTexture.js'

// Three crossed fans. A hand-painted blade atlas keeps each patch at six
// triangles while retaining bent stems, highlights and shadows at the roots.
function paintGrass() {
  const w = 96,
    h = 64,
    data = new Uint8Array(w * h * 4)
  const rand = randomStream(9238137)
  const color = new T.Color(),
    tip = new T.Color(0x8fcd50),
    gleam = new T.Color(0xc7e76f)
  for (let i = 0; i < 42; i++) {
    const start = 17 + rand() * 62
    const lean = (start - 48) * 0.38 + (rand() - 0.5) * 32
    const width = 2 + rand() * 4.3
    const length = (17 + rand() * 39) * (1 - (0.34 * Math.abs(start - 48)) / 31)
    const tint = 0.7 + rand() * 0.45
    for (let dy = 0; dy < length; dy++) {
      const u = dy / length,
        y = Math.floor(dy + 4)
      const x = Math.floor(start + lean * u * u)
      color.set(0x316528).lerp(tip, 0.2 + u * 0.71)
      if (u > 0.8) color.lerp(gleam, (u - 0.8) * 1.7)
      const k = tint * (0.4 + 0.6 * u)
      const count = Math.ceil(width * (1 - u ** 2))
      for (let j = 0; j < count; j++) {
        const px = x + j
        if (px < 0 || px >= w) continue
        const index = 4 * (y * w + px)
        const light = (j === count - 1 ? 1.31 : 1) * k
        data[index] = Math.min(255, color.r * light * 255)
        data[index + 1] = Math.min(255, color.g * light * 255)
        data[index + 2] = Math.min(255, color.b * light * 255)
        data[index + 3] = 255
      }
    }
  }
  const tile = new T.DataTexture(data, w, h)
  tile.generateMipmaps = true
  tile.minFilter = T.LinearMipmapLinearFilter
  tile.magFilter = T.NearestFilter
  tile.needsUpdate = true
  return tile
}

function fans() {
  const pos = [],
    normals = [],
    uv = [],
    idx = []
  for (let a = 0; a < 3; a++) {
    const t = (Math.PI * a) / 3,
      dx = Math.cos(t) * 0.62,
      dz = Math.sin(t) * 0.62
    const h = [0.55, 0.42, 0.52][a]
    pos.push(-dx, -0.11, -dz, dx, -0.11, dz, dx + 0.08, h, dz, -dx + 0.08, h, -dz)
    normals.push(0, 1, 0, 0, 1, 0, -0.17, 0.96, 0.22, 0.17, 0.96, -0.22)
    uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    const n = a * 4
    idx.push(n, n + 1, n + 2, n + 2, n + 3, n)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

export function meadow(root, land, seed) {
  const { height, biome } = land
  const rand = randomStream(seed ^ 0x73d9ac)
  const lowPower = globalThis.matchMedia?.('(pointer: coarse)').matches
  const radius = lowPower ? 19 : 29
  const time = { value: 0 }
  const material = new T.MeshLambertMaterial({
    map: paintGrass(),
    side: T.DoubleSide,
    alphaTest: 0.41,
    color: new T.Color(1.12, 1.1, 1.17),
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time
    shader.uniforms.range = { value: radius }
    shader.vertexShader =
      'uniform float time, range;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 center=instanceMatrix[3].xz;
      float distanceFade=smoothstep(range-9.,range-2.,distance(cameraPosition.xz,center));
      float sway=sin(time*1.61+.51*center.x+.27*center.y);
      float gust=sin(time*3.07-.81*center.x+.39*center.y);
      transformed.x+=(sway*.145+gust*.09)*max(position.y,0.);
      transformed.z+=gust*.075*max(position.y,0.);
      transformed.y=mix(transformed.y,-.11,distanceFade);
    `
      )
    // A fan always gets light from above, even from the back of the quad.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      normal *= faceDirection;
    `
    )
  }
  const spacing = 0.79
  const mesh = new T.InstancedMesh(fans(), material, Math.ceil(((2 * radius) / spacing + 4) ** 2))
  mesh.name = 'Windblown grass'
  mesh.receiveShadow = !lowPower
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(mesh)

  // Precompute terrain-aligned transforms in small bins. Walking across the
  // map only uploads the nearest patches. Distant fans sink into the ground.
  const bins = new Map(),
    key = (x, z) => x + z * 64
  const m = new T.Matrix4(),
    v = new T.Vector3()
  const tint = new T.Color()
  const phase = rand() * Math.PI * 2
  for (let i = -174; i <= 174; i++)
    for (let j = -174; j <= 174; j++) {
      const x = (i + rand() * 0.96) * spacing,
        z = (j + rand() * 0.96) * spacing
      const area = biome(x, z)
      if (area !== 'jungle' && area !== 'swamp' && area !== 'meadow') continue
      const y = height(x, z)
      const lush =
        0.45 +
        0.29 * Math.sin(x * 0.58 + phase) * Math.cos(z * 0.67 - phase) +
        0.24 * Math.cos(x * 0.31 + z * 0.18)
      if (rand() > 0.4 + lush || y < 0.12) continue
      const dx = height(x + 0.5, z) - height(x - 0.5, z)
      const dz = height(x, z + 0.5) - height(x, z - 0.5)
      if (dx * dx + dz * dz > 0.81) continue
      const w = 0.76 + rand() * 0.48,
        h = (0.53 + lush * 0.81) * (0.52 + rand() * 0.87)
      m.makeRotationY(rand() * Math.PI)
        .scale(v.set(w, h, w))
        .setPosition(x, y, z)
      const e = m.elements
      e[1] = dx * e[0] + dz * e[2]
      e[9] = dx * e[8] + dz * e[10]
      const index = key(Math.floor(x / 8), Math.floor(z / 8))
      if (!bins.has(index)) bins.set(index, [])
      const shade = 0.68 + rand() * 0.38
      tint.setRGB(shade, shade, shade)
      if (area === 'meadow') tint.r *= 1.12
      else {
        tint.r *= 0.59
        tint.b *= 1.48
      }
      bins.get(index).push({ x, z, matrix: m.clone(), color: tint.clone() })
      land.shade(x, z, 0.89, 0.14 * h)
    }

  let revision = -1
  let prevX = Infinity,
    prevZ = Infinity
  return (t, viewer) => {
    time.value = t
    const { x, z } = viewer?.position ?? viewer ?? land.spawn
    if (revision === land.impacts.revision && (x - prevX) ** 2 + (z - prevZ) ** 2 < 2.25) return
    revision = land.impacts.revision
    prevX = x
    prevZ = z
    mesh.count = 0
    for (let i = Math.floor((x - radius) / 8); i <= (x + radius) / 8; i++) {
      for (let j = Math.floor((z - radius) / 8); j <= (z + radius) / 8; j++) {
        const bin = bins.get(key(i, j))
        if (!bin) continue
        for (const patch of bin) {
          if ((patch.x - x) ** 2 + (patch.z - z) ** 2 > radius * radius) continue
          if (
            revision > 0 &&
            (land.impacts.damaged(patch.x, patch.z) ||
              Math.abs(height(patch.x, patch.z) - patch.matrix.elements[13]) > 0.018)
          )
            continue
          mesh.setColorAt(mesh.count, patch.color)
          mesh.setMatrixAt(mesh.count++, patch.matrix)
        }
      }
    }
    mesh.visible = mesh.count > 0
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
}
