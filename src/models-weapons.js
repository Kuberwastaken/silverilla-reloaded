import { Sculpt, group, mesh, PI, sin, cos, tint, ease } from './models-mesh.js'

const leather=0x793d26, hide=0xad6033, wood=0xbb7140, twine=0xe1ba75
const steel=0x91a3ba, edge=0xdfebff, flint=0x454057
const cache = new Map()

// All weapons have their grip at the origin and point up.
function forge(kind,compact) {
  const b=new Sculpt()
  if(compact){
    if(kind==='rock') b.oval(0x797887,0,.117,0,.168,.166,.182,0,.211,.527,5)
    if(kind==='spear'){
      b.box(wood,0,.177,0,.081,1.92,.081)
       .shard(steel,[0,1.11,0],[0,1.56,0],.063,.137)
       .shard(0xde3421,[0,1.072,0],[0,.864,.23],.061,.04)
    }
    if(kind==='axe'){
      b.box(wood,0,.177,0,.088,.998,.088)
       .box(flint,0,.588,-.057,.147,.216,.515)
       .box(steel,0,.559,-.267,.086,.261,.166,0,-.261)
    }
    if(kind==='sword'){
      b.box(leather,0,0,0,.077,.432,.081)
       .box(0xffac34,0,.184,0,.109,.126,.426)
       .box(steel,0,.659,0,.079,.939,.171)
       .shard(edge,[0,1.126,0],[0,1.283,0],.041,.088)
    }
    return b.geometry()
  }
  if(kind==='rock') {
    b.shape(0x64606b,[[-.054,.101,.116,.018],[.045,.191,.18],[.174,.199,.177,-.03],[.247,.141,.136,-.026,.016],[.297,.101,.075,-.028,.041]],8,null,.339)
     .oval(0x7c7780,-.067,.171,.049,.107,.1,.112,0,-.272,.146)
     .shard(0xb7aa99,[-.067,.116,.156],[-.088,.25,.112],.014,.009)
     .shard(0xb7aa99,[-.146,.106,.112],[-.055,.13,.159],.012,.008)
     .shard(0x46404c,[-.109,.136,.152],[-.087,.221,.134],.009,.007)
    for(let i=0;i<12;i++) {
      const x=b.rand()*.176-.098, y=.015+b.rand()*.133
      b.oval(tint(0xa39d96,.346+b.rand()),x,y,.163-x*x*1.618,.009,.006,.007,0,0,0,4)
    }
  } else if(kind==='sword') {
    b.box(leather,0,0,0,.075,.419,.088,.35)
     .box(0x875330,0,.171,0,.123,.09,.439,.29)
     .box(0xffc659,0,.216,0,.129,.053,.483,.34)
     .box(0xf49039,0,.21,0,.153,.157,.169,.26)
     .box(0x3dfff1,0,.218,0,.168,.091,.086,.26)
     .box(0xffc659,0,-.224,0,.116,.103,.108,.29)
     .box(steel,0,.718,0,.068,.899,.164,.17)
     .box(flint,0,.593,0,.073,.57,.039)
    for(const s of [-1,1]){
      b.box(edge,0,.69,s*.089,.04,.845,.039)
       .box(edge,0,1.175,s*.052,.046,.195,.037,0,-s*.351)
      for(let i=0;i<2;i++) b.box(twine,0,(.036+i*.071)*s,0,.081,.025,.094,.29)
    }
    b.box(edge,0,1.197,0,.043,.155,.047)
  } else {
    const spear=kind==='spear'
    b.box(wood,0,.175,0,.083,spear?1.911:.939,.078,.31)
     .box(hide,0,.048,0,.093,.381,.091,.22)
    for(let i=0;i<3;i++) {
      b.box(leather,0,.128-.102*i,0,.098,.042,.096,.25,-.2)
       .box(twine,0,(spear?1.07:.595)-.058*i,0,.116,.056,.123,.21,i*.18)
    }
    for(let i=0;i<10;i++){
      const x=-.036+b.rand()*.051, y=.212+b.rand()*(spear?.612:.19)
      b.shard(tint(hide,.57+b.rand()),[x,y,.037],[x+.004,y+.111,.037],.006,.004)
    }
    if(spear){
      b.shape(steel,[[1.052,.057,.038],[1.214,.069,.162],[1.546,.001,.001]],6)
       .shard(flint,[0,1.128,0],[0,1.506,0],.081,.037,6)
       .box(0xe14429,0,.925,0,.115,.075,.108,.18)
       .shard(0xda3524,[0,.941,0],[.213,.709,.141],.073,.038)
       .shard(0xfb5425,[0,.942,0],[.248,.758,.105],.058,.024)
      for(const s of [-1,1]) b.shard(edge,[0,1.202,s*.136],[0,1.552,0],.025,.033)
    } else {
      b.box(flint,0,.57,0,.158,.213,.423,.36)
       .box(steel,0,.539,-.212,.121,.278,.219,.4,-.178)
       .box(edge,0,.507,-.307,.071,.301,.078,.26,-.201)
       .box(0x685e67,0,.561,.162,.172,.127,.185,.26)
       .box(twine,0,.584,0,.174,.103,.097,.19,.12)
    }
  }
  return b.geometry()
}

