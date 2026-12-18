import * as T from 'three'
import { buildLand } from './worldLand.js'
import { randomStream } from './worldTexture.js'
import { populate } from './worldProps.js'
export { createPalm } from './worldProps.js'

const tau=Math.PI*2

// Sky is attached to the viewer. Far geometry always stays below the zenith.
function makeSky(root,scene,random) {
  const fog=new T.FogExp2(0xa8edf9,.0058)
  const original=scene.fog
  scene.fog=fog
  const zenith=new T.Color()
  const sun=new T.Vector3(-.68,.57,-.62).normalize()
  const sky = new T.Mesh(new T.SphereGeometry(1,24,16), new T.ShaderMaterial({
    depthWrite:false, side:T.BackSide,
    uniforms:{
      horizon:{value:fog.color}, zenith:{value:zenith}, direction:{value:sun}, daylight:{value:1}
    },
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:`
      uniform vec3 horizon,zenith,direction;
      uniform float daylight;
      varying vec3 ray;
      float hash(vec2 p) {
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      void main(){
        vec3 r=normalize(ray);
        float elevation=max(0.,r.y);
        vec3 sky=mix(horizon,zenith,sqrt(smoothstep(0.,.83,elevation)));
        float distSun=length(r-direction);
        vec3 sunColor=mix(vec3(.36,.6,1.),vec3(1.,.76,.2),daylight);
        sky+=sunColor*pow(max(0.,1.-distSun*.9),6.)*.7;
        sky=mix(sky,sunColor*2.7,1.-smoothstep(.081,.084,distSun));
        if(daylight<.52) {
          vec2 u=r.xz/(.12+elevation)*163.;
          float star=step(.997,hash(floor(u)))*(1.-step(.32,length(fract(u)-.5)));
          sky+=vec3(.82,.89,1.)*star*smoothstep(.0,.32,elevation)*(1.-daylight*2.);
        }
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=-10
  sky.frustumCulled=false
  root.add(sky)
  const cloud = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),24*7)
  const m=new T.Matrix4()
  const cloudTint=new T.Color()
  for (let i=0;i<24;i++) {
    const angle=(i+random())*tau/24
    const radius=108+random()*120, cx=radius*Math.sin(angle),cz=radius*Math.cos(angle)
    const cy=24+random()**2*54
    for(let j=0;j<7;j++) {
      const size=j===0?2.3:1
      const x=cx+(random()-.5)*29,z=cz+(random()-.5)*29,y=cy+Math.floor(random()*4)*2
      m.makeScale(size*(7+random()*13),1.7+random()*4,size*(7+random()*12)).setPosition(x,y,z)
      cloud.setMatrixAt(i*7+j,m)
      cloud.setColorAt(i*7+j,cloudTint.set(0xffffff).lerp(new T.Color(0x99e2ff),Math.min(1,1-(y-cy)/6)*.6))
    }
  }
  root.add(cloud)
  const night=new T.Color(0x524b83),noon=new T.Color(0xb3f3fa),dusk=new T.Color(0xffaf75)
  const highNight=new T.Color(0x121747),highDay=new T.Color(0x1780e6)
  const cloudNight=new T.Color(0x504f88),cloudDay=new T.Color(0xffffff)
  function update(t,light) {
    const warmth=1-Math.abs(light*2-1)
    fog.color.copy(night).lerp(noon,light).lerp(dusk,warmth**2*.84)
    zenith.copy(highNight).lerp(highDay,light**2)
    sky.material.uniforms.daylight.value=light
    sun.set(-.68,.1+.49*Math.abs(2*light-1),-.62).normalize()
    cloud.rotation.y=t*.002
    cloud.material.color.copy(cloudNight).lerp(cloudDay,light).lerp(dusk,warmth**2*.68)
  }
  function dispose() { if(scene.fog===fog) scene.fog=original }
  return {update,dispose,horizon:fog.color}
}

function makeSea(root,land,horizon) {
  // Bake shoreline depth once. The shader can then trace the wave front around
  // any generated coastline, including the inland lake, without a depth pass.
  const s=198,pixels=new Uint8Array(s*s*4)
  for(let z=0;z<s;z++) for(let x=0;x<s;x++){
    const y=land.height(x-s/2,z-s/2)
    pixels[(z*s+x)*4]=Math.round(T.MathUtils.clamp(3-y,0,6)*42)
  }
  const bed=new T.DataTexture(pixels,s,s)
  bed.magFilter=bed.minFilter=T.LinearFilter
  bed.needsUpdate=true
  const ocean=new T.Mesh(new T.PlaneGeometry(890,890),new T.ShaderMaterial({
    uniforms: {bed:{value:bed}, clock:{value:0}, daylight:{value:1}, horizon:{value:horizon}},
    vertexShader:`
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader:`
    varying vec3 world;
    uniform sampler2D bed;
    uniform float clock,daylight;
    uniform vec3 horizon;
    float swell(vec2 p, float t) {
      return .55*sin(p.y*1.3+t*1.2)+.29*sin(p.x*.77+p.y*.58+t*.86)+.16*sin(p.x*.35-p.y*.84+t*.54);
    }
    void main(){
      vec2 p=floor(world.xz*5.)*.2;
      float dist=distance(cameraPosition,world);
      float depth=texture2D(bed,(p+vec2(99.5))/198.).r*(255./42.)-3.;
      depth=max(depth,length(p)*.085-8.1);
      float wave=swell(p,clock);
      float chop=swell(p*3.4,-clock*1.8);
      float foam=depth+wave*.12+chop*.07;
      vec3 sea=mix(vec3(.13,.95,.73),vec3(.009,.6,.61),smoothstep(0.,1.8,depth+wave*.42));
      sea=mix(sea,vec3(.012,.26,.64),smoothstep(2.,4.7,depth+wave*.62));
      sea=mix(sea,vec3(.016,.113,.41),smoothstep(4.,10.,depth));
      sea*=1.+floor(3.*wave)*.052;
      float crest=step(.78,wave*.79+chop*.46);
      float swash=step(.88,sin(foam*12.-clock*2.2))*smoothstep(.28,.48,wave);
      float sparkle=step(.79,chop)*smoothstep(.32,.54,wave);
      vec3 froth=vec3(.86,1.,.92);
      sea=mix(sea,froth,.47*crest);
      sea=mix(sea,froth,.73*swash*(1.-smoothstep(.57,1.22,depth)));
      sea=mix(sea,froth,max(1.-step(.16,foam),sparkle));
      sea*=mix(vec3(.17,.13,.30),vec3(1.),daylight);
      sea=mix(sea,horizon,smoothstep(65.,288.,dist));
      gl_FragColor=vec4(sea,1.);
      #include <colorspace_fragment>
    }`
  }))
  ocean.rotation.x=-Math.PI/2
  root.add(ocean)
  return {
    update(t,light) {
      ocean.material.uniforms.clock.value=t
      ocean.material.uniforms.daylight.value=light
    },
    dispose() { bed.dispose() }
  }
}

