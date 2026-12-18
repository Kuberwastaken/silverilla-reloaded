import * as T from 'three'
import { buildLand } from './worldLand.js'
import { randomStream } from './worldTexture.js'
import { populate } from './worldProps.js'
import { makeSky } from './worldSky.js'
import { meadow } from './worldGrass.js'
import { makeFalls } from './worldFalls.js'
import { growLedges, makePeaks } from './worldPeaks.js'
export { createPalm } from './worldProps.js'

const tau = Math.PI * 2

function makeSea(root, land, sky) {
  // Bake shoreline depth once. The shader can then trace the wave front around
  // any generated coastline, including the inland lake, without a depth pass.
  const s = 300,
    pixels = new Uint8Array(s * s * 4)
  for (let z = 0; z < s; z++)
    for (let x = 0; x < s; x++) {
      const y = land.height(x - s / 2, z - s / 2)
      pixels[(z * s + x) * 4] = Math.round(T.MathUtils.clamp(3 - y, 0, 6) * 42)
    }
  const bed = new T.DataTexture(pixels, s, s)
  bed.magFilter = bed.minFilter = T.LinearFilter
  bed.needsUpdate = true
  const ocean = new T.Mesh(
    new T.PlaneGeometry(890, 890),
    new T.ShaderMaterial({
      uniforms: {
        bed: { value: bed },
        clock: { value: 0 },
        daylight: { value: 1 },
        mist: { value: 0.0056 },
        horizon: sky.uniforms.horizon,
        sun: sky.uniforms.sun,
        twilight: sky.uniforms.twilight,
      },
      vertexShader: `
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
      fragmentShader: `
    varying vec3 world;
    uniform sampler2D bed;
    uniform float clock,daylight,mist;
    uniform vec3 horizon,sun;
    uniform float twilight;
    float swell(vec2 p, float t) {
      return .55*sin(p.y*1.3+t*1.2)+.29*sin(p.x*.77+p.y*.58+t*.86)+.16*sin(p.x*.35-p.y*.84+t*.54);
    }
    void main(){
      // Sample the moving surface continuously in world space. Quantizing
      // coordinates makes every other pixel jump when the camera turns.
      vec2 p=world.xz;
      float dist=distance(cameraPosition,world);
      float footprint=max(length(dFdx(p)),length(dFdy(p)));
      float detail=1.-smoothstep(.065,.63,footprint);
      float depth=texture2D(bed,(p+vec2(150.5))/300.).r*(255./42.)-3.;
      depth=max(depth,length(p)*.095-13.4);
      float wave=swell(p,clock);
      float chop=swell(p*3.4,-clock*1.8)*detail;
      float foam=depth+wave*.12+chop*.07;
      vec3 sea=mix(vec3(.13,.95,.73),vec3(.009,.6,.61),smoothstep(0.,1.8,depth+wave*.42));
      sea=mix(sea,vec3(.012,.26,.64),smoothstep(2.,4.7,depth+wave*.62));
      sea=mix(sea,vec3(.016,.113,.41),smoothstep(4.,10.,depth));
      float band=wave*.79+chop*.46;
      float aa=min(.32,.045+fwidth(band)*.65);
      sea*=1.+wave*(.084+.064*detail);
      float crest=smoothstep(.78-aa,.78+aa,band)*detail;
      float swash=smoothstep(.76,.98,sin(foam*12.-clock*2.2))*smoothstep(.28,.48,wave)*detail;
      float sparkle=smoothstep(.68,.94,chop)*smoothstep(.32,.54,wave)*detail;
      vec3 froth=vec3(.86,1.,.92);
      sea=mix(sea,froth,.47*crest);
      sea=mix(sea,froth,.73*swash*(1.-smoothstep(.57,1.22,depth)));
      float wash=min(.32,.036+fwidth(foam));
      sea=mix(sea,froth,max(1.-smoothstep(.16-wash,.16+wash,foam),sparkle));
      sea*=mix(vec3(.17,.13,.30),vec3(1.),daylight);
      vec3 r=normalize(world-cameraPosition);
      float glint=pow(max(0.,dot(normalize(r.xz),normalize(sun.xz))),34.);
      sea=mix(sea,vec3(.32,.13,.46),twilight*.52);
      sea+=vec3(1.,.39,.08)*glint*twilight*(.41+smoothstep(.09,.4,wave+chop*.38)*detail);
      sea=mix(sea,horizon,smoothstep(.11,1.61,dist*mist));
      gl_FragColor=vec4(sea,1.);
      #include <colorspace_fragment>
    }`,
    })
  )
  ocean.rotation.x = -Math.PI / 2
  ocean.material.polygonOffset = true
  ocean.material.polygonOffsetFactor = -1
  ocean.material.polygonOffsetUnits = -1
  ocean.renderOrder = 8
  ocean.onBeforeRender = (renderer, scene) => {
    ocean.material.uniforms.mist.value = scene.fog?.density ?? 0.0056
  }
  root.add(ocean)
  return {
    update(t, light) {
      ocean.material.uniforms.clock.value = t
      ocean.material.uniforms.daylight.value = light
    },
    dispose() {
      bed.dispose()
    },
  }
}

function makeHorizon(root, random) {
  const crags = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshLambertMaterial({ flatShading: true }),
    48
  )
  const matrix = new T.Matrix4(),
    tint = new T.Color()
  for (let i = 0; i < 12; i++) {
    const angle = ((i + random() * 0.74) * tau) / 12
    const r = 277 + random() * 58,
      h = 7 + random() * 33
    for (let j = 0; j < 4; j++) {
      const scale = 6 + random() * 14
      const x = r * Math.cos(angle) + j * 11,
        z = r * Math.sin(angle) + j * 6
      matrix.makeScale(scale, h * (1 - j * 0.21), scale).setPosition(x, -0.4, z)
      crags.setMatrixAt(4 * i + j, matrix)
      crags.setColorAt(4 * i + j, tint.set(j % 2 === 0 ? 0x527385 : 0x425574))
    }
  }
  root.add(crags)
}

function makeAtmosphere(root, random, land, items) {
  const { volcano: v } = land
  const smoke = new T.InstancedMesh(new T.DodecahedronGeometry(), new T.MeshBasicMaterial(), 26)
  const sparks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 35)
  const glints = new T.InstancedMesh(new T.OctahedronGeometry(), new T.MeshBasicMaterial(), items.length * 2)
  glints.frustumCulled = smoke.frustumCulled = sparks.frustumCulled = false
  root.add(smoke, sparks, glints)
  const m = new T.Matrix4(),
    color = new T.Color()
  const ash = new T.Color(0x574156),
    mist = new T.Color(0xa597a3),
    fire = new T.Color(0xff5422)
  const jewel = { common: 0xfff495, rare: 0x64ffff, legendary: 0xff78f5, mythic: 0x72fff0 }
  const randoms = Array.from({ length: sparks.count }, () => random())
  for (let i = 0; i < sparks.count; i++) sparks.setColorAt(i, color.set(i % 2 ? 0xff430a : 0xffc312))
  glints.setColorAt(0, color)
  function update(t, light, viewer) {
    for (let i = 0; i < smoke.count; i++) {
      const p = (t * 0.108 + i / smoke.count) % 1
      const x = v.x + p * p * 27 + Math.sin(i * 5.6) * 2.1
      const z = v.z + Math.cos(i * 3.41) * 2.46
      const y = v.y - 3 + p * 31
      const radius = (1 + 4 * p + randoms[i] * 1.22) * Math.min(1, (1 - p) * 4.6)
      m.makeScale(radius * 1.47, radius, radius).setPosition(x, y, z)
      smoke.setMatrixAt(i, m)
      color
        .copy(ash)
        .lerp(mist, p)
        .multiplyScalar(0.37 + light * 0.63)
        .lerp(fire, Math.max(0, 1 - p * 6))
      smoke.setColorAt(i, color)
    }
    smoke.instanceMatrix.needsUpdate = smoke.instanceColor.needsUpdate = true
    for (let i = 0; i < sparks.count; i++) {
      const p = (t * 0.43 + randoms[i]) % 1
      const r = 1.5 + 6 * p,
        size = 0.07 + (i % 4) * 0.043
      const y = v.y - 2 + (11 + 6 * Math.cos(6.45 * i)) * 4 * p * (1 - p)
      m.makeScale(size, size * 1.9, size).setPosition(
        v.x + r * Math.sin(i * 2.13),
        y,
        v.z + r * Math.cos(i * 2.13)
      )
      sparks.setMatrixAt(i, m)
    }
    sparks.instanceMatrix.needsUpdate = true
    const center = viewer?.position ?? viewer ?? land.spawn
    glints.count = 0
    items.forEach(({ x, y, z, kind, removed }, i) => {
      const visibleRange = kind === 'chest' ? 38 : kind === 'ore' ? 24 : 19
      if (removed || (x - center.x) ** 2 + (z - center.z) ** 2 > visibleRange ** 2) return
      const phase = t * 3.8 + i * 7.1
      const chest = kind === 'chest'
      const r = chest ? 0.16 : 0.079
      const size = r * Math.max(0, Math.sin(phase)) ** 1.4
      const px = x + (chest ? 0.53 : 0.24) * Math.cos(i)
      const py = y + (chest || kind === 'ore' ? 1.54 : 1.22) + 0.17 * Math.sin(phase * 0.5)
      m.makeScale(size * 0.33, size * 1.43, size * 0.33).setPosition(px, py, z)
      if (size < 0.004) return
      color.set(jewel[items[i].rarity] || 0xfffbba)
      glints.setColorAt(glints.count, color)
      glints.setMatrixAt(glints.count++, m)
      m.makeScale(size, size * 0.28, size).setPosition(px, py, z)
      glints.setColorAt(glints.count, color)
      glints.setMatrixAt(glints.count++, m)
    })
    glints.instanceMatrix.needsUpdate = glints.instanceColor.needsUpdate = true
  }
  return update
}

function release(root) {
  const materials = new Set()
  root.traverse((o) => {
    o.geometry?.dispose()
    if (o.isInstancedMesh) o.dispose()
    if (Array.isArray(o.material)) o.material.forEach((m) => materials.add(m))
    else if (o.material) materials.add(o.material)
  })
  materials.forEach((m) => {
    m.map?.dispose()
    m.dispose()
  })
}

export function createWorld(scene, seed) {
  const root = new T.Group()
  root.name = 'Silverilla Island'
  const random = randomStream(seed ^ 0x923bc4a)
  let land, props
  // A deeply eroded island can lose access to its highlands. Reject those
  // candidates before allocating the sky, sea or vegetation instances.
  // Odd stride visits all 32-bit layouts, in deterministic seed order.
  for (let layout = seed >>> 0; ; layout = (layout + 0x9e3779b9) >>> 0) {
    land = buildLand(root, layout)
    props = populate(root, land, layout)
    if (props) break
    release(root)
    root.clear()
  }
  const updateGrass = meadow(root, land, seed)
  const sky = makeSky(root, scene, random)
  const sea = makeSea(root, land, sky)
  const cascade = makeFalls(root, land, random, sky)
  makeHorizon(root, random)
  makePeaks(root, random)
  growLedges(root, land, random)
  const animate = makeAtmosphere(root, random, land, props.items)
  scene.add(root)
  function crater(x, z, radius = 7, depth = 1.8) {
    // Damage overlays on partially mined nodes stay fixed to their faces.
    const pinned = props.items.filter(
      (o) => o.cut && !o.removed && Math.abs(o.x - x) < radius + 3 && Math.abs(o.z - z) < radius + 3
    )
    if (!land.impacts.excavate(x, z, radius, depth, pinned)) return false
    props.settle(x, z, radius)
    return true
  }
  function update(dt, elapsed, daylight = 1, player, phase = daylight * 0.5) {
    sky.update(elapsed, daylight, phase)
    sea.update(elapsed, daylight)
    cascade(elapsed, daylight)
    props.updateDetail(elapsed, player, dt)
    updateGrass(elapsed, player)
    animate(elapsed, daylight, player)
    land.updateMagma(elapsed)
  }
  update(0, 0, 1)
  function dispose() {
    scene.remove(root)
    sky.dispose()
    sea.dispose()
    release(root)
  }
  return { ...land, ...props, crater, update, dispose, sunDirection: sky.sun, moonDirection: sky.moon }
}
