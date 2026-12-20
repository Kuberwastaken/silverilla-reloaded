import * as T from 'three'

const { hypot, abs, floor, max, min, sin, cos } = Math
const { smoothstep } = T.MathUtils
const capacity = 28,
  half = 6,
  width = half * 2 + 1
const lifetime = 9.5,
  cooling = 7
const integrity = { tree: 6, chest: 8, ore: 3 }

// Each patch duplicates just the affected triangles of the island's
// one-metre height field. A single draw handles every spill in an eruption.
// Radius, uphill resistance, cooling and contact damage share a profile.
function field() {
  const geo = new T.BufferGeometry()
  const count = width * width * capacity
  const xyz = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const origin = new T.BufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  const born = new T.BufferAttribute(new Float32Array(count), 1).setUsage(T.DynamicDrawUsage)
  const indices = []
  for (let i = 0; i < count; i++) {
    if ((i + 1) % width === 0 || i % (width * width) >= width * (width - 1)) continue
    indices.push(i, i + width, i + 1, i + 1, i + width, i + width + 1)
  }
  geo.setIndex(indices)
  geo.setAttribute('position', xyz)
  geo.setAttribute('origin', origin)
  geo.setAttribute('born', born)
  geo.setDrawRange(0, 0)
  const clock = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: `
      attribute vec4 origin;
      attribute float born;
      uniform float clock;
      varying vec3 offset;
      varying vec3 info;
      void main(){
        offset=position-origin.xyz;
        info=vec3(clock-born,origin.w,position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(0.,.051,0.),1.);
      }`,
    fragmentShader: `
      varying vec3 offset;
      varying vec3 info;
      float hash(vec2 p){
        vec3 p3=fract(p.xyx*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      void main(){
        if(info.z<.046)discard;
        float t=info.x;
        float flow=.22+.78*smoothstep(0.,2.8,t);
        float radius=info.y*flow;
        float distanceFromSource=length(offset.xz)+max(offset.y,0.)*.92+max(-offset.y,0.)*.17;
        float d=distanceFromSource/max(radius,.001);
        if(d>1.32)discard;
        vec2 p=floor(offset.xz*11.)/11.;
        float cell=hash(floor(p*2.65));
        float fleck=hash(p*31.);
        float edge=d+.055*(.5-cell)+.042*sin(7.*p.x+2.74*p.y);
        float cooling=smoothstep(4.8,${cooling.toFixed(1)},t);
        float heat=1.-cooling;
        float alive=1.-smoothstep(7.8,${lifetime.toFixed(1)},t);
        float drift=sin(p.x*4.+t*2.3)+cos(p.y*5.-t*1.4);
        float crust=cell*.56+fleck*.26+d*.24+.12*drift;
        float split=1.-smoothstep(.58,.78,crust+cooling*.78);
        vec3 charred=mix(vec3(.029,.016,.026),vec3(.136,.052,.042),cell);
        vec3 magma=mix(vec3(1.,.038,.002),vec3(1.,.72,.054),smoothstep(.19,.94,split+.12*drift));
        vec3 color=mix(charred,magma,(.07+split*.93)*heat);
        color+=vec3(.86,.053,.003)*heat*(1.-smoothstep(.012,.097,abs(edge-.96)));
        float alpha=1.-smoothstep(.983,1.033,edge);
        float glow=.48*heat*(1.-smoothstep(.88,1.32,d));
        color=mix(vec3(1.,.068,.006),color,alpha);
        gl_FragColor=vec4(color,max(glow,alpha)*alive);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Cooling lava'
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 1
  function rebuild(pools, height) {
    let i = 0
    for (const p of pools) {
      const cx = Math.round(p.x),
        cz = Math.round(p.z)
      const base = height(p.x, p.z)
      p.y = base
      for (let z = cz - half; z <= cz + half; z++)
        for (let x = cx - half; x <= cx + half; x++) {
          xyz.setXYZ(i, x, height(x, z), z)
          origin.setXYZW(i, p.x, base, p.z, p.radius)
          born.setX(i++, p.start)
        }
    }
    for (const attr of [xyz, origin, born]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, i * attr.itemSize)
      attr.needsUpdate = true
    }
    geo.setDrawRange(0, pools.length * (width - 1) ** 2 * 6)
  }
  return { mesh, rebuild, clock }
}

export function createVolcanicImpact(scene, world, battle, player, cracks, damage, seed, burst) {
  const terrain = field()
  const sparks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), capacity * 12)
  sparks.name = 'Lava embers'
  sparks.visible = sparks.frustumCulled = false
  sparks.count = 0
  const pools = []
  const matrix = new T.Matrix4(),
    color = new T.Color()
  scene.add(terrain.mesh, sparks)
  const height = (x, z) => world.height(x, z)
  let time = 0,
    revision = -1,
    dirty = false,
    nextTick = 0
  function wet(x, z) {
    return height(x, z) <= 0.046 || world.biome?.(x, z) === 'water'
  }
  function strike(obj, center, radius) {
    if (obj.removed || !Object.hasOwn(integrity, obj.kind)) return
    const dx = obj.x - center.x,
      dz = obj.z - center.z
    if (abs(dx) > radius + 1 || abs(dz) > radius + 1) return
    const d = hypot(dx, dz, (obj.y ?? height(obj.x, obj.z)) - center.y)
    const intensity = 1 - d / (radius + (obj.r || 0.36))
    if (intensity <= 0 || wet(obj.x, obj.z)) return
    const total = integrity[obj.kind]
    obj.cut = (obj.cut || 0) + max(1, Math.ceil(total * intensity * 1.68))
    if (obj.cut >= total) {
      cracks.remove(obj)
      world.remove(obj, true, center)
      burst('chop', obj.x, obj.y + 0.8, obj.z)
    } else if (obj.kind === 'tree') world.chop(obj, obj.cut / total, center)
    else cracks.hit(obj, obj.cut / total)
  }
  function impact(x, z, size) {
    if (wet(x, z)) return true
    const center = { x, y: height(x, z), z }
    const blast = 4 * size
    for (const tree of world.trees) strike(tree, center, blast)
    for (const item of world.items) strike(item, center, blast)
    // A shallow scorch exposes the soil and clears grass through the
    // terrain's normal revision path. Permanent vents and the ship berth
    // are already protected by world.crater.
    world.crater?.(x, z, size * 2.82, size * 0.23)
    if (size >= 1.18) {
      if (pools.length >= capacity) pools.shift()
      pools.push({
        ...center,
        start: time,
        radius: min(4, 2.14 * size),
        phase: (((seed >>> 0) % 197) + x * 4.06 - z * 2.27) % 31,
      })
      dirty = true
    }
    return false
  }
  function burning(a) {
    if (!a?.hp || a.boat) return
    for (const p of pools) {
      if (time - p.start >= cooling) continue
      const dx = a.x - p.x,
        dz = a.z - p.z
      if (dx * dx + dz * dz > p.front * p.front) continue
      const ground = height(a.x, a.z)
      if (abs(a.y - ground) > 0.51 || wet(a.x, a.z)) return
      const dy = ground - p.y
      if (hypot(dx, dz) + max(0, dy) * 0.92 + max(0, -dy) * 0.17 > p.front) continue
      if (a === player) damage(11, 'Molten lava')
      else battle.hit(a, 13, 'Molten lava')
      return
    }
  }
  function update(dt) {
    time += dt
    if (!pools.length) return
    while (pools.length && time - pools[0].start >= lifetime) {
      pools.shift()
      dirty = true
    }
    terrain.mesh.visible = pools.length > 0
    terrain.clock.value = time
    const current = world.impacts?.revision ?? 0
    if (dirty || revision !== current) {
      terrain.rebuild(pools, height)
      revision = current
      dirty = false
    }
    let n = 0
    for (const p of pools) {
      const age = time - p.start
      p.front = p.radius * (0.22 + 0.78 * smoothstep(age, 0, 2.8))
      if (age >= cooling || hypot(p.x - player.x, p.z - player.z) > 78) continue
      for (let i = 0; i < 12; i++) {
        const u = (age * (0.57 + 0.08 * (i % 6)) + 0.217 * i) % 1
        const angle = i * 2.39996 + p.phase
        const radius = p.front * (0.21 + 0.068 * (i % 10))
        const x = p.x + cos(angle) * radius,
          z = p.z + sin(angle) * radius
        const floor = height(x, z)
        if (floor <= 0.046 || floor > p.y + p.front - radius) continue
        const s = 0.108 * (1 - u) * (1 - smoothstep(age, 5, 7))
        matrix
          .makeScale(s, s * 1.6, s)
          .setPosition(
            x + 0.18 * sin(angle + u * 4),
            floor + 0.11 + u * (1.26 + 0.22 * (i % 4)),
            z + 0.27 * u
          )
        sparks.setMatrixAt(n, matrix)
        sparks.setColorAt(n++, color.set(i % 3 === 0 ? 0xffec71 : 0xff6317))
      }
    }
    sparks.count = n
    sparks.visible = n > 0
    if (n) sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true
    // A shared pulse prevents overlapping pools stacking damage per frame.
    if (time >= nextTick) {
      nextTick = time + 0.45
      burning(player)
      burning(battle.boss)
      for (const h of battle.humans) burning(h)
    }
  }
  function dispose() {
    for (const m of [terrain.mesh, sparks]) {
      m.removeFromParent()
      m.geometry.dispose()
      m.material.dispose()
    }
    sparks.dispose()
    pools.length = 0
  }
  return { impact, update, dispose, wet }
}