function makeHorizon(root,random) {
  const crags=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),48)
  const matrix=new T.Matrix4(),tint=new T.Color()
  for(let i=0;i<12;i++){
    const angle=(i+random()*.74)*tau/12
    const r=167+random()*50,h=7+random()*33
    for(let j=0;j<4;j++) {
      const scale=6+random()*14
      const x=r*Math.cos(angle)+j*11,z=r*Math.sin(angle)+j*6
      matrix.makeScale(scale,h*(1-j*.21),scale).setPosition(x,-.4,z)
      crags.setMatrixAt(4*i+j,matrix)
      crags.setColorAt(4*i+j,tint.set(j%2===0?0x527385:0x425574))
    }
  }
  root.add(crags)
}

function makeAtmosphere(root,random,land,items) {
  const {volcano:v}=land
  const smoke = new T.InstancedMesh(new T.DodecahedronGeometry(),new T.MeshBasicMaterial(),26)
  const sparks = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),35)
  const glints = new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),items.length*2)
  glints.frustumCulled=smoke.frustumCulled=sparks.frustumCulled=false
  root.add(smoke,sparks,glints)
  const m=new T.Matrix4(),color=new T.Color()
  const ash=new T.Color(0x574156),mist=new T.Color(0xa597a3),fire=new T.Color(0xff5422)
  const jewel={common:0xfff495,rare:0x64ffff,legendary:0xff78f5}
  const randoms=Array.from({length:sparks.count},()=>random())
  for(let i=0;i<sparks.count;i++) sparks.setColorAt(i,color.set(i%2?0xff430a:0xffc312))
  for(let i=0;i<items.length;i++) {
    color.set(jewel[items[i].rarity]||0xfffbba)
    glints.setColorAt(i*2,color)
    glints.setColorAt(i*2+1,color)
  }
  function update(t,light) {
    for(let i=0;i<smoke.count;i++){
      const p=(t*.108+i/smoke.count)%1
      const x=v.x+p*p*27+Math.sin(i*5.6)*2.1
      const z=v.z+Math.cos(i*3.41)*2.46
      const y=v.y-3+p*31
      const radius=(1+4*p+randoms[i]*1.22)*Math.min(1,(1-p)*4.6)
      m.makeScale(radius*1.47,radius,radius).setPosition(x,y,z)
      smoke.setMatrixAt(i,m)
      color.copy(ash).lerp(mist,p).multiplyScalar(.37+light*.63).lerp(fire,Math.max(0,1-p*6))
      smoke.setColorAt(i,color)
    }
    smoke.instanceMatrix.needsUpdate=smoke.instanceColor.needsUpdate=true
    for(let i=0;i<sparks.count;i++){
      const p=(t*.43+randoms[i])%1
      const r=1.5+6*p, size=.07+(i%4)*.043
      const y=v.y-2+(11+6*Math.cos(6.45*i))*4*p*(1-p)
      m.makeScale(size,size*1.9,size).setPosition(v.x+r*Math.sin(i*2.13),y,v.z+r*Math.cos(i*2.13))
      sparks.setMatrixAt(i,m)
    }
    sparks.instanceMatrix.needsUpdate=true
    items.forEach(({x,y,z,kind,removed},i)=>{
      const phase=t*3.8+i*7.1
      const chest=kind==='chest'
      const r=chest?.16:.079
      const size=r*Math.max(0,Math.sin(phase))**1.4
      const px=x+(chest?.53:.24)*Math.cos(i)
      const py=removed?-500:y+(chest?1.54:.74)+.17*Math.sin(phase*.5)
      m.makeScale(size*.33,size*1.43,size*.33).setPosition(px,py,z)
      glints.setMatrixAt(i*2,m)
      m.makeScale(size,size*.28,size).setPosition(px,py,z)
      glints.setMatrixAt(i*2+1,m)
    })
    glints.instanceMatrix.needsUpdate=true
  }
  return update
}

export function createWorld(scene,seed) {
  const root=new T.Group()
  root.name='Silverilla Island'
  const random=randomStream(seed ^ 0x923bc4a)
  const land=buildLand(root,seed)
  const props=populate(root,land,seed)
  const sky=makeSky(root,scene,random)
  const sea=makeSea(root,land,sky.horizon)
  makeHorizon(root,random)
  const animate=makeAtmosphere(root,random,land,props.items)
  scene.add(root)
  function update(dt,elapsed,daylight=1) {
    sky.update(elapsed,daylight)
    sea.update(elapsed,daylight)
    animate(elapsed,daylight)
    land.updateMagma(elapsed)
  }
  update(0,0,1)
  function dispose() {
    scene.remove(root)
    sky.dispose()
    sea.dispose()
    const materials=new Set()
    root.traverse(o=>{
      o.geometry?.dispose()
      if(o.isInstancedMesh) o.dispose()
      if(Array.isArray(o.material)) o.material.forEach(m=>materials.add(m))
      else if(o.material) materials.add(o.material)
    })
    materials.forEach(m=>{m.map?.dispose();m.dispose()})
  }
  return {...land,...props,update,dispose}
}
