import * as T from 'three'

// Project a spring-fed sheet over the actual cliff. The current accelerates
// over the lip. Spray and low foamy rapids spread into the lagoon at its foot.
export function makeFalls(root, land, random, sky) {
  if (!land.fall) return () => {}
  const { x, z, y, width, dx, dz } = land.fall
  const pos = [],
    uv = [],
    index = []
  const nx = 32,
    nz = 48
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const t = j / nz,
        u = i / nx
      const v = t * 15 - 5
      const spread = 1 + 0.54 * T.MathUtils.smoothstep(v, 3, 10)
      const side = (u - 0.5) * (width - 1.4) * spread
      const px = x + side * dz + v * dx,
        pz = z - side * dx + v * dz
      const h = Math.max(0.055, land.height(px, pz) + 0.14)
      const arc = 0.32 * Math.sin(Math.PI * T.MathUtils.clamp(v / 5, 0, 1))
      pos.push(px + arc * dx, h, pz + arc * dz)
      uv.push(u, (v + y - h) / (y + 11))
      const n = j * (nx + 1) + i
      if (i < nx && j < nz) index.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  const uniforms = {
    time: { value: 0 },
    light: { value: 1 },
    horizon: sky.uniforms.horizon,
    mist: { value: 0.004 },
  }
  const curtain = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
      varying vec2 tile;
      varying float distanceToCamera;
      void main(){
        tile=uv;
        distanceToCamera=distance(position,cameraPosition);
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 tile;
      varying float distanceToCamera;
      uniform float time,light,mist;
      uniform vec3 horizon;
      void main(){
        float u=floor(tile.x*58.)/58.;
        float v=tile.y;
        float stripe=sin(u*63.)*.63+.37*cos(u*141.);
        float current=sin(41.*v-time*8.+.64*stripe+u*71.);
        float water=.48+.23*stripe+.12*current+.17*cos(u*279.+time*.8);
        float t=1.-smoothstep(.06,.22,min(tile.x,1.-tile.x));
        float white=smoothstep(.78,.93,v)+.31*smoothstep(.8,1.,current)+.43*t;
        vec3 color=mix(vec3(.018,.33,.55),vec3(.43,.94,1.),water);
        color=mix(color,vec3(.94,1.,.99),clamp(white,.0,1.));
        color*=mix(vec3(.12,.18,.36),vec3(1.),light);
        float fog=distanceToCamera*mist;
        gl_FragColor=vec4(mix(color,horizon,1.-exp(-fog*fog)),1.);
        #include <colorspace_fragment>
      }`,
    })
  )
  curtain.onBeforeRender = (r, s) => {
    uniforms.mist.value = s.fog?.density ?? 0.004
  }
  root.add(curtain)
  const foam = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xd7fff9 }),
    74
  )
  const samples = Array.from({ length: foam.count }, () => [random(), random(), random()])
  const matrix = new T.Matrix4()
  foam.frustumCulled = false
  root.add(foam)
  return (t, light) => {
    uniforms.time.value = t
    uniforms.light.value = light
    foam.material.color.setRGB(0.69, 0.98, 1).multiplyScalar(0.1 + 0.9 * light)
    for (let i = 0; i < samples.length; i++) {
      const [a, b, c] = samples[i]
      const age = (t * (0.51 + b * 0.61) + a) % 1
      const size = (1 - age * 0.77) * (0.44 + c * 0.96)
      const side = (b - 0.5) * width * (1 + age * 0.43),
        along = 5 + age * (1 + b * 5)
      const py = age * (1 - age) * (c * 7 + 1)
      matrix
        .makeScale(size * 1.35, size * 0.88, size)
        .setPosition(x + side * dz + along * dx, py, z - side * dx + along * dz)
      foam.setMatrixAt(i, matrix)
    }
    foam.instanceMatrix.needsUpdate = true
  }
}
