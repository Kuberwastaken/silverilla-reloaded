import { Vector3, Quaternion } from 'three'
import { group, Sculpt, PI, sin, cos, ease, max, tint, blendActions } from './models-mesh.js'

const ink=0x100e17, fur=0x222333, shadow=0x171823, tuft=0x373a48
const skin=0x4e4750, dark=0x312e38, lit=0x655860, silver=0x9494a0
const gum=0x953440, tooth=0xefd09b

function face(body) {
  const head=group(body,0,2.55,1.15)
  const b=new Sculpt()
  // The sagittal crest, temporal muscles and a backward-swept mane.
  b.shape(fur,[[-.36,.59,.46,.04],[.12,.89,.75,.13],[.73,1.06,1.02,.03],[1.31,.96,1,-.1],[1.71,.69,.79,-.22],[1.94,.34,.5,-.3],[2.01,.115,.24,-.32]],14)
   .pelt(fur,0,.83,-.067,1.08,1.17,1.036,470,.335)
   .pelt(fur,0,1.33,-.193,.89,.651,.797,214,.275)
   .oval(shadow,0,.78,.559,.933,.924,.53,0,0,0,14)
   .oval(dark,0,.91,.754,.822,.638,.361,0,0,0,14)
   .oval(ink,0,.899,.912,.772,.398,.309,0,0,0,14)
  for(let i=0;i<82;i++){
    const x=(b.rand()-.5)*.816, y=2.013-.455*Math.abs(x), z=b.rand()*.655-.638
    b.shard(tint(tuft,b.rand()*.7+.41),[x,y-.119,z],[x*1.23,y+b.rand()*.146,z-.225],.076)
  }
  for(const s of [-1,1]) {
    b.oval(dark,s*.957,.81,-.01,.208,.329,.147,-s*.23)
     .oval(ink,s*1.033,.804,.059,.105,.2,.082,-s*.26)
     .oval(fur,s*.84,.522,.505,.308,.888,.462,s*.14)
     .pelt(fur,s*.854,.547,.55,.312,.825,.427,201,.257)
     .oval(dark,s*.645,.634,.92,.239,.382,.254,-s*.367)
     .oval(skin,s*.561,.673,1.078,.228,.117,.156,s*.334)
     .oval(ink,s*.39,.899,1.083,.304,.224,.151,s*.183)
    for(let i=0;i<3;i++){
      const y=.803-i*.036
      b.oval(i%2?shadow:dark,s*.487,y,1.163,.221,.037,.084,s*.232)
    }
    // Deep-set amber eyes, black pupils and a pinprick of reflected sun.
    b.oval(0xa6381c,s*.394,.925,1.212,.127,.089,.064,s*.354)
     .oval(0xf88325,s*.391,.925,1.24,.075,.071,.048)
     .oval(0x210f0b,s*.387,.929,1.266,.039,.054,.031)
     .oval(0xfef8d2,s*.371,.955,1.296,.018,.019,.008)
     .oval(dark,s*.422,1.154,1.092,.493,.196,.239,s*.351,0,s*.226,12)
     .oval(skin,s*.38,1.205,1.172,.401,.114,.192,s*.352,0,s*.249,11)
     .oval(dark,s*.18,1.247,1.121,.093,.279,.153,-s*.403)
     .oval(shadow,s*.113,1.284,1.148,.036,.193,.128,-s*.354)
     .oval(skin,s*.222,1.33,1.098,.068,.178,.072,-s*.459)
     .oval(fur,s*.612,1.461,.726,.28,.316,.312,s*.356)
     .pelt(fur,s*.595,1.437,.723,.318,.297,.289,54,.242)
  }
  // Philtrum, broad alar cartilage and asymmetric lip curl
  b.shape(skin,[[.039,.63,.311,1.163],[.171,.686,.438,1.13],[.369,.619,.48,1.136],[.537,.477,.418,1.136],[.699,.301,.278,1.171]],14)
   .oval(dark,0,.811,1.155,.219,.329,.233)
   .oval(ink,0,.659,1.437,.459,.221,.229,0,.144,0,12)
   .oval(dark,0,.766,1.431,.321,.144,.203)
   .oval(skin,0,.798,1.518,.171,.084,.124)
   .oval(dark,0,.399,1.581,.033,.177,.056)
  for(const s of [-1,1]){
    b.oval(dark,s*.287,.681,1.485,.216,.156,.19,-s*.111)
     .oval(0x0b0910,s*.249,.654,1.621,.142,.073,.072,-s*.381)
     .oval(ink,s*.348,.613,1.61,.045,.08,.033,s*.36)
     .oval(lit,s*.216,.345,1.535,.196,.125,.071,s*.093)
     .oval(dark,s*.525,.29,1.362,.105,.256,.113,s*.432)
     .oval(shadow,s*.637,.196,1.272,.084,.207,.101,s*.232)
     .oval(ink,s*.291,.18,1.432,.372,.128,.183,-s*.134)
     .oval(gum,s*.295,.105,1.422,.34,.093,.149,-s*.11)
    for(let i=0;i<13;i++){
      const x=b.rand()*.291+.085, y=.285+b.rand()*.145
      b.oval(dark,x*s,y,1.615-.528*x*x,.014,.013,.013,0,0,0,4)
    }
    for(let i=0;i<3;i++) {
      const x=s*(.054+i*.107)
      b.shape(tooth,[[.015*i-.077,.051,.04,1.592-.029*i,x],[.045,.061,.078,1.538-.027*i,x],[.111,.047,.051,1.519-.029*i,x]],6)
    }
    b.shape(tooth,[[-.47,.014,.014,1.478,s*.394],[-.343,.047,.051,1.51,s*.436],[-.112,.096,.088,1.527,s*.47],[.036,.103,.106,1.497,s*.475],[.123,.071,.081,1.47,s*.46]],9)
  }
  // Old slash scars descend from the brow into the cheek.
  for(let i=0;i<2;i++){
    const x=.488+i*.101
    b.shard(0xaf675e,[x,1.286,1.303],[x+.094,1.033,1.266],.032,.017)
     .shard(0x985154,[x+.055,.809,1.21],[x+.21,.369,1.124],.026,.018)
  }
  b.build(head)
  const throat=group(head,0,.121,1.011)
  new Sculpt().oval(ink,0,-.573,.021,.695,.861,.388,0,0,0,14)
    .oval(0x4b1424,0,-.516,.317,.558,.85,.133)
    .oval(0x240d19,0,-.381,.375,.419,.68,.111).build(throat)
  for(const s of [-1,1]) {
    new Sculpt().oval(shadow,s*.567,-.622,.16,.124,.746,.261,s*.093)
      .oval(0x5d1d28,s*.505,-.573,.26,.076,.746,.173,s*.11).build(throat)
  }
  const jaw=group(head,0,.012,.724)
  const lower=new Sculpt()
  lower.oval(shadow,0,-.374,.449,.709,.379,.497)
    .oval(dark,0,-.285,.616,.667,.287,.421)
    .oval(skin,0,-.331,.757,.513,.17,.311)
    .oval(ink,0,-.178,.557,.642,.173,.485)
    .oval(gum,0,-.114,.693,.512,.064,.313)
    .oval(0xa53245,0,-.051,.57,.367,.135,.321)
    .oval(0xd9555c,.118,.056,.664,.106,.024,.117)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++) lower.oval(tooth,s*(.05+i*.098),-.066,.964-i*.022,.057,.09,.057)
    lower.shard(tooth,[s*.381,-.115,.871],[s*.399,.171,.848],.091,.081,7)
  }
  lower.build(jaw)
  head.scale.set(.898,.884,.869)
  return {head,jaw,throat}
}

