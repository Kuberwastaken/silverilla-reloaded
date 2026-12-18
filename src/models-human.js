import * as T from 'three'
import { Sculpt, group, sin, cos, PI, ease, tint, blendActions } from './models-mesh.js'
import { createWeapon } from './models-weapons.js'

const skins=[0xae5c35,0xf2b486,0x743e29,0xbb734a,0xd58c5b,0x60332b,0xf6bc98,0x934825]
const paints=[0xff5332,0x2bb6ba,0xfcd034,0xecebc9,0xbf2018,0xff9022]
const hair=[0x221b23,0x532c1e,0x19151e,0x703324,0xa97d42,0x342328,0x453330]
const leather=0x623224, rawhide=0xae6533, bone=0xffdeb2, gold=0xf1ad46
const variants=new Map()
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})

// Rigid skinning keeps an entire articulated contestant in one draw call.
// The same bind pose and pivots work on both levels of detail.
function sculpt(index,close) {
  const b=new Sculpt(), joints=[], weights=[]
  const skin=skins[index%skins.length], shade=tint(skin,.71), light=tint(skin,1.17)
  const dye=paints[(index*5+2)%paints.length], curls=hair[(index*3)%hair.length]
  const hide=tint(rawhide,.44+(index%4)*.23)
  function bind(id) {
    while(joints.length/4<b.positions.length/3){
      joints.push(id,0,0,0)
      weights.push(1,0,0,0)
    }
  }

  b.shape(skin,[[.76,.164,.115],[.987,.146,.098],[1.196,.222,.146],[1.335,.223,.126],[1.412,.091,.08],[1.504,.078,.074]],close?9:5)
   .shape(hide,[[.61,.229,.154],[.84,.197,.141],[.918,.169,.13]],close?9:5)
   .shape(leather,[[.829,.198,.15],[.918,.176,.144]],close?9:5)
   .box(dye,0,.859,.147,.143,.391,.044,0,-.16,0,.08)
   .box(hide,0,1.168,0,.094,.623,.286,0,0,0,-.668)
  if(close){
    b.oval(gold,0,.878,.168,.064,.061,.026)
     .oval(leather,0,.878,.19,.035,.037,.011)
     .oval(bone,.117,1.322,.156,.037,.043,.018)
    for(const s of [-1,1]){
      b.oval(skin,.114*s,1.272,.101,.121,.099,.071,.064*s)
      for(let i=0;i<3;i++){
        b.oval(light,s*.054,1.138-i*.076,.107,.052,.041,.029)
        b.shard(tint(hide,.72+b.rand()*.58),[s*(i*.063+.052),.806,.119-i*.019],[s*(i*.071+.043),.504+b.rand()*.093,.153-i*.019],.064)
      }
    }
    for(let i=0;i<5;i++) b.shard(bone,[.061-i*.05,1.237-i*.069,.168],[.086-i*.05,1.156-i*.074,.189],.019,.015)
  }
  bind(0)

  b.shape(skin,[[1.412,.075,.083,.074],[1.467,.119,.107,.055],[1.601,.142,.143,.018],[1.717,.146,.146,0],[1.789,.091,.11]],close?10:5)
   .shape(curls,[[1.527,.149,.113,-.071],[1.713,.17,.189,-.011],[1.814,.127,.146,-.025]],close?10:5)
  if(index%3!==1) b.shape(curls,[[1.318-.028*(index%4),.047,.027,.157],[1.468,.124,.093,.094],[1.539,.121,.071,.087]],7)
  if(index%4===0) b.oval(curls,0,1.83,-.107,.091,.088,.105,0,0,0,5)
  if(index%4===1) b.box(curls,0,1.788,-.042,.106,.216,.366,.36,.196)
  if(index%4===2) b.oval(curls,0,1.753,-.037,.224,.214,.244,0,0,0,7)
  b.shape(dye,[[1.676,.18,.199,-.011],[1.73,.181,.192,-.011]],close?10:5)
   .shard(dye,[0,1.706,-.181],[.127,1.431,-.273],.044,.034)
  if(close){
    b.oval(shade,0,1.56,.158,.038,.058,.042)
     .oval(0x25141a,0,1.479,.172,.055,.013,.014)
    if(index%3!==1) b.pelt(curls,0,1.463,.11,.126,.092,.073,21,.065)
    b.pelt(curls,0,1.767,-.046,.177,.081,.163,31,.067)
    for(const s of [-1,1]) {
      b.oval(shade,s*.145,1.576,.011,.036,.055,.038)
       .oval(shade,s*.065,1.578,.121,.061,.069,.041)
       .oval(0x20131a,s*.063,1.607,.15,.051,.023,.014,.122*s)
       .oval(0xffe5b3,s*.062,1.607,.161,.034,.013,.006,.183*s)
       .oval(0x271c1b,s*.059,1.605,.167,.017,.016,.008)
       .oval(curls,s*.067,1.639,.157,.057,.014,.018,.296*s)
       .shard(dye,[s*.106,1.578,.146],[s*.052,1.521,.172],.014,.009)
       .shard(dye,[s*.123,1.566,.131],[s*.086,1.523,.161],.012,.009)
      if(index%3!==1) b.oval(curls,s*.039,1.509,.171,.056,.028,.023,-s*.197)
    }
  }
  bind(1)

  for(const s of [-1,1]){
    const side=s>0?4:0, x=s*.293
    b.shape(skin,[[.992,.073,.073,0,x],[1.178,.083,.096,0,x],[1.319,.104,.108,0,x],[1.395,.077,.085,0,x*.88]],close?7:5)
     .shape(dye,[[1.174,.092,.104,0,x],[1.235,.101,.11,0,x]],close?7:5)
    if(close) b.oval(skin,x,1.311,0,.109,.109,.129)
    bind(side+2)
    b.shape(skin,[[.667,.062,.062,0,x],[.91,.084,.084,0,x],[1.071,.066,.069,0,x]],close?7:5)
     .shape(leather,[[.704,.069,.071,0,x],[.836,.084,.088,0,x]],close?7:5)
     .oval(skin,x,.627,0,.072,.099,.079,0,0,0,close?7:4)
    if(close){
      b.oval(light,x-.033*s,.644,.049,.054,.047,.041)
      for(let i=0;i<2;i++) b.shape(gold,[[.716+i*.088,.08,.083,0,x],[.739+i*.088,.084,.087,0,x]],7)
    }
    bind(side+3)
    const h=.114*s
    b.shape(skin,[[.366,.086,.084,.019,h],[.636,.109,.118,0,h],[.808,.098,.11,0,h]],close?7:5)
    bind(side+4)
    b.shape(skin,[[.068,.053,.061,0,h],[.283,.088,.094,-.018,h],[.443,.081,.085,0,h]],close?7:5)
     .shape(hide,[[.051,.071,.083,0,h],[.214,.088,.088,0,h]],close?7:5)
     .box(leather,h,.059,.065,.17,.108,.306,close?.51:0)
    if(close) b.shape(leather,[[.153,.085,.087,0,h],[.204,.093,.094,0,h]],7)
    bind(side+5)
  }
  const g=b.geometry()
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  return g
}

