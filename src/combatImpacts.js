import * as T from 'three'

// GPU cost remains two instanced draws even after a crowd gets caught in a blast.
// The independently cycled pools let wet paint outlive airborne particles.
export function createImpacts(root, world, seed) {
  const limit = 850,
    stains = 440
  const box = new T.BoxGeometry(1, 1, 1)
  function batch(count) {
    const mesh = new T.InstancedMesh(box, new T.MeshBasicMaterial(), count)
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count = 0
    root.add(mesh)
    return mesh
  }
  const spray = batch(limit),
    ground = batch(stains)
  const fragments = Array.from({ length: limit }, () => ({ life: 0 }))
  const drops = Array.from({ length: stains }, () => ({ life: 0 }))
  let head = 0,
    paint = 0,
    state = seed ^ 0x618113
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const matrix = new T.Matrix4(),
    color = new T.Color(),
    v = new T.Vector3(),
    s = new T.Vector3(),
    q = new T.Quaternion()
  const yAxis = new T.Vector3(0, 1, 0)
  const colors = [0x67162b, 0xa01730, 0xe21932, 0xff3842, 0xbf0825]

  function fragment(x, y, z, vx, vy, vz, size, life, tint, wet) {
    const p = fragments[head]
    head = (head + 1) % limit
    Object.assign(p, { x, y, z, vx, vy, vz, size, life, duration: life, tint, wet })
  }
  function splat(x, z, r) {
    const y = world.height(x, z)
    if (y < 0.02) return
    const p = drops[paint]
    paint = (paint + 1) % stains
    p.x = x
    p.z = z
    p.y = y + 0.03
    p.size = r
    p.life = 8 + rand() * 8
    p.tint = rand() > 0.4 ? 0x9d0c26 : 0x6f162a
  }
  function blood(a, amount, source) {
    const giant = a.kind === 'gorilla',
      heavy = amount >= 22
    const count = a.hp === 0 ? 49 : heavy ? 30 : giant ? 7 : 12
    const y = a.y + (giant ? 3.4 * a.size : a.kind === 'shark' ? 0.55 : 1.24)
    const base = rand() * Math.PI * 2
    for (let i = 0; i < count; i++) {
      const angle = base + (rand() - 0.5) * (heavy ? 6.28 : 2.55)
      const vx = Math.sin(angle),
        vz = Math.cos(angle)
      const launch = (heavy ? 3 : 1.2) + rand() * (giant ? 9 : 6)
      const radius = giant ? 2.66 * a.size : 0.32
      fragment(
        a.x + vx * radius,
        y + rand() * 0.86 - 0.4,
        a.z + vz * radius,
        launch * vx,
        rand() * 8 - 1,
        launch * vz,
        (giant ? 0.11 : 0.062) + rand() * (heavy ? 0.17 : 0.11),
        0.42 + rand() * 0.61,
        colors[i % colors.length],
        true
      )
    }
    if (a.hp === 0) splat(a.x, a.z, 1.25)
  }
  function heal(a, amount) {
    for (let i = 0; i < 13; i++) {
      const angle = i * 2.4
      fragment(
        a.x + 0.43 * Math.sin(angle),
        a.y + 0.57 + rand(),
        a.z + 0.43 * Math.cos(angle),
        Math.sin(angle) * 0.56,
        1.4 + rand(),
        Math.cos(angle) * 0.56,
        0.12,
        0.52,
        amount ? 0x7eff72 : 0xffdc66,
        false
      )
    }
  }
  function tick(dt) {
    let count = 0
    for (const p of fragments) {
      if (p.life <= 0 || (p.life -= dt) <= 0) continue
      if (p.wet) p.vy -= 23 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      if (p.wet && p.y < world.height(p.x, p.z) + 0.04) {
        if (rand() < 0.56) splat(p.x, p.z, p.size * (1 + rand() * 1.72))
        p.life = 0
        continue
      }
      const r = p.size * Math.min(1, p.life * 6)
      q.setFromUnitVectors(yAxis, v.set(p.vx, p.vy, p.vz).normalize())
      s.set(r, r * (p.wet ? 2.09 : 1), r)
      spray.setMatrixAt(count, matrix.compose(v.set(p.x, p.y, p.z), q, s))
      spray.setColorAt(count++, color.setHex(p.tint))
    }
    spray.count = count
    if (count) spray.instanceMatrix.needsUpdate = spray.instanceColor.needsUpdate = true
    count = 0
    for (const p of drops) {
      if (p.life <= 0 || (p.life -= dt) <= 0) continue
      const size = p.size * Math.min(1, p.life * 0.5)
      ground.setMatrixAt(count, matrix.makeScale(size, 0.052, size * 0.79).setPosition(p.x, p.y, p.z))
      ground.setColorAt(count++, color.setHex(p.tint))
    }
    ground.count = count
    if (count) ground.instanceMatrix.needsUpdate = ground.instanceColor.needsUpdate = true
  }
  return { tick, blood, heal }
}

export function createAura(root) {
  const flare = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { pulse: { value: 0 }, size: { value: 1 } },
      vertexShader: `
      varying vec2 local;
      uniform float size;
      void main(){
        local=position.xy;
        vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        center.xy+=vec2(9.,9.7)*local*size;
        gl_Position=projectionMatrix*center;
      }`,
      fragmentShader: `
      varying vec2 local;
      uniform float pulse;
      void main(){
        float glow=1.-smoothstep(.05,1.,length(local));
        gl_FragColor=vec4(1.,.066,.012,pulse*glow*glow);
      }`,
    })
  )
  flare.frustumCulled = false
  root.add(flare)
  return function aura(boss, t) {
    flare.visible = boss.hp > 0 && boss.raging
    if (!flare.visible) return
    flare.position.set(
      boss.x,
      boss.y - boss.immersion + boss.size * (boss.action === 'drum' ? 5.5 : 3.5),
      boss.z
    )
    flare.material.uniforms.size.value = boss.size
    flare.material.uniforms.pulse.value = 0.48 + 0.14 * Math.sin(t * 11)
  }
}
