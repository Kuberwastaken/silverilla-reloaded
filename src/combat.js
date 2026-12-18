import * as T from 'three'
import {createTrails} from './combatTrails.js'
import {createBattle} from './combatSim.js'
import {createGorilla,createHuman,createShark,createWeapon} from './models.js'

const TAU=Math.PI*2
const up=new T.Vector3(0,1,0)
const scarlet=new T.Color(0xff243d), amber=new T.Color(0xffb51b)
const white=new T.Color(0xfff5b2), black=new T.Color(0x1d1242)
const aqua=new T.Color(0x64f5ff)

// One dynamic draw for terrain-following warning lines, shadows and shockwaves.
function createDecals(root,world) {
  const size=49152
  const geo=new T.BufferGeometry()
  const xyz=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const rgba=new T.BufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',xyz)
  geo.setAttribute('color',rgba)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  root.add(mesh)
  let count=0
  function point(x,z,h,c,o) {
    xyz.setXYZ(count,x,Math.max(0,world.height(x,z))+h,z)
    rgba.setXYZW(count,c.r,c.g,c.b,o)
    count++
  }
  function arc(a,r,w,c,opacity,segments,y=.13,start=0,len=TAU,dash=false,rise=0) {
    const inner=Math.max(0,r-w)
    let dx=Math.sin(start),dz=Math.cos(start)
    for(let i=1;i<=segments;i++) {
      const ang=start+len*(i-(dash?.25:0))/segments
      const nx=Math.sin(ang),nz=Math.cos(ang)
      point(a.x+dx*inner,a.z+dz*inner,y+rise,c,opacity)
      point(a.x+dx*r,a.z+dz*r,y,c,opacity)
      point(a.x+nx*r,a.z+nz*r,y,c,opacity)
      if(inner>0) {
        point(a.x+dx*inner,a.z+dz*inner,y+rise,c,opacity)
        point(a.x+nx*r,a.z+nz*r,y,c,opacity)
        point(a.x+nx*inner,a.z+nz*inner,y+rise,c,opacity)
      }
      const next=start+len*i/segments
      dx=dash?Math.sin(next):nx
      dz=dash?Math.cos(next):nz
    }
  }
  function lane(w,p) {
    const dx=Math.cos(w.yaw)*w.radius,dz=-Math.sin(w.yaw)*w.radius
    for(const side of [1,-1]) {
      const n=side*.93
      for(let i=0;i<16;i++) {
        const t=i/16, u=(i+.75)/16
        const x=w.fromX+(w.x-w.fromX)*t,z=w.fromZ+(w.z-w.fromZ)*t
        const xx=w.fromX+(w.x-w.fromX)*u,zz=w.fromZ+(w.z-w.fromZ)*u
        const c=t<p?amber:scarlet
        point(x+dx*side,z+dz*side,.15,c,.95)
        point(x+dx*n,z+dz*n,.15,c,.95)
        point(xx+dx*side,zz+dz*side,.15,c,.95)
        point(x+dx*n,z+dz*n,.15,c,.95)
        point(xx+dx*n,zz+dz*n,.15,c,.95)
        point(xx+dx*side,zz+dz*side,.15,c,.95)
      }
    }
  }
  function warning(a,t) {
    const w=a.telegraph
    if(!w) return
    const p=1-w.left/w.duration
    const r=w.radius
    const sector=w.type==='swipe'
    const start=sector?w.yaw-1.84:-t*.35
    const len=sector?3.68:TAU
    if(w.type==='charge') lane(w,p)
    const y=w.type==='bite'?.19:.13
    const c=w.type==='bite'?aqua:scarlet
    arc(w,r,.22,c,.93,48,y,start,len)
    arc(w,r-.26,.12,white,.8,32,y,start,len,true)
    arc(w,r*p,.18,amber,.85,48,y,start,len)
    arc(w,r,.75,c,.19+.13*Math.cos(t*16),48,y,start,len)
    if(w.type==='jump' || w.type==='boulder' || w.type==='bite') {
      arc(w,.92,.22,c,1,16,y)
      arc(w,.29,.29,white,.9,12,y)
    }
  }
  function paint(b,t,player,demo) {
    count=0
    for(const h of b.humans) if(h.hp>0 && h.mesh.visible && h.y>.01) {
      arc(h,.53,.53,black,.29,8,.045)
    }
    const gorilla=b.boss
    if(gorilla.hp>0) {
      arc(gorilla,3.45,3.45,black,.28,18,.09)
      warning(gorilla,t)
    }
    for(const s of b.sharks) warning(s,t)
    for(const w of b.waves) {
      const fade=Math.min(1,4*(1-w.r/w.radius))
      arc(w,w.r,.52,amber,.87*fade,68,.14,0,TAU,false,.53)
      arc(w,w.r,.2,white,fade,68,.2)
      arc(w,w.r,.8,amber,.48*fade,40,.48,t,TAU,true,.58)
      if(w.r>1) arc(w,w.r-1,.28,white,.67*fade,40,.18,t,TAU,true)
    }
    if(!demo && !player.boat && player.y>0) arc(player,.4,.4,black,.28,10,.06)
    geo.setDrawRange(0,count)
    for(const attr of [xyz,rgba]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,count*attr.itemSize)
      attr.needsUpdate=true
    }
  }
  return paint
}

