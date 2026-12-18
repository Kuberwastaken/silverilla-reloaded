import { group, Blocks, PI, sin, cos, mix, ease, max } from './models-mesh.js'

const ink=0x141222, fur=0x29263c, shadow=0x1b182b, tuft=0x36334c, glint=0x50506b
const skin=0x55495d, dark=0x382f45, lit=0x6c5c6b, silver=0x9294ab
const gum=0xae334a, tooth=0xffe9be

function face(body) {
  const head=group(body,0,1.69,1.14)
  const b=new Blocks()
  // Sagittal crest and ring of coarse black fur
  b.box(fur,0,.87,-.02,2.22,1.98,1.79,.57)
   .box(tuft,0,1.65,-.08,1.48,.68,1.38,.48)
   .box(fur,0,1.93,-.19,.93,.4,1,.34,.08)
   .box(tuft,0,2.11,-.08,.43,.15,.58,.18,.13)
   .box(glint,-.13,2.18,.06,.17,.047,.25)
   .box(fur,.28,2.06,.22,.29,.17,.31,0,.33)
   .box(shadow,0,.83,.54,1.99,1.44,.91,.35)
   .box(ink,0,.90,.94,1.76,.71,.21,.22)
  for(const s of [-1,1]) {
    b.box(dark,1.13*s,.77,-.02,.51,.71,.29,.45,0,.42*s,-.18*s)
     .box(ink,1.19*s,.78,.1,.26,.36,.16,.33,0,.4*s,-.22*s)
     .box(tuft,s*.98,1.29,.2,.43,.82,.8,.36,.15,0,s*.3)
     .box(fur,s*.98,.68,.53,.48,.98,.71,.36,.36,0,s*.44)
     .box(shadow,s*.91,.29,.48,.47,1,.72,.36,.19,0,-s*.04)
     .box(tuft,s*1.12,.44,.61,.19,.7,.46,.15,.42,0,s*.38)
     .box(glint,s*1.03,.68,.86,.12,.24,.07,0,.28,0,s*.33)
     .box(fur,s*.84,.06,.69,.36,.71,.49,.23,.13,0,-s*.13)
     .box(tuft,s*.99,.08,.86,.12,.41,.15,0,.26,0,-s*.07)
     .box(skin,s*.68,.58,.93,.47,.51,.32,.31,0,.22*s,s*.32)
     .box(lit,s*.79,.74,1.07,.21,.085,.058,0,0,.1*s,s*.38)
    // Eyes nestled in the sockets under the angled brow
    b.box(0xff9929,s*.568,.962,1.088,.521,.25,.094,.11,0,.07*s,s*.28)
     .box(0xff470e,s*.604,.974,1.126,.258,.23,.055,0,0,.07*s,s*.28)
     .box(ink,s*.615,.98,1.168,.134,.195,.044)
     .box(0xfff9e4,s*.592,1.024,1.198,.066,.068,.02)
     .box(dark,s*.552,.773,1.084,.448,.069,.084,0,0,.08*s,s*.23)
     .box(dark,s*.478,1.222,1.085,.971,.354,.391,.27,0,.108*s,s*.32)
     .box(skin,s*.489,1.322,1.16,.85,.18,.286,.21,0,.1*s,s*.32)
     .box(lit,s*.678,1.402,1.282,.252,.092,.064,0,0,.1*s,s*.32)
     .box(fur,s*.55,1.54,.71,.75,.32,.47,.21,0,.1*s,s*.21)
     .box(tuft,s*.41,1.75,.593,.29,.24,.22,0,0,0,s*.21)
     .box(glint,s*.55,1.78,.697,.13,.17,.044,0,0,0,s*.21)
  }
  // Broad muzzle and flaring nostrils
  b.box(dark,0,.359,1.161,1.485,.67,.72,.52)
   .box(skin,0,.384,1.318,1.24,.45,.523,.31)
   .box(dark,0,.926,1.031,.354,.56,.41,.24)
   .box(ink,0,.724,1.338,.956,.493,.518,.36,-.12)
   .box(dark,0,.848,1.362,.845,.282,.51,.31,-.1)
   .box(skin,0,.961,1.414,.48,.078,.267,.27)
  for(const s of [-1,1]){
    b.box(shadow,s*.247,.727,1.591,.32,.226,.124,.2,0,.09*s,-s*.3)
     .box(0x080811,s*.248,.716,1.65,.221,.142,.053,0,0,.09*s,-s*.3)
     .box(lit,s*.43,.39,1.587,.151,.066,.037)
     .box(lit,s*.284,.31,1.587,.061,.067,.037)
     .box(dark,s*.596,.239,1.469,.166,.104,.093,.2)
  }
  b.box(dark,0,.325,1.582,.056,.224,.045)
   .box(ink,0,.018,1.217,1.386,.307,.62,.28)
   .box(gum,0,.085,1.45,1.17,.098,.17,.12)
  // Incisors, massive canines and deep throat
  for(const s of [-1,1]){
    for(let i=0;i<2;i++) b.box(tooth,s*(.096+i*.182),.001,1.516,.17,.188-i*.039,.156,.16)
    b.box(tooth,.499*s,-.111,1.475,.229,.384,.249,.27,.07,0,-s*.11)
     .box(tooth,.473*s,-.342,1.453,.128,.143,.168,.26,.07,0,-s*.14)
     .box(0xf4bc8e,.449*s,-.425,1.446,.068,.06,.091,.07,.07,0,-s*.14)
  }
  b.build(head)
  const throat=group(head,0,.09,.98)
  new Blocks().box(ink,0,-.56,0,1.286,1.185,.489,.38)
    .box(0x480f30,0,-.535,.225,1.08,1.029,.142,.28)
    .box(0x260e24,0,-.454,.29,.795,.799,.108,.24).build(throat)
  const jaw=group(head,0,.012,.724)
  const lower=new Blocks()
  lower.box(shadow,0,-.391,.433,1.48,.577,.944,.41)
   .box(dark,0,-.357,.64,1.38,.455,.718,.45)
   .box(skin,0,-.284,.77,1.153,.245,.473,.36)
   .box(ink,0,-.174,.575,1.268,.218,.875,.34)
   .box(gum,0,-.12,.677,1.054,.129,.568,.18)
   .box(0xf75a69,0,-.051,.573,.747,.201,.573,.42)
   .box(0xff8780,.145,.042,.641,.19,.031,.132)
  for(const s of [-1,1]){
    for(let i=0;i<2;i++) lower.box(tooth,s*(.087+i*.165),-.046,.917,.152,.112,.12,.14)
    lower.box(tooth,s*.357,.008,.87,.165,.235,.164,.29,0,0,-s*.06)
      .box(tooth,s*.357,.129,.87,.091,.084,.1,.19)
  }
  lower.build(jaw)
  return {head,jaw,throat}
}

