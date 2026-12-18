import * as T from 'three'
import { randomStream } from './worldTexture.js'

const tau = Math.PI * 2

// Tiny periodic noise field. Three octaves create the luminous clouds and
// intervening dust lanes of the night sky, projected on a tilted great circle.
function dust() {
  const data = new Uint8Array(128 * 128),
    random = randomStream(0x2cd822)
  for (let i = 0; i < data.length; i++) data[i] = random() * 256
  const tex = new T.DataTexture(data, 128, 128, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

function stars(root, uniforms) {
  const xyz = [],
    tints = [],
    random = randomStream(0x5ac19)
  const color = new T.Color()
  const orientation = new T.Vector3(0.65, -0.32, 0.68).normalize()
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), orientation)
  const point = new T.Vector3()
  for (let i = 0; i < 5500; i++) {
    const angle = tau * random(),
      y = (2 * random() - 1) * (i < 2900 ? 1 : random() * 0.29)
    const r = Math.sqrt(1 - y * y)
    point.set(Math.cos(angle) * r, y, Math.sin(angle) * r).applyQuaternion(q)
    xyz.push(point.x, point.y, point.z)
    color.set(random() < 0.16 ? 0xffdfb0 : random() < 0.55 ? 0xacccff : 0xffffff)
    color.multiplyScalar(0.28 + random() ** 4 * 1.05)
    tints.push(color.r, color.g, color.b)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('tint', new T.Float32BufferAttribute(tints, 3))
  const points = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float night, time;
      uniform vec3 moon;
      attribute vec3 tint;
      varying vec3 vTint;
      void main(){
        vec3 ray=mat3(modelMatrix)*position;
        float power=night*smoothstep(.02,.32,ray.y)*smoothstep(.068,.18,distance(ray,moon));
        vTint=tint*power*(.79+.21*sin(2.*time+position.y*525.));
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*ray,1.)).xyww;
        gl_PointSize=1.+1.48*smoothstep(.48,1.24,tint.b);
      }`,
      fragmentShader: `
      varying vec3 vTint;
      void main() {
        float alpha=1.-smoothstep(.15,.58,length(gl_PointCoord-.5));
        gl_FragColor=vec4(vTint,alpha);
        #include <colorspace_fragment>
      }`,
    })
  )
  points.frustumCulled = false
  points.renderOrder = -8
  root.add(points)
  return points
}

export function makeSky(root, scene, random) {
  const fog = new T.FogExp2(0xa8edf9, 0.0056)
  const original = scene.fog
  scene.fog = fog
  const zenith = new T.Color()
  const sun = new T.Vector3(),
    moon = new T.Vector3()
  const uniforms = {
    horizon: { value: fog.color },
    zenith: { value: zenith },
    sun: { value: sun },
    moon: { value: moon },
    daylight: { value: 1 },
    night: { value: 0 },
    twilight: { value: 0 },
    time: { value: 0 },
    dust: { value: dust() },
    band: { value: new T.Vector3() },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 24, 16),
    new T.ShaderMaterial({
      depthWrite: false,
      side: T.BackSide,
      uniforms,
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
      fragmentShader: `
      uniform vec3 horizon,zenith,sun,moon,band;
      uniform float daylight,night,twilight,time;
      uniform sampler2D dust;
      varying vec3 ray;
      float spot(vec2 p, vec2 center, float size) {
        return 1.-smoothstep(.78,1.,length(p-center)/size);
      }
      void main(){
        vec3 r=normalize(ray);
        float elevation=max(0.,r.y);
        vec3 sky=mix(horizon,zenith,sqrt(smoothstep(0.,.76,elevation)));
        float ds=length(r-sun);
        float dm=length(r-moon);
        // A pink belt opposite the sun and a gold band around the horizon.
        float flare=1.-smoothstep(0.,1.85,ds);
        vec3 violet=mix(vec3(.31,.065,.50),vec3(1.,.14,.19),flare);
        float belt=smoothstep(.01,.21,elevation)*(1.-smoothstep(.22,.65,elevation));
        sky=mix(sky,violet,twilight*belt*.83);
        sky+=vec3(1.,.27,.025)*twilight*flare*(1.-smoothstep(.05,.34,elevation));
        vec3 sunlight=mix(vec3(1.,.84,.46),vec3(1.,.36,.09),twilight);
        float sunPower=smoothstep(-.22,.044,sun.y);
        sky+=sunlight*sunPower*(.56*pow(max(0.,1.-ds),5.)+.91*pow(max(0.,1.-ds),19.));
        vec3 disc=mix(vec3(1.,.48,.16),vec3(1.,1.,.78),smoothstep(-.082,.02,r.y-sun.y));
        sky=mix(sky,disc*1.45,(1.-smoothstep(.087,.09,ds))*sunPower);
        if(night>.012) {
          float arc=dot(r,band);
          vec3 east=normalize(cross(band,vec3(0.,1.,0.)));
          float span=atan(dot(r,east),dot(r,cross(east,band)));
          vec2 u=vec2(span/6.283185,arc*.21);
          float clouds=texture2D(dust,u).r*.58+texture2D(dust,u*2.).r*.26+texture2D(dust,u*5.).r*.16;
          float rim=arc+.12*(clouds-.5);
          float nebula=(1.-smoothstep(.0,.27,abs(rim)))*smoothstep(.0,.32,elevation)*night;
          vec3 space=mix(vec3(.14,.04,.32),vec3(.23,.48,.83),clouds);
          sky+=space*pow(clouds,2.7)*nebula*(.33+smoothstep(0.,.048,abs(rim)));
          sky+=vec3(.18,.38,.78)*night*pow(max(0.,1.-dm),9.);
          if(dm<.068) {
            vec2 p=floor(vec2(dot(r,normalize(cross(moon,vec3(0.,1.,0.)))),r.y-moon.y)*215.)/14.;
            float pits=spot(p,vec2(-.32,.25),.29)+spot(p,vec2(.41,-.31),.26)+spot(p,vec2(.32,.49),.12);
            sky=mix(sky,vec3(.93,.98,1.)-vec3(.26,.19,.085)*pits,1.-smoothstep(.064,.068,dm));
          }
        }
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
    })
  )
  // Render after opaque terrain so hidden sky pixels skip the dust shader.
  sky.renderOrder = 10
  sky.frustumCulled = false
  root.add(sky)
  const starField = stars(root, uniforms)
  const cloud = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ fog: false }), 24 * 7)
  const m = new T.Matrix4(),
    cloudTint = new T.Color()
  for (let i = 0; i < 24; i++) {
    const angle = ((i + random()) * tau) / 24
    const radius = 228 + random() * 103,
      cx = radius * Math.sin(angle),
      cz = radius * Math.cos(angle)
    const cy = 48 + random() ** 2 * 93
    for (let j = 0; j < 7; j++) {
      const size = j === 0 ? 2.3 : 1
      const x = cx + (random() - 0.5) * 29,
        z = cz + (random() - 0.5) * 29,
        y = cy + Math.floor(random() * 4) * 2
      m.makeScale(size * (7 + random() * 13), 1.7 + random() * 4, size * (7 + random() * 12)).setPosition(
        x,
        y,
        z
      )
      cloud.setMatrixAt(i * 7 + j, m)
      cloud.setColorAt(
        i * 7 + j,
        cloudTint.set(0xffffff).lerp(new T.Color(0x99e2ff), Math.min(1, 1 - (y - cy) / 6) * 0.6)
      )
    }
  }
  cloud.name = 'Clouds'
  root.add(cloud)
  const night = new T.Color(0x343270),
    noon = new T.Color(0xb1effe),
    dusk = new T.Color(0xff9064)
  const dawn = new T.Color(0xffb17d)
  const highNight = new T.Color(0x070d2c),
    highDay = new T.Color(0x0973de),
    highDusk = new T.Color(0x362380)
  const cloudNight = new T.Color(0x302e63),
    cloudDay = new T.Color(0xfffdfa),
    cloudPink = new T.Color(0xff9b93)
  function update(t, light, phase) {
    const angle = tau * (phase - 0.25),
      a = Math.cos(angle),
      b = Math.sin(angle)
    sun.set(0.79 * a - 0.39 * b, 0.82 * b, -0.61 * a - 0.48 * b).normalize()
    moon.copy(sun).negate()
    const warmth = 1 - T.MathUtils.smoothstep(Math.abs(b), 0.04, 0.56)
    const darkness = 1 - T.MathUtils.smoothstep(b, -0.5, 0.03)
    const day = T.MathUtils.smoothstep(light, 0.14, 0.95)
    fog.color
      .copy(night)
      .lerp(noon, day)
      .lerp(a > 0 ? dawn : dusk, warmth)
    zenith
      .copy(highNight)
      .lerp(highDay, day ** 2)
      .lerp(highDusk, warmth)
    uniforms.daylight.value = light
    uniforms.time.value = t
    uniforms.twilight.value = warmth
    uniforms.night.value = darkness
    starField.visible = darkness > 0.01
    starField.rotation.y = t * 0.003
    uniforms.band.value.set(0.65, -0.32, 0.68).normalize().applyQuaternion(starField.quaternion)
    cloud.rotation.y = t * 0.002
    cloud.material.color
      .copy(cloudNight)
      .lerp(cloudDay, day)
      .lerp(cloudPink, warmth * 0.94)
  }
  function dispose() {
    if (scene.fog === fog) scene.fog = original
    uniforms.dust.value.dispose()
  }
  return { update, dispose, horizon: fog.color, sun, moon, uniforms }
}