function torso(body) {
  const b=new Sculpt()
  b.shape(fur,[[-.504,.71,.62,0],[.204,1.183,.877,.109],[.804,1.465,1.113,.273],[1.454,1.956,1.218,.375],[2.088,2.029,1.292,.518],[2.72,1.391,1.055,.604],[3.038,.83,.775,.752]],16)
   .oval(dark,0,.678,.977,1.147,1.05,.638,0,.265)
   .oval(silver,0,1.566,-.296,1.731,1.53,.891,0,.358,0,14)
   .pelt(silver,0,1.566,-.296,1.746,1.578,.902,404,.407)
   .oval(tuft,0,2.316,.431,1.604,1.143,1.239)
   .pelt(tuft,0,2.316,.431,1.604,1.143,1.239,364,.447)
  for(let i=0;i<118;i++){
    const x=b.rand()*1.97-.985
    const z=b.rand()*1.467-.128
    const y=2.316+1.143*Math.sqrt(1-(x/1.604)**2-((z-.431)/1.239)**2)
    b.shard(tint(tuft,.534+b.rand()*.676),[x,y-.135,z],[x*1.31,y+.082*b.rand(),z-.128-b.rand()*.129],.092,.089)
  }
  for(const s of [-1,1]){
    b.oval(skin,s*.767,1.508,1.27,.993,.732,.583,s*.169,.241,s*.161,14)
     .oval(dark,s*.386,.698,1.271,.556,.291,.342,s*.041)
     .oval(dark,s*.375,.291,1.169,.493,.289,.318,s*.096)
     .oval(fur,s*1.248,.951,.782,.498,1.148,.541,-s*.437)
     .pelt(fur,s*1.248,.942,.782,.497,1.147,.541,96,.382)
     .oval(fur,s*1.227,2.384,1.015,.914,.747,.529,s*.517)
     .pelt(fur,s*1.203,2.398,1.015,.913,.747,.539,213,.334)
    for(let i=0;i<9;i++){
      const x=.553+b.rand()*.552
      b.shard(fur,[x*s,2.122,1.61],[(x+b.rand()*.241)*s,1.661+b.rand()*.229,1.814-b.rand()*.14],.081)
    }
  }
  for(let i=0;i<3;i++) {
    const x=.744+i*.171
    b.shard(0xb06864,[x,1.608,1.863-i*.054],[x+.265,1.117,1.714-i*.097],.046)
  }
  b.build(body).scale.y=1.243
}