function torso(body) {
  const b = new Blocks()
  b.box(shadow,0,.2,0,2.32,1.71,1.88,.59,.26)
   .box(fur,0,1.38,.436,3.54,2.65,2.21,.5,.33)
   .box(tuft,0,2.15,.63,3.42,1.67,2.12,.51,.25)
   .box(dark,0,.462,1.033,1.926,1.28,.733,.46,.27)
   .box(silver,0,1.338,-.381,3.19,2.18,1.07,.5,.31)
   .box(0xbec1cf,0,1.723,-.347,2.43,1.567,.81,.36,.31)
  for (const s of [-1,1]){
    b.box(skin,s*.707,1.416,1.286,1.472,1.21,.962,.38,.27,s*.176,s*.08)
     .box(dark,s*.512,.681,1.223,1.02,.86,.513,.34,.3,s*.11,s*.1)
     .box(fur,s*1.318,.859,.83,.62,1.25,1.063,.46,.27,0,-s*.257)
     .box(tuft,s*1.417,.734,.968,.258,.853,.636,.34,.28,0,-s*.28)
     .box(fur,s*1.085,2.342,1.09,1.018,1.191,.922,.39,.3,0,s*.491)
     .box(tuft,s*1.355,2.611,1.154,.339,.743,.534,.32,.31,0,s*.616)
     .box(glint,s*1.481,2.836,1.201,.216,.382,.333,.17,.32,0,s*.62)
     .box(lit,s*.981,1.582,1.756,.237,.101,.05,0,.27,s*.176,s*.08)
     .box(lit,s*1.141,1.717,1.778,.109,.096,.04,0,.27,s*.176,s*.08)
    for(let i=0;i<5;i++) {
      const c = i%2 ? 0x777b96 : 0xa7a8bd
      b.box(c,s*(.31+i*.239),.431+(i%3)*.11,-.736,.24,.672,.257,.22,.26,0,s*.126)
    }
  }
  // Three healed claw marks across his chest
  for(let i=0;i<3;i++) b.box(0xb77b7c,.54+i*.204,1.287-i*.082,1.786-i*.049,.072,.524-i*.037,.05,0,.32,.15,-.437)
  b.build(body)
}

