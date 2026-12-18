import * as T from 'three'
import { Sculpt } from './models-mesh.js'
const {sin,cos,random}=Math

export function makeTorch(){
  const root=new T.Group(),palm=new T.Group()
  root.add(palm)
  const b=new Sculpt()
  b.oval(0xcb814f,0,-.025,-.05,.1,.122,.119)
   .oval(0xb7633d,-.064,-.14,.22,.119,.367,.112,0,1.13)
   .oval(0x5f3727,-.016,-.063,.069,.116,.089,.125,0,.59)
   .oval(0xffb86c,-.014,-.056,.063,.119,.035,.127,0,.59)
   .shard(0x784325,[0,-.18,-.014],[0,.37,-.184],.044,.044,7,1.42)
  for(let i=0;i<4;i++){
    b.oval(0xdf9253,.035,.055-i*.045,-.111+i*.014,.072,.027,.041)
    b.oval(i%2?0x4d2b26:0x70442f,0,.24+i*.042,-.15-i*.01,.078+i*.008,.043,.079+i*.01)
  }
  b.oval(0xe9975a,.084,.02,-.052,.038,.064,.046,.4)
  b.build(palm)
  const flame=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),22)
  const m=new T.Matrix4(),color=new T.Color()
  palm.add(flame)
  root.userData.advance=(t,speed)=>{
    palm.position.set(-.39+.01*cos(9*t)*speed,-.326+.015*speed*sin(18*t),-.66)
    for(let i=0;i<22;i++){
      const f=(t*(i<16?1.65:1.1)+i*.267)%1
      const s=(i<16?.123:.026)*(1-f)
      const x=.061*sin(t*11+i*5)+.043*f*sin(t*6+f*2)
      m.makeScale(s,s*1.73,s).setPosition(x,.39+f*(i<16?.29:.49),-.2+.049*cos(i*7+t*6))
      flame.setMatrixAt(i,m)
      flame.setColorAt(i,color.set(f<.3?0xfff68e:f<.54?0xffb613:f<.86?0xff6315:0xff370a))
    }
    flame.instanceMatrix.needsUpdate=flame.instanceColor.needsUpdate=true
  }
  return root
}

export function effects(scene){
  const pool=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),400)
  pool.frustumCulled=false
  const particles=[], matrix=new T.Matrix4(),c=new T.Color()
  const ring=new T.RingGeometry(.94,1,36)
  const warning=new T.MeshBasicMaterial({color:0xff4d18,side:T.DoubleSide,transparent:true,opacity:.87,depthWrite:false})
  const fire=new T.IcosahedronGeometry(.68,0), hot=new T.MeshBasicMaterial({color:0xff7021})
  const stones=[],all=[]
  scene.add(pool)
  const palette={
    hit:[0xff5436,0xffffab],chop:[0xb66635,0xffcb80],loot:[0xffd842,0xffffef],
    slam:[0xffad46,0xd1814e],fire:[0xff4708,0xffbc22],splash:[0x89eeff,0xffffff]
  }
  function burst(type,x,y,z){
    const colors=palette[type]
    if(!colors)return
    for(let i=0;i<(type==='fire'?42:15)&&particles.length<400;i++){
      particles.push({x,y,z,dx:(random()-.5)*8,dy:random()*6,dz:(random()-.5)*8,
        life:.33+random()*.46,size:.08+random()*.14,color:colors[i%2]})
    }
  }
  function update(dt){
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i]
      p.life-=dt
      if(p.life<=0){particles.splice(i,1);continue}
      p.dy-=14*dt;p.x+=dt*p.dx;p.y+=dt*p.dy;p.z+=dt*p.dz
    }
    pool.count=particles.length
    particles.forEach((p,i)=>{
      const s=p.size*p.life
      pool.setMatrixAt(i,matrix.makeScale(s,s*1.3,s).setPosition(p.x,p.y,p.z))
      pool.setColorAt(i,c.set(p.color))
    })
    pool.instanceMatrix.needsUpdate=true
    if(pool.instanceColor)pool.instanceColor.needsUpdate=true
    for(let i=stones.length-1;i>=0;i--){
      const rock=stones[i],{mesh,circle,x,y,z,v,onHit}=rock
      rock.age+=dt
      const f=rock.age/rock.duration
      mesh.position.set(v.x+(x-v.x)*f,v.y+(y-v.y)*f+136*f*(1-f),v.z+(z-v.z)*f)
      circle.scale.setScalar(3.85+.24*sin(f*36))
      if(random()<.36)burst('slam',mesh.position.x,mesh.position.y,mesh.position.z)
      if(f>=1){
        mesh.visible=circle.visible=false
        stones.splice(i,1)
        burst('fire',x,y,z)
        onHit(x,y,z)
      }
    }
  }
  function lava(v,x,y,z,duration,onHit){
    let pair=all.find(a=>!a.mesh.visible)
    if(!pair){
      const mesh=new T.Mesh(fire,hot),circle=new T.Mesh(ring,warning)
      circle.rotation.x=-Math.PI/2
      scene.add(mesh,circle)
      pair={mesh,circle}
      all.push(pair)
    }
    pair.mesh.visible=pair.circle.visible=true
    pair.circle.position.set(x,y+.22,z)
    stones.push({...pair,age:0,v,x,y,z,duration,onHit})
  }
  const fruit=new Sculpt()
  fruit.oval(0xec2626,0,0,0,.22,.215,.21)
    .oval(0xff8850,.06,.08,.164,.05,.056,.04)
    .shard(0x5a3825,[0,.15,0],[.02,.32,.02],.025)
    .oval(0x7bdb28,.109,.248,0,.125,.048,.073,.46)
  const prototype=fruit.build(new T.Group())
  const apples=new T.Group()
  scene.add(apples)
  function apple(tree,p){
    const a=Math.atan2(p.x-tree.x,p.z-tree.z)
    const obj=prototype.clone()
    apples.add(obj)
    let born
    return {
      kind:'apple',x:tree.x+Math.sin(a),z:tree.z+Math.cos(a),y:tree.y+.37,
      update(t,player){
        born??=t
        const age=t-born
        obj.position.set(this.x,this.y+Math.max(0,3-7*age*age)+.083*sin(age*5),this.z)
        obj.rotation.y=age*2.7
        return age>.68&&Math.hypot(player.x-this.x,player.z-this.z)<1.9
      },
      remove(){this.removed=true;obj.removeFromParent()}
    }
  }
  function clear(){
    particles.length=stones.length=0
    all.forEach(p=>p.mesh.visible=p.circle.visible=false)
    apples.clear()
  }
  return {burst,update,lava,clear,apple}
}