function limb(body,s) {
  const shoulder=group(body,s*1.674,2.196,.666)
  const elbow=group(shoulder,0,-1.64,0)
  const fist=group(elbow,0,-1.57,0)
  new Sculpt().oval(fur,0,-.411,0,.831,1.141,.874)
   .oval(fur,s*.077,.149,.061,.934,.891,.933)
   .pelt(tuft,s*.054,.149,.055,.938,.893,.935,371,.291)
   .oval(fur,s*.291,-.599,-.26,.602,.863,.681)
   .pelt(fur,s*.291,-.599,-.26,.612,.863,.689,211,.274)
   .oval(fur,-s*.133,-.699,.355,.577,.912,.613,-s*.16)
   .pelt(fur,-s*.133,-.699,.355,.577,.912,.613,155,.262).build(shoulder).scale.y=1.131
  new Sculpt().shape(shadow,[[-1.45,.382,.443],[-1.02,.525,.531],[-.48,.776,.745],[-.075,.745,.765],[.33,.423,.456]],11)
   .oval(fur,s*.207,-.494,.177,.611,.882,.656,s*.121)
   .pelt(fur,0,-.525,.057,.795,1.003,.784,371,.257).build(elbow).scale.y=1.18
  const hand=new Sculpt()
  hand.oval(dark,0,-.194,.054,.565,.461,.496)
   .oval(skin,-s*.486,-.234,.264,.189,.302,.36,s*.341)
  for(let i=0;i<4;i++){
    const x=s*(i*.254-.366), z=.489-(i-1.35)**2*.055
    hand.oval(skin,x,-.313,z,.151,.367,.246,0,-.146)
     .oval(dark,x,-.502,z+.014,.143,.196,.243)
     .oval(lit,x,-.211,z+.189,.092,.089,.059)
  }
  hand.build(fist)
  const hip=group(body,.806*s,-.03,-.029)
  const knee=group(hip,0,-1.18,0)
  new Sculpt().oval(fur,0,-.236,0,.646,.912,.688)
    .pelt(fur,0,-.236,0,.649,.916,.684,161,.281).build(hip).scale.y=1.436
  const leg=new Sculpt(), foot=group(knee,0,-1.025,0)
  new Sculpt().oval(shadow,0,-.452,0,.449,.728,.483).build(knee)
  leg.oval(dark,0,0,.309,.528,.241,.726)
  for(let i=0;i<4;i++) leg.oval(skin,s*(.223*i-.335),-.096,.891,.123,.15,.307)
  leg.build(foot)
  return {s,shoulder,elbow,fist,hip,knee,foot}
}
const down=new Vector3(0,-1,0), aim=new Vector3(), upper=new Quaternion(), lower=new Quaternion()
// Independent downward and inward arcs let each fist meet the pectorals on
// alternate beats. Resolve the forearm in the moving shoulder's local frame.
function beatChest(shoulder,elbow,fist,s,power,beat){
  upper.setFromUnitVectors(down,aim.set(s*(1.16-.54*beat),-1.127,.87+.23*beat).normalize())
  lower.setFromUnitVectors(down,aim.set(-s*(.44+beat*.86),.21-.28*beat,1.49-1.064*beat).normalize())
  shoulder.quaternion.slerp(upper,power)
  elbow.quaternion.slerp(lower.premultiply(upper.invert()),power)
  fist.rotation.x+=power*(.25+beat*.63)
}

