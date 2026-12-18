import * as T from 'three'
import { Sculpt } from './models-mesh.js'

const { sin, cos, sqrt, exp, PI, min, max } = Math
const clamp = (v) => min(1, max(0, v))
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
const up = new T.Vector3(0, 1, 0)

// Axis +Y is the tail. Keep the alternating hazard bands legible against the sky.
function missile() {
  const root = new T.Group(),
    b = new Sculpt()
  const steel = 0x36384b,
    dark = 0x171624,
    red = 0xf33921,
    gold = 0xffb600
  b.oval(steel, 0, 0, 0, 1.74, 4.63, 1.74)
    .oval(red, 0, -3.47, 0, 1.15, 1.77, 1.15)
    .shape(
      0xe1e0db,
      [
        [-3.42, 1.21, 1.21, 0],
        [-2, 1.61, 1.61, 0],
        [-0.96, 1.76, 1.76, 0],
        [2.3, 1.68, 1.68, 0],
        [3.71, 1.14, 1.14, 0],
      ],
      12
    )
    .shape(
      dark,
      [
        [3.66, 1.22, 1.22, 0],
        [5, 1.33, 1.33, 0],
      ],
      12
    )
  for (let i = 0; i < 5; i++) {
    const y = i * 0.42 - 1.2
    b.shape(
      i % 2 ? dark : gold,
      [
        [y, 1.81, 1.81, 0],
        [y + 0.42, 1.81, 1.81, 0],
      ],
      12
    )
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    b.box(red, sin(a) * 1.78, 3.74, cos(a) * 1.78, 0.19, 3.46, 2.4, 0, 0, a).box(
      dark,
      sin(a) * 1.78,
      5.38,
      cos(a) * 1.78,
      0.23,
      0.43,
      2.4,
      0,
      0,
      a
    )
  }
  const casing = b.build(root)
  casing.material = casing.material.clone()
  casing.material.fog = false
  casing.material.emissive.setHex(0x341613)
  const jet = new T.Mesh(
    new T.ConeGeometry(1.15, 5.2, 8),
    new T.MeshBasicMaterial({ color: 0xfff2ae, fog: false })
  )
  jet.position.y = 7.2
  root.add(jet)
  return root
}

