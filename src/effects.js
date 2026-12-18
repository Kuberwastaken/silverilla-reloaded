import * as T from 'three'
import { createForearm } from './models.js'
import { Sculpt } from './models-mesh.js'
const { sin, cos, random } = Math

export function makeTorch() {
  const root = new T.Group(),
    palm = new T.Group()
  root.add(palm)
  const b = new Sculpt()
  const hand = createForearm()
  hand.scale.x = -1
  palm.add(hand)
  b.shard(0x784325, [0, -0.18, -0.014], [0, 0.37, -0.184], 0.044, 0.044, 7, 1.42)
  for (let i = 0; i < 5; i++) {
    b.oval(
      i % 2 ? 0x422327 : 0x82432b,
      0,
      0.22 + i * 0.04,
      -0.15 - i * 0.01,
      0.062 + i * 0.008,
      0.042,
      0.065 + i * 0.008,
      i % 2 ? 0.13 : -0.14
    )
    if (i > 2)
      b.oval(0xff6a19, 0, 0.205 + i * 0.04, -0.15 - i * 0.01, 0.065 + i * 0.007, 0.021, 0.068 + i * 0.007)
  }
  b.build(palm)
  const flame = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 44)
  const m = new T.Matrix4(),
    color = new T.Color()
  const glow = new T.Mesh(
    new T.PlaneGeometry(0.75, 0.85),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 v; void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; void main(){float r=length(v); gl_FragColor=vec4(1.,.39,.045,.52*pow(max(0.,1.-r*2.),2.));}`,
    })
  )
  glow.position.set(0, 0.49, -0.08)
  palm.add(flame, glow)
  root.userData.lit = (active) => {
    flame.visible = glow.visible = active
  }
  root.userData.advance = (t, speed) => {
    palm.position.set(-0.531 + 0.012 * cos(9 * t) * speed, -0.443 + 0.015 * speed * sin(18 * t), -0.728)
    glow.scale.setScalar(0.98 + 0.09 * sin(29 * t))
    for (let i = 0; i < 44; i++) {
      const spark = i >= 36,
        f = (t * (spark ? 0.89 : 1.7) + i * 0.267) % 1
      const r = spark ? 0.117 : (0.02 + (i % 6) * 0.013) * (1 - 0.56 * f)
      const s = (spark ? 0.016 : 0.066) * (1 - f * 0.85)
      const x = r * sin(i * 7) + 0.028 * f * sin(t * 13 + f * 3)
      const y = 0.388 + f * (spark ? 0.51 : 0.245 + 0.081 * cos(i * 2)) + 0.014 * sin(11 * t + i)
      m.makeScale(s, s * 1.59, s).setPosition(x, y, -0.193 + r * cos(i * 7) - 0.037 * f)
      flame.setMatrixAt(i, m)
      const heat = f * 0.72 + r * 4 + 0.09 * sin(i)
      flame.setColorAt(
        i,
        color.set(
          spark
            ? 0xffb52d
            : heat < 0.2
              ? 0xfff6b2
              : heat < 0.43
                ? 0xffdd56
                : heat < 0.65
                  ? 0xff9423
                  : heat < 0.84
                    ? 0xff5911
                    : 0xff3c19
        )
      )
    }
    flame.instanceMatrix.needsUpdate = flame.instanceColor.needsUpdate = true
  }
  return root
}

export function effects(scene) {
  const pool = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 400)
  pool.frustumCulled = false
  const particles = [],
    matrix = new T.Matrix4(),
    c = new T.Color()
  const ring = new T.RingGeometry(0.94, 1, 36)
  const warning = new T.MeshBasicMaterial({
    color: 0xff4d18,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.87,
    depthWrite: false,
  })
  const fire = new T.IcosahedronGeometry(0.68, 0),
    hot = new T.MeshBasicMaterial({ color: 0xff7021 })
  const stones = [],
    all = []
  scene.add(pool)
  const palette = {
    hit: [0xff5436, 0xffffab],
    chop: [0xb66635, 0xffcb80],
    loot: [0xffd842, 0xffffef],
    slam: [0xffad46, 0xd1814e],
    fire: [0xff4708, 0xffbc22],
    splash: [0x89eeff, 0xffffff],
  }
  function burst(type, x, y, z) {
    const colors = palette[type]
    if (!colors) return
    for (let i = 0; i < (type === 'fire' ? 42 : 15) && particles.length < 400; i++) {
      particles.push({
        x,
        y,
        z,
        dx: (random() - 0.5) * 8,
        dy: random() * 6,
        dz: (random() - 0.5) * 8,
        life: 0.33 + random() * 0.46,
        size: 0.08 + random() * 0.14,
        color: colors[i % 2],
      })
    }
  }
  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= dt
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      p.dy -= 14 * dt
      p.x += dt * p.dx
      p.y += dt * p.dy
      p.z += dt * p.dz
    }
    pool.count = particles.length
    particles.forEach((p, i) => {
      const s = p.size * p.life
      pool.setMatrixAt(i, matrix.makeScale(s, s * 1.3, s).setPosition(p.x, p.y, p.z))
      pool.setColorAt(i, c.set(p.color))
    })
    pool.instanceMatrix.needsUpdate = true
    if (pool.instanceColor) pool.instanceColor.needsUpdate = true
    for (let i = stones.length - 1; i >= 0; i--) {
      const rock = stones[i],
        { mesh, circle, x, y, z, v, onHit } = rock
      rock.age += dt
      const f = rock.age / rock.duration
      mesh.position.set(v.x + (x - v.x) * f, v.y + (y - v.y) * f + 136 * f * (1 - f), v.z + (z - v.z) * f)
      circle.scale.setScalar(3.85 + 0.24 * sin(f * 36))
      if (random() < 0.36) burst('slam', mesh.position.x, mesh.position.y, mesh.position.z)
      if (f >= 1) {
        mesh.visible = circle.visible = false
        stones.splice(i, 1)
        burst('fire', x, y, z)
        onHit(x, y, z)
      }
    }
  }
  function lava(v, x, y, z, duration, onHit) {
    let pair = all.find((a) => !a.mesh.visible)
    if (!pair) {
      const mesh = new T.Mesh(fire, hot),
        circle = new T.Mesh(ring, warning)
      circle.rotation.x = -Math.PI / 2
      scene.add(mesh, circle)
      pair = { mesh, circle }
      all.push(pair)
    }
    pair.mesh.visible = pair.circle.visible = true
    pair.circle.position.set(x, y + 0.22, z)
    stones.push({ ...pair, age: 0, v, x, y, z, duration, onHit })
  }
  const fruit = new Sculpt()
  fruit
    .oval(0xec2626, 0, 0, 0, 0.22, 0.215, 0.21)
    .oval(0xff8850, 0.06, 0.08, 0.164, 0.05, 0.056, 0.04)
    .shard(0x5a3825, [0, 0.15, 0], [0.02, 0.32, 0.02], 0.025)
    .oval(0x7bdb28, 0.109, 0.248, 0, 0.125, 0.048, 0.073, 0.46)
  const prototype = fruit.build(new T.Group())
  const apples = new T.Group()
  scene.add(apples)
  function apple(tree, p) {
    const a = Math.atan2(p.x - tree.x, p.z - tree.z)
    const obj = prototype.clone()
    apples.add(obj)
    let born
    return {
      kind: 'apple',
      x: tree.x + Math.sin(a),
      z: tree.z + Math.cos(a),
      y: tree.y + 0.37,
      update(t, player) {
        born ??= t
        const age = t - born
        obj.position.set(this.x, this.y + Math.max(0, 3 - 7 * age * age) + 0.083 * sin(age * 5), this.z)
        obj.rotation.y = age * 2.7
        return age > 0.68 && Math.hypot(player.x - this.x, player.z - this.z) < 1.9
      },
      remove() {
        this.removed = true
        obj.removeFromParent()
      },
    }
  }
  function clear() {
    particles.length = stones.length = 0
    all.forEach((p) => (p.mesh.visible = p.circle.visible = false))
    apples.clear()
  }
  return { burst, update, lava, clear, apple }
}