// Two-bone contact solve in the body's moving frame. Poles bend the
// elbows outward/back and the knees forward as the silverback changes stance.
const target=new Vector3(), pole=new Vector3(), axis=new Vector3(), local=new Quaternion()
function plant(body,a,b,c,x,y,z,poleX,poleZ,power) {
  if(power<=0) return
  const lengthA=-b.position.y, lengthB=-c.position.y
  local.copy(body.quaternion).invert()
  target.set(x,y,z).sub(body.position).applyQuaternion(local).sub(a.position)
  const d=Math.min(target.length(),lengthA+lengthB-.002)
  target.normalize()
  pole.set(poleX,0,poleZ).applyQuaternion(local)
  pole.addScaledVector(target,-target.dot(pole)).normalize()
  const projection=(d*d+lengthA*lengthA-lengthB*lengthB)/(2*d)
  axis.copy(target).multiplyScalar(projection).addScaledVector(pole,Math.sqrt(max(0,lengthA*lengthA-projection*projection)))
  lower.setFromUnitVectors(down,target.multiplyScalar(d).sub(axis).normalize())
  upper.setFromUnitVectors(down,axis.normalize())
  a.quaternion.slerp(upper,power)
  b.quaternion.slerp(aimRotation.copy(upper).invert().multiply(lower),power)
  c.quaternion.slerp(lower.invert().multiply(local),power)
}
const aimRotation=new Quaternion()