export function createWeapon(kind='rock',compact=false) {
  const g=group()
  const key=compact?'npc-'+kind:kind
  if(!cache.has(key)) cache.set(key,forge(kind,compact))
  mesh(g,cache.get(key))
  return g
}

export function createForearm(){
  const arm=group()
  const skin=0xc7784e, lit=0xe39862, crease=0x9f593c
  const b=new Sculpt()
  b.oval(skin,.067,-.144,.366,.128,.128,.388,-.156,.414,.235,11)
   .oval(crease,.042,-.077,.235,.137,.138,.169,-.153,.392,.236,11)
   .box(leather,.041,-.071,.214,.243,.254,.203,.629,.401,.167,-.15)
   .box(hide,.023,-.031,.142,.243,.248,.062,.574,.41,.16,-.15)
   .box(twine,.013,-.004,.085,.221,.209,.034,.488,.41,.16,-.15)
   .oval(skin,.042,.022,-.061,.099,.111,.091,0,.066,.094)
  for(let i=0;i<4;i++){
    b.oval(i===0?lit:skin,-.024,.094-i*.045,-.096,.083,.027,.059,.048,0,.111)
     .oval(i===0?lit:skin,-.071,.09-i*.045,-.069,.029,.027,.059,.096,-.113,.126)
  }
  for(let i=0;i<4;i++){
    const z=.144+i*.048, x=.023+i*.009, y=-.031-i*.019
    b.box([hide,0x552e23,0x8f462a,twine][i],x,y,z,.276,.279,.049,.406,.42,.162,-.155)
     .oval(0xe9a743,x-.076,y+.134,z+.041,.013,.011,.012)
  }
  for(let i=0;i<3;i++){
    const z=.321+i*.024
    b.shard(0xdb9379,[-.034,-.071-i*.009,z],[.043,-.015-i*.012,z+.04],.007,.008)
  }
  b.oval(lit,-.074,.065,-.021,.038,.044,.079,0,.516,-.32)
   .oval(0xf3b97d,-.095,.09,-.04,.019,.016,.031,0,.431,-.308)
  b.build(arm).castShadow=false
  return arm
}

export function createHands(){
  const root=group(), arm=createForearm()
  root.add(arm)
  const grip=group(arm,0,.004,-.059)
  let weapon, item
  root.userData.equip = kind => {
    if(item===kind) return
    item=kind
    grip.clear()
    weapon=null
    if(!kind) return
    weapon=createWeapon(kind)
    grip.add(weapon)
    weapon.traverse(o=>o.castShadow=false)
    weapon.position.set(-.035,.055,-.074)
    weapon.rotation.x=kind==='spear'?-.809:kind==='rock'?-.718:-.774
    weapon.rotation.z=kind==='sword'?.22:kind==='spear'?-.018:.079
    weapon.rotation.y=kind==='axe'?.47:kind==='spear'?-.83:0
    weapon.scale.setScalar(kind==='rock'?.84:1)
  }
  root.userData.animate = (t,action='idle',phase=0,speed=0)=>{
    const arch=sin(phase*PI), step=t*10.4
    const run=action==='run'?speed:0
    const attack=action==='attack', spear=item==='spear'&&attack
    const wind=(attack||action==='throw')?ease(phase,0,.26)*ease(phase,.478,.26):0
    const swing=attack&&!spear?ease(phase,.236,.51)*ease(phase,1,.612):0
    const stab=spear?ease(phase,.176,.45)*ease(phase,.986,.498):0
    const toss=action==='throw'?ease(phase,.266,.462)*ease(phase,1,.566):0
    const hurt=action==='hurt'?arch:0
    const drop=action==='dead'?phase:0
    const bob=sin(t*2.3)
    arm.position.set(.377+.018*run*cos(step)-.244*swing-.155*stab-.124*toss+.079*wind,
      -.317+.031*run*sin(step*2)+.007*bob+.112*wind-.104*swing+.099*stab+.101*toss-.148*hurt-.744*drop,
      -.646+.042*run*sin(step)+.095*wind-.184*swing-.399*stab-.238*toss)
    arm.rotation.set(.037*bob+.118*run*sin(step)+.617*wind-.544*swing-.267*stab-.76*toss,
      .079+.203*run*cos(step)+.179*stab+.774*swing,-.046+.049*bob-.156*run-.33*wind+.918*swing-.223*toss)
    if(weapon) weapon.visible=action!=='throw'||phase<.434||phase>.885
  }
  root.userData.equip('rock')
  root.userData.animate(0)
  return root
}
