import { Blocks, group, mesh, PI, sin, cos, mix, ease } from './models-mesh.js'

const leather=0x793d26, hide=0xad6033, wood=0xbb7140, twine=0xe1ba75
const steel=0x91a3ba, edge=0xdfebff, flint=0x454057
const cache = new Map()

// All weapons have their grip at the origin and point up.
function forge(kind) {
  const b=new Blocks()
  if(kind==='rock') {
    b.box(0x535064,0,.101,0,.31,.283,.31,.56,.3,.1,-.2)
     .box(0x858399,.028,.157,-.04,.306,.234,.259,.62,.15,.23,-.22)
     .box(0xb6b0b8,.064,.247,-.023,.193,.103,.17,.46,.13,.32,-.21)
     .box(0x716e80,-.085,.118,.085,.163,.189,.125,.48,-.2,.19,-.34)
     .box(0x9694a2,-.091,.178,.126,.053,.072,.023,.08,-.2,.19,-.34)
     .box(0xa6a2b3,.046,.176,.116,.07,.043,.022,.06,-.2,.19,-.34)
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
    if(spear){
      b.box(flint,0,1.208,0,.084,.235,.185,.31)
       .box(steel,0,1.342,0,.06,.225,.108,.28)
       .box(edge,0,1.476,0,.048,.139,.047)
       .box(0xe14429,0,.925,0,.115,.075,.108,.18)
       .box(0xda3524,0,.875,.155,.054,.111,.285,0,.276)
      for(const s of [-1,1]) b.box(edge,0,1.352,s*.071,.052,.364,.046,.1,-s*.31)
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

export function createWeapon(kind='rock') {
  const g=group()
  if(!cache.has(kind)) cache.set(kind,forge(kind))
  mesh(g,cache.get(kind))
  return g
}

export function createHands(){
  const root=group(), arm=group(root)
  const skin=0xc7784e, lit=0xe39862, crease=0x9f593c
  const b=new Blocks()
  b.box(skin,.044,-.099,.266,.194,.227,.612,.34,.398,.16,-.15)
   .box(crease,.018,-.034,.13,.215,.209,.193,.28,.41,.16,-.15)
   .box(leather,.015,-.023,.117,.225,.229,.151,.31,.38,.16,-.15)
   .box(hide,.009,-.001,.097,.236,.241,.056,.32,.41,.16,-.15)
   .box(twine,.006,.015,.061,.231,.236,.024,.3,.41,.16,-.15)
   .box(skin,.043,.022,-.058,.177,.193,.181,.29)
  for(let i=0;i<4;i++){
    b.box(i===0?lit:skin,-.025,.091-i*.047,-.083,.125,.049,.105,.31,0,.079,.081)
  }
  b.box(lit,-.071,.055,-.015,.063,.092,.151,.27,.431,-.255,-.25)
   .box(0xf5b87d,-.088,.083,-.049,.053,.034,.052,.29,.431,-.255,-.25)
  b.build(arm)
  const grip=group(arm,0,.004,-.059)
  let weapon, item
  root.userData.equip = kind => {
    if(item===kind) return
    item=kind
    grip.clear()
    weapon=createWeapon(kind)
    grip.add(weapon)
    weapon.traverse(o=>o.castShadow=false)
    weapon.position.set(-.035,.055,-.074)
    weapon.rotation.x=kind==='spear'?-.974:kind==='rock'?-.718:-.774
    weapon.rotation.z=kind==='sword'?.22:.079
    weapon.rotation.y=kind==='axe'?.161:0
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
    weapon.visible=action!=='throw'||phase<.434||phase>.885
  }
  root.userData.equip('rock')
  root.userData.animate(0)
  // The first person mesh never casts an enormous camera-relative shadow.
  arm.children.find(o=>o.isMesh).castShadow=false
  return root
}