function limb(body,s) {
  const shoulder=group(body,s*1.613,1.657,.713)
  const elbow=group(shoulder,0,-1.409,0)
  const fist=group(elbow,0,-1.297,0)
  new Blocks().box(fur,0,-.453,0,1.638,2.122,1.637,.52)
   .box(tuft,s*.054,.053,.058,1.597,1.242,1.593,.5)
   .box(glint,s*.184,.499,.068,1.049,.409,1.213,.56)
   .box(fur,s*.652,-.374,.012,.48,1.123,1.143,.37,.174,0,s*.171)
   .box(tuft,s*.79,-.665,.034,.256,.918,.715,.31,.099,0,s*.186)
   .box(glint,s*.631,.022,.555,.184,.407,.207,.16,0,0,s*.22)
   .box(glint,s*.491,.196,.723,.158,.299,.106)
   .box(fur,s*.164,-.322,.737,.676,.88,.281,.31,.061,0,s*.159)
   .box(shadow,-s*.094,-1.084,-.058,1.269,1.167,1.263,.41).build(shoulder)
  const a=new Blocks()
  a.box(shadow,0,-.551,0,1.321,1.644,1.434,.45)
   .box(fur,s*.08,-.362,.071,1.348,1.261,1.437,.48)
   .box(tuft,s*.278,-.341,.575,.758,1.09,.431,.29,.158,0,s*.167)
   .box(fur,s*.625,-.497,.018,.428,1.141,.929,.35,0,0,-s*.187)
  for(let i=0;i<3;i++){
    a.box(i===1?glint:fur,s*(.072+.148*i),-.437-.173*i,.795,.103,.295,.053,0,.136,0,-s*.04)
  }
  a.build(elbow)
  const hand=new Blocks()
  hand.box(dark,0,-.212,.075,1.176,.821,1.038,.44)
   .box(skin,-s*.503,-.192,.268,.434,.467,.68,.31,-.26,.09,s*.373)
  for(let i=0;i<4;i++){
    const x=s*(i*.267-.367), z=.494-(i-1.35)**2*.048
    hand.box(skin,x,-.336,z,.277,.669,.527,.34)
     .box(dark,x,-.474,z+.087,.283,.393,.44,.28)
     .box(lit,x,-.192,z+.244,.184,.137,.078,.09)
  }
  hand.build(fist)
  const hip=group(body,.806*s,-.03,-.029)
  const knee=group(hip,0,-.828,0)
  new Blocks().box(fur,0,-.28,0,1.155,1.479,1.221,.48)
    .box(tuft,.377*s,-.438,-.115,.58,.935,.83,.4,0,0,.13*s).build(hip)
  const leg=new Blocks()
  leg.box(shadow,0,-.357,0,.828,.958,.961,.46)
    .box(dark,0,-.702,.262,1.033,.483,1.388,.33,-.276)
  for(let i=0;i<4;i++) leg.box(skin,s*(.238*i-.335),-.554,.907,.227,.289,.48,.26,-.276)
  leg.build(knee)
  return {s,shoulder,elbow,fist,hip,knee}
}

export function createGorilla() {
  const root=group(), body=group(root,0,1.654,-.521)
  torso(body)
  const {head,jaw,throat}=face(body)
  const limbs=[limb(body,-1),limb(body,1)]
  root.userData.animate = function(t,action='idle',phase=0,speed=0){
    const hero=action==='hero', running=action==='run'
    const p=phase, arch=sin(p*PI), breath=sin(t*2.67)
    const roar=hero ? .92+.075*sin(t*4.6) : action==='roar' ? ease(p,0,.2)*ease(p,1,.72) : 0
    const jump=action==='jump'?arch:0, hurt=action==='hurt'?arch:0, dead=action==='dead'?ease(p,0,.81):0
    const swing=action==='attack' ? ease(p,0,.29)-2.25*ease(p,.29,.55)+1.25*ease(p,.55,1) : 0
    const launch=action==='throw'?ease(p,0,.32)*ease(p,.755,.45):0
    const raise=action==='slam'?ease(p,0,.357)*ease(p,.64,.444):0
    const land=action==='slam'?ease(p,.485,.644)*ease(p,1,.774):0
    const stride=running?max(.28,speed):0, cycle=t*9.8
    body.position.y=1.651+.051*breath+.172*stride*sin(2*cycle)+.22*raise-.51*land-1.06*dead
    body.rotation.set(.021*breath+.123*stride-.097*roar-.213*raise+.333*land-.13*hurt-.25*jump-1.48*dead,
      -.4*swing+.16*stride*cos(cycle)-.33*launch,.052*stride*sin(cycle)+.106*hurt)
    head.rotation.set(.015*breath+.109*roar+.042*roar*sin(t*8)-.29*hurt+.197*land+.11*jump-.137*stride+.08*raise,
      .076*cos(t*1.9)-.057*stride*cos(cycle)+.296*swing,.031*sin(t*4)*roar-.084*hurt)
    const open=.09+.021*breath+.998*roar+.438*raise+.54*jump+.556*hurt+.341*Math.abs(swing)+.242*stride
    jaw.rotation.x=.48*open
    jaw.position.y=.01-.542*open
    jaw.position.z=.622+.293*open
    throat.scale.y=.22+.728*sin(open)
    for(const {s,shoulder,elbow,fist,hip,knee} of limbs){
      const step=sin(cycle)*stride*s
      const hit=s<0?swing:0, toss=s<0?launch:0
      shoulder.rotation.set(-.12+.683*step-.74*jump+.188*roar-.29*hurt-2.57*(raise+toss)-.35*land+.793*hit-.46*dead,
        s*(.14-.47*hit),s*(.371+.029*breath+.143*step+.287*roar+.065*roar*sin(t*5)+.363*jump+.188*raise+.868*dead))
      elbow.rotation.set(-.466-.25*step-.356*roar-.71*(raise+toss)+.24*land+.27*hit-.51*jump,0,-s*(.47+.053*breath+.118*roar))
      fist.rotation.x=.354+.221*step+.247*roar-.38*raise
      hip.rotation.set(-.463-.684*step-.84*jump-.316*land,0,s*.102)
      knee.rotation.x=.834+.53*max(step,0)+1.016*jump+.447*land
    }
  }
  root.userData.animate(0)
  return root
}