export function createGorilla() {
  const root=group(), body=group(root,0,1.654,-.521)
  root.scale.setScalar(1.58)
  torso(body)
  const {head,jaw,throat}=face(body)
  const limbs=[limb(body,-1),limb(body,1)]
  limbs[0].fist.name='throwGrip'
  root.userData.animate = function(t,action='idle',phase=0,speed=0){
    const hero=action==='hero', running=action==='run'
    const p=phase, arch=sin(p*PI), breath=sin(t*2.67)
    const drum=action==='drum'?ease(p,0,.242)*ease(p,1,.791):0
    const roar=hero ? .92+.075*sin(t*4.6) : drum?drum*(.86+.134*cos(p*PI*14)) : action==='roar' ? ease(p,0,.2)*ease(p,1,.72) : 0
    const jump=action==='jump'?arch:0, hurt=action==='hurt'?arch:0, dead=action==='dead'?ease(p,0,.81):0
    const swing=action==='attack' ? ease(p,0,.29)-2.25*ease(p,.29,.55)+1.25*ease(p,.55,1) : 0
    const launch=action==='throw'?ease(p,0,.32)*ease(p,.755,.45):0
    const raise=action==='slam'?ease(p,0,.357)*ease(p,.64,.444):0
    const land=action==='slam'?ease(p,.485,.644)*ease(p,1,.774):0
    const pound=drum*ease(p,.123,.257)*ease(p,.876,.758)
    // The heavy strikes at .29, .51 and .73 release the combat waves.
    const rhythm=(p-.235)*PI/.11
    const stride=running?max(.28,speed):0, cycle=t*6.11
    const stand=max(drum,raise,launch*.823)
    const tilt=.613-.814*stand+.018*breath+.062*stride-.082*roar+.215*land-.106*hurt-.471*jump-2.251*dead
    body.position.set(0,2.087+.039*breath+.117*stride*cos(2*cycle)+.182*stand-.396*land-.932*dead,-1.085+.684*stand)
    body.rotation.set(tilt,-.44*swing+.139*stride*cos(cycle)-.33*launch,
      .064*stride*sin(cycle)+.106*hurt+.068*pound*sin(rhythm))
    head.rotation.set(-tilt*(1-dead)+.122+.017*breath-.111*roar+.048*roar*sin(t*8)-.214*hurt+.281*land+.147*jump+.157*stand,
      .076*cos(t*1.9)-.057*stride*cos(cycle)+.296*swing,.031*sin(t*4)*roar-.084*hurt)
    const open=.09+.021*breath+.998*roar+.438*raise+.54*jump+.556*hurt+.341*Math.abs(swing)+.242*stride
    jaw.rotation.x=.48*open
    jaw.position.y=.01-.542*open
    jaw.position.z=.622+.293*open
    throat.scale.y=.22+.728*sin(open)
    for(const {s,shoulder,elbow,fist,hip,knee,foot} of limbs){
      const step=sin(cycle)*stride*s, lift=cos(cycle)*stride*s
      const hit=s<0?swing:0, toss=s<0?launch:0
      shoulder.rotation.set(-tilt*(1-dead)-.12+.683*step-.74*jump+.188*roar-.29*hurt-2.57*(raise+toss)-.35*land+.793*hit-.46*dead,
        s*(.14-.47*hit),s*(.371+.029*breath+.143*step+.287*roar+.065*roar*sin(t*5)+.363*jump+.188*raise+.868*dead))
      elbow.rotation.set(-.466-.25*step-.356*roar-.71*(raise+toss)+.24*land+.27*hit-.51*jump,0,-s*(.47+.053*breath+.118*roar))
      fist.rotation.set(.354+.221*step+.247*roar-.38*raise,0,0)
      const free=max(stand,jump,hurt,dead,Math.abs(hit))
      plant(body,shoulder,elbow,fist,s*2.084,.682+.617*max(0,lift),1.766+1.001*step,s,-.71,1-free)
      if(pound>0) beatChest(shoulder,elbow,fist,s,pound,ease(s*sin(rhythm),-.87,.973))
      hip.rotation.set(-tilt*(1-dead)-.463-.684*step-.84*jump-.316*land,0,s*.102)
      knee.rotation.set(.834+.53*max(step,0)+1.016*jump+.447*land-.622*dead,0,0)
      foot.rotation.set(-.328,0,0)
      plant(body,hip,knee,foot,s*.948,.244+.382*max(0,-lift),-1.369+.574*stand-.852*step,s*.23,1,1-max(dead,jump))
    }
  }
  root.userData.animate(0)
  const joints=[body,head,jaw]
  for(const limb of limbs) joints.push(limb.shoulder,limb.elbow,limb.fist,limb.hip,limb.knee,limb.foot)
  root.userData.animate=blendActions(root.userData.animate,joints,.119)
  return root
}