export function createCombat(scene,world,player,seed,events) {
  const root=new T.Group()
  root.name='Contestants & wildlife'
  scene.add(root)
  const paint=createDecals(root,world)
  const trails=createTrails(root,seed,world)
  const battle=createBattle(world,player,seed,{...events,timber:trails.timber})
  const {boss,humans,sharks}=battle
  boss.mesh=createGorilla()
  for(const [i,h] of humans.entries()) {
    h.mesh=createHuman(i)
    h.mesh.userData.equip(h.weapon)
  }
  for(const shark of sharks) shark.mesh=createShark()
  const actors=[boss,...humans,...sharks]
  for(const a of actors) root.add(a.mesh)
  const spears=[]
  const v=new T.Vector3()
  const grip=boss.mesh.getObjectByName('throwGrip')
  const release=new T.Vector3()
  const boulder=new T.Mesh(new T.DodecahedronGeometry(1.67,0),
    new T.MeshLambertMaterial({color:0x736466,flatShading:true}))
  boulder.scale.y=.87
  root.add(boulder)
  function drawShots(t) {
    let count=0
    for(const shot of battle.shots) {
      if(!spears[count]) {
        const spear=createWeapon('spear')
        spears.push(spear)
        root.add(spear)
      }
      const mesh=spears[count++]
      mesh.visible=shot.returnAt===undefined || shot.age-shot.returnAt<.36
      mesh.position.set(shot.x,shot.y,shot.z)
      if(shot.returnAt===undefined) v.set(shot.vx,shot.vy,shot.vz)
      else v.set(player.x-shot.x,player.y+1.25-shot.y,player.z-shot.z)
      mesh.quaternion.setFromUnitVectors(up,v.normalize())
    }
    for(;count<spears.length;count++) spears[count].visible=false
    const w=boss.telegraph
    boulder.visible=w?.type==='boulder'
    if(boulder.visible) {
      const p=Math.max(0,(1-w.left/w.duration-.32)/.68)
      if(!w.released) {
        if(grip) grip.localToWorld(release.set(-.3,-.55,.74))
        else release.set(w.fromX,w.fromY+5,w.fromZ)
        w.released=p>0
      }
      boulder.position.copy(release).lerp(v.set(w.x,w.y,w.z),p)
      boulder.position.y+=44*p*(1-p)
      boulder.rotation.set(t*7,t*3,0)
    }
  }

  const simulate=battle.update
  let time=0
  function update(dt,t=time+dt) {
    time=t
    simulate(dt)
    const eye=events.demo ? events.view || boss : player
    for(const a of actors) {
      const mesh=a.mesh
      const far=(eye.x-a.x)**2+(eye.z-a.z)**2
      mesh.visible=a===boss || (a.death<3 && (events.demo || far<85*85))
      if(!mesh.visible) continue
      mesh.position.set(a.x,a.y,a.z)
      mesh.rotation.y=a.yaw
      const distance=Math.sqrt(far+(eye.y-a.y)**2)
      const shadow=a===boss || distance<32
      if(a.shadow!==shadow) {
        a.shadow=shadow
        mesh.traverse(o=>{ if(o.isMesh) o.castShadow=shadow })
      }
      mesh.userData.animate(t+(a.offset||0),a.action,a.phase,a.speed,distance)
    }
    drawShots(t)
    paint(battle,t,player,events.demo)
    trails.tick(dt,battle,player,events.demo)
  }

  function dispose() {
    root.removeFromParent()
    const seen=new Set()
    root.traverse(o=>{
      if(o.geometry) seen.add(o.geometry)
      if(o.isInstancedMesh) seen.add(o)
      if(o.material) {
        if(Array.isArray(o.material)) o.material.forEach(m=>seen.add(m))
        else seen.add(o.material)
      }
    })
    for(const asset of seen) asset.dispose()
  }
  update(0,0)
  return Object.assign(battle,{update,dispose})
}