export function createHuman(index=0) {
  const id=index%24
  if(!variants.has(id)) variants.set(id,[sculpt(id,false),sculpt(id,true)])
  const [far,near]=variants.get(id)
  const root=group(), figure=new T.SkinnedMesh(near,mat)
  figure.receiveShadow=figure.castShadow=true
  root.add(figure)
  const bones=[]
  function bone(parent,x,y,z){
    const o=new T.Bone()
    o.position.set(x,y,z)
    parent.add(o)
    bones.push(o)
    return o
  }
  const hips=bone(figure,0,.805,0), head=bone(hips,0,.608,0)
  const sides=[]
  for(const s of [-1,1]){
    const arm=bone(hips,s*.293,.495,0), elbow=bone(arm,0,-.273,0)
    const thigh=bone(hips,s*.114,0,0), knee=bone(thigh,0,-.407,0)
    sides.push({s,arm,elbow,thigh,knee})
  }
  const rig=new T.Skeleton(bones)
  figure.bind(rig)
  figure.boundingSphere=new T.Sphere(new T.Vector3(0,.86,0),1.58)
  const release=()=>{
    rig.dispose()
    mat.removeEventListener('dispose',release)
  }
  mat.addEventListener('dispose',release)
  const grip=group(sides[0].elbow,0,-.398,.012)
  let item,weapon
  root.userData.equip=kind=>{
    if(item===kind) return
    item=kind
    grip.clear()
    weapon=null
    if(!kind) return
    weapon=createWeapon(kind,true)
    weapon.rotation.y=Math.PI
    weapon.scale.setScalar(kind==='rock'?.667:.83)
    grip.add(weapon)
  }
  const height=.95+.07*sin(index*17.423)
  const girth=1+.11*sin(index*41.711)
  root.scale.set(girth,height,girth)
  root.userData.animate=(t,action='idle',phase=0,speed=0,distance=0)=>{
    const run=action==='run'?Math.max(.224,speed):0, cycle=t*12.2
    figure.geometry=distance>16?far:near
    const p=phase, arch=sin(p*PI)
    const dead=action==='dead'?ease(p,.03,.79):0, hurt=action==='hurt'?arch:0
    const attack=action==='attack', throwing=action==='throw'
    const wind=attack||throwing?ease(p,0,.28)*ease(p,.512,.291):0
    const strike=attack||throwing?ease(p,.265,.49)*ease(p,1,.615):0
    const lift=action==='jump'?arch:0
    hips.position.y=.805+.011*sin(t*3.8)+.082*run*sin(2*cycle)-.644*dead
    hips.rotation.set(.133*run-.226*hurt-1.56*dead+.225*strike,.124*run*sin(cycle)+.517*strike-.43*wind,.147*hurt)
    head.rotation.set(.022*cos(t*2)-.147*run-.329*hurt-.212*strike,.097*sin(t*2)-.34*strike,.047*sin(t*1.9))
    for(const {s,arm,elbow,thigh,knee} of sides){
      const step=s*run*sin(cycle)
      const right=s===-1
      arm.rotation.set(-.057+.698*step-(right?(throwing?2.88:1.93)*wind+1.38*strike:.52*wind-.312*strike)-.631*lift,0,s*(.119+.05*run+.669*dead+.373*hurt+.287*wind))
      elbow.rotation.x=(right?-.715:-.184)-.452*run-.27*step-(right?.654*wind-.645*strike:.075*wind)
      thigh.rotation.x=-.119-.778*step-.203*run-.727*lift-.37*strike*s
      knee.rotation.x=.131+.83*Math.max(step,0)+.571*lift
    }
    grip.rotation.x=(item==='spear'?1.186:.345)-sides[0].arm.rotation.x-sides[0].elbow.rotation.x-1.206*wind+(throwing?.393:1.179)*strike
    if(weapon){
      weapon.visible=distance<42&&!(throwing&&p>.428)
      weapon.children[0].castShadow=distance<15
    }
  }
  root.userData.animate(0)
  root.userData.animate=blendActions(root.userData.animate,[...bones,grip],.093)
  return root
}