// A single, camera-independent mass of faceted clouds. Each cell carries
// incandescent heat or a soot tint and rolls around the cap's toroidal vortex.
function cloudLayer(root) {
  const mat = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 tint;
      void main(){
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        float facing=max(0.,dot(n,normalize(cameraPosition-p)));
        float diffuse=0.64+0.26*dot(n,vec3(-0.45,0.76,0.46));
        float rim=pow(1.-facing,3.);
        float fire=smoothstep(.55,1.,instanceColor.r);
        tint=instanceColor*(diffuse+.47*fire)+rim*vec3(.3,.084,.042);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`,
  })
  const cells = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat, 1800)
  cells.frustumCulled = false
  root.add(cells)
  let count = 0
  const matrix = new T.Matrix4(),
    color = new T.Color()
  function puff(x, y, z, r, h, hex) {
    if (r < 0.035) return
    matrix.makeScale(r, h, r)
    matrix.setPosition(x, y, z)
    cells.setMatrixAt(count, matrix)
    cells.setColorAt(count++, color.setHex(hex))
  }
  return {
    puff,
    flush() {
      cells.count = count
      cells.instanceMatrix.needsUpdate = true
      if (cells.instanceColor) cells.instanceColor.needsUpdate = true
      count = 0
    },
  }
}

// Full-frame bloom and a warm exposure shift over the existing sky. No offscreen passes.
function flareLayer(root) {
  const uniforms = { time: { value: -7 }, aspect: { value: 1 } }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      uniform float time,aspect;
      varying vec2 vUv;
      void main(){
        vec2 p=(vUv-.5)*vec2(aspect,1.);
        float r=length(p);
        float t=max(time,0.);
        float flash=time<0.?smoothstep(-.12,0.,time):1.-smoothstep(.09,.62,t);
        float core=exp(-5.*r*r)*exp(-.72*t);
        float streak=exp(-28.*abs(p.y)-1.9*abs(p.x)-1.47*t);
        float glow=.66*core+.82*streak;
        float shade=.13+smoothstep(.28,.99,r)*.51;
        float shock=.54*exp(-47.*abs(r-t*.87));
        vec3 dark=vec3(.19,.009,.016);
        vec3 hot=vec3(1.,.32,.04);
        vec3 c=mix(dark,hot,min(1.,glow*2.+shock));
        c=mix(c,vec3(1.,.97,.81),flash);
        float a=time<0.?flash:max(flash,clamp(shade+glow*.43+shock,0.,.89));
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  plane.frustumCulled = false
  plane.renderOrder = 999
  root.add(plane)
  return uniforms
}

export function createFinale(scene) {
  const root = new T.Group(),
    bomb = missile()
  root.name = 'Last broadcast'
  root.visible = false
  scene.add(root)
  root.add(bomb)
  const light = new T.PointLight(0xff803a, 0, 195, 1.55)
  root.add(light)
  const { puff, flush } = cloudLayer(root)
  const glare = flareLayer(root)
  const pressure = new T.Mesh(
    new T.RingGeometry(0.971, 1, 112),
    new T.MeshBasicMaterial({ color: 0xfff5b6, transparent: true, depthWrite: false, side: T.DoubleSide })
  )
  pressure.rotation.x = -PI / 2
  pressure.material.forceSinglePass = true
  root.add(pressure)
  const sparks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ fog: false }), 380)
  sparks.frustumCulled = false
  root.add(sparks)
  let seed = 13492
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const samples = Array.from({ length: 1800 }, () => ({
    a: rand() * PI * 2,
    r: rand(),
    h: rand(),
    f: rand(),
    l: rand(),
    v: rand(),
    k: rand(),
  }))
  const matrix = new T.Matrix4(),
    q = new T.Quaternion(),
    tint = new T.Color()
  const source = new T.Vector3(),
    bend = new T.Vector3(),
    target = new T.Vector3(0, 2.4, 11)
  const point = new T.Vector3(),
    direction = new T.Vector3(),
    scale = new T.Vector3()
  let tracking = false,
    savedFov,
    savedDensity,
    lastCamera,
    clouds
  function path(t, v) {
    v.copy(target)
      .lerp(source, t * t)
      .addScaledVector(bend, sin(PI * t) * t)
    v.y = target.y + 49 * t + 10 * sin(PI * t)
    return v
  }
  function descend(camera, player, left) {
    if (!tracking) {
      tracking = true
      camera.getWorldDirection(direction)
      direction.y = 0
      direction.normalize()
      bend.set(-direction.z, 0, direction.x).multiplyScalar(21)
      source.set(player.x, 0, player.z).addScaledVector(direction, 114)
    }
    const t = left / 7
    path(t, bomb.position)
    bomb.scale.setScalar(1.45)
    path(t + 0.002, direction)
      .sub(bomb.position)
      .normalize()
    bomb.quaternion.setFromUnitVectors(up, direction)
    bomb.rotateY(left * 2.84)
    light.position.copy(bomb.position)
    light.intensity = 220
    for (let i = 0; i < 155; i++) {
      const s = samples[i],
        life = i / 155
      const delay = 0.021 + life * 0.36
      path(t + delay, point)
      const r = 0.95 + s.v * (0.72 + 6 * life)
      const heat = life < 0.061 ? 0xffec85 : life < 0.17 ? 0xff6807 : life < 0.35 ? 0x984442 : 0x54485b
      const size = 1.23 * (1 - life * life) * (1 + life * 3)
      puff(point.x + r * cos(s.a), point.y + 2 * s.h, point.z + r * sin(s.a), size, size, heat)
    }
  }
  function fireColor(v) {
    return v < 0.12
      ? 0x352936
      : v < 0.24
        ? 0x58404a
        : v < 0.33
          ? 0x854034
          : v < 0.42
            ? 0xb63621
            : v < 0.53
              ? 0xff4108
              : v < 0.68
                ? 0xff7711
                : v < 0.81
                  ? 0xffb824
                  : v < 0.93
                    ? 0xffdc67
                    : 0xfffbc3
  }
  function burst(t) {
    const cx = target.x,
      cz = target.z
    const rise = 1 - exp(-0.65 * t),
      growth = 1 - exp(-1.5 * t)
    const height = 4 + 65 * rise + 8 * t,
      spread = 4 + 44 * growth + 3.7 * t
    const radius = 2 + 72 * t - 5 * t * t
    light.position.set(cx, 13 + height * 0.29, cz)
    light.intensity = 15600 * exp(-1.4 * t) + 3200
    pressure.position.set(cx, 3.3, cz)
    pressure.scale.setScalar(radius)
    pressure.material.opacity = 0.92 * (1 - smooth(1.46, 3, t))
    // Stem and the rolling incandescent cap.
    for (let i = 0; i < 680; i++) {
      const s = samples[i]
      const ring = i < 460
      const a = s.a + 0.11 * t
      const roll = s.h * PI * 2 + 1.84 * t
      const r = ring ? (0.65 + 0.23 * cos(roll) + s.v * 0.16) * spread : sqrt(s.r) * spread * 0.77
      const y = ring
        ? height + (0.31 * sin(roll) + s.r * 0.14 - 0.13) * spread
        : height + (0.36 - 0.29 * s.r + s.h * 0.15) * spread
      const size = (0.083 + 0.088 * s.f) * spread
      const heat = 1.25 - t * 0.163 - (0.64 * (y - height)) / spread - 0.44 * s.k - 0.07 * s.r
      puff(cx + r * cos(a), y, cz + r * sin(a), size, size * (0.82 + s.l * 0.41), fireColor(heat))
    }
    for (let i = 680; i < 925; i++) {
      const s = samples[i]
      const u = (s.h + t * 0.236) % 1,
        a = s.a + u * 4 + t * 0.54
      const width = (0.14 + 0.25 * (2 * u - 1) ** 2) * spread
      const r = sqrt(s.r) * width
      const size = (0.075 + 0.093 * s.f) * spread
      puff(
        cx + r * cos(a),
        u * height,
        cz + r * sin(a),
        size,
        size * 1.27,
        fireColor(1.34 - 0.17 * t - 0.54 * s.v + 0.17 * sin(u * 13 - t * 3))
      )
    }
    // Dust rolls along the ground, with a distinct pressure front racing ahead.
    for (let i = 925; i < 1560; i++) {
      const s = samples[i],
        shock = i < 1120
      const a = s.a
      const r = shock ? radius * (1 - s.r * 0.083) : (0.35 + s.r * 0.65) * min(92, radius * 0.84)
      const y = (shock ? 1.2 : 3) + s.f * (shock ? 2.1 : 7.2)
      const size = shock ? (1.6 + 3 * s.h) * (1 - smooth(1.52, 3.2, t)) : (2.7 + 6.5 * s.h) * growth
      const heat = shock ? 0xffe6a3 : fireColor(1.18 - 0.14 * t - 0.47 * s.v - 0.35 * s.r)
      puff(cx + r * cos(a), y, cz + r * sin(a), size, size * (shock ? 0.73 : 1.34), heat)
    }
    // A narrow collar of condensed vapor catches the light halfway up the stem.
    const collar = smooth(0.71, 1.85, t)
    for (let i = 1560; i < 1760; i++) {
      const s = samples[i]
      const a = s.a + t * 0.42,
        r = (0.54 + s.r * 0.065) * spread
      const size = (1.04 + 1.72 * s.l) * collar
      puff(
        cx + cos(a) * r,
        height * 0.53 + sin(a * 5) * 0.89 + s.h * 1.31,
        cz + sin(a) * r,
        size,
        size * 0.53,
        s.h > 0.6 ? 0xffd290 : 0xf89646
      )
    }
    // Ballistic trails carry fragments away from the mushroom cloud.
    let n = 0
    for (let i = 0; i < 380; i++) {
      const s = samples[1400 + i],
        age = t - s.h * 0.63
      if (age <= 0) continue
      const speed = 10 + s.r * 61
      const vx = cos(s.a) * speed,
        vz = sin(s.a) * speed,
        vy = 15 + 57 * s.f
      const y = 3 + age * (vy - 13 * age)
      if (y < 0) continue
      point.set(cx + age * vx, y, cz + age * vz)
      q.setFromUnitVectors(up, direction.set(vx, vy - 26 * age, vz).normalize())
      const r = 0.14 + 0.39 * s.l
      scale.set(r, r * (s.k < 0.64 ? 12 : 1.8), r)
      sparks.setMatrixAt(n, matrix.compose(point, q, scale))
      sparks.setColorAt(n++, tint.setHex(s.k < 0.4 ? 0xfff6ac : s.k < 0.64 ? 0xff861c : 0x342435))
    }
    sparks.count = n
    if (n) sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true
  }
  function cutaway(camera, t) {
    if (savedFov === undefined) {
      lastCamera = camera
      savedFov = camera.fov
      savedDensity = scene.fog?.density
      clouds = scene.getObjectByName('Clouds')
      if (clouds) clouds.visible = false
    }
    if (scene.fog) scene.fog.density = 0.0023
    const pull = 1 - exp(-t * 0.74),
      shake = exp(-1.58 * t) * 2.7
    const radius = (111 + 128 * pull) * max(1, 0.87 / camera.aspect)
    const a = 0.65 - t * 0.114
    camera.position.set(
      sin(a) * radius + shake * sin(63 * t),
      77 + 41 * pull + shake * cos(55 * t),
      cos(a) * radius + 11
    )
    camera.fov = 46 + 6 * pull
    camera.updateProjectionMatrix()
    camera.lookAt(0, 10 + 42 * pull, 11)
  }
  function update(camera, player, secondsRemaining) {
    if (secondsRemaining > 7) return clear()
    root.visible = true
    const before = secondsRemaining > 0
    bomb.visible = before
    sparks.visible = pressure.visible = !before
    glare.time.value = -secondsRemaining
    glare.aspect.value = camera.aspect
    if (before) descend(camera, player, secondsRemaining)
    else {
      const time = min(4.5, -secondsRemaining)
      cutaway(camera, time)
      burst(time)
    }
    flush()
  }
  function clear() {
    root.visible = false
    tracking = false
    if (savedFov !== undefined) {
      lastCamera.fov = savedFov
      lastCamera.updateProjectionMatrix()
      if (scene.fog && savedDensity !== undefined) scene.fog.density = savedDensity
      if (clouds) clouds.visible = true
      clouds = null
      savedFov = undefined
    }
  }
  return { update, clear }
}
