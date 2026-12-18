import { Sculpt, group, PI, sin, cos, ease, tint } from './models-mesh.js'

const back=0x435772, belly=0xc5d8d8, fin=0x354967, jaw=0x451b23

export function createShark(){
  const root=group(), body=group(root), tail=group(body,0,0,-.619)
  const b=new Sculpt()
  b.oval(back,0,0,.139,.46,.48,1.357,0,0,0,10)
   .oval(belly,0,-.125,.254,.431,.407,1.176,0,0,0,10)
   .shard(fin,[0,.306,.134],[0,1.021,-.219],.337,.107)
   .shard(back,[0,.252,.285],[0,.984,-.183],.267,.137)
   .oval(jaw,0,-.172,1.204,.353,.148,.279)
   .oval(belly,0,-.332,1.128,.351,.093,.331)
   .oval(back,0,.055,1.137,.423,.206,.462)
  for(const s of [-1,1]){
    b.shard(fin,[.284*s,-.069,.202],[1.115*s,-.195,-.294],.125,.327)
     .oval(0x101222,.351*s,.111,1.237,.068,.073,.083)
     .oval(0xfaf5da,.379*s,.126,1.296,.015,.019,.024)
    for(let i=0;i<3;i++) {
      const x=(.044+i*.087)*s
      b.shard(0xfdf3df,[x,-.086,1.47-i*.024],[x,-.211,1.45-i*.023],.055)
       .shard(0xfdf3df,[x,-.267,1.428-i*.019],[x,-.192,1.438-i*.018],.044)
       .oval(fin,(.429-i*.007)*s,0,.396+i*.084,.032,.155,.026,0,.229)
    }
  }
  b.build(body)
  new Sculpt().shard(back,[0,0,0],[0,.017,-.997],.347,.378,8,.217)
   .shard(back,[0,.017,-.879],[0,.662,-1.23],.186,.113)
   .shard(back,[0,.018,-.858],[0,-.41,-1.157],.155,.096).build(tail)
  root.userData.animate = (t,action='idle',p=0,speed=0) => {
    const bite=action==='attack'?sin(PI*p):0
    const dead=action==='dead'?ease(p,0,.59):0
    tail.rotation.y=.534*sin(8.4*t)
    body.rotation.set(-.467*bite,.115*cos(8.4*t),dead*PI+.069*sin(4*t))
    body.position.y=.047*cos(4.7*t)+bite*.261-dead*.38
  }
  return root
}

export function createBoat(){
  const root=group(), b=new Sculpt()
  const plank=0xad6031, rope=0xe7bb71
  for(let i=-3;i<=3;i++){
    const x=i*.346, z=2.078-.067*i*i
    b.box(tint(plank,1+b.rand()*.33),x,.071,0,.339,.358,z*2,.398)
     .box(0xe7b172,x,.077,z,.257,.286,.033,.38)
     .box(0x874625,x,.079,z+.014,.144,.143,.032,.42)
    for(const s of [-1,1]) {
      b.box(rope,x,.091,1.217*s,.354,.376,.084,.162)
       .box(0x72422b,x,.091,1.129*s,.354,.376,.075,.162)
    }
    for(let j=0;j<6;j++) b.box(tint(plank,.618+b.rand()*.41),x+b.rand()*.214-.107,.251,(b.rand()-.5)*z*1.52,.027,.011,.146+b.rand()*.266)
  }
  for(const s of [-1,1]) {
    b.box(0x793f28,s*1.047,.299,0,.213,.192,2.99,.281)
    for(const d of [-1,1]){
      b.box(0x60372b,s*1.078,.394,d*1.225,.133,.616,.137,.341)
       .box(rope,s*1.078,.538,d*1.225,.157,.105,.161,.388)
    }
    b.box(rope,s*1.078,.532,0,.047,.058,2.47,.245)
  }
  b.box(0x73482e,-.914,.92,-1.117,.114,2.113,.102,.416)
   .box(0xe84a2f,-.914,1.753,-1.411,.048,.344,.619,.124)
   .shard(0xf96538,[-.914,1.761,-1.703],[-.914,1.675,-2.174],.029,.17)
  const hull=b.build(root)
  root.userData.animate=t=>{
    hull.rotation.x=.034*sin(3.14*t)
    hull.rotation.z=.042*cos(2.93*t)
    hull.position.y=.044*sin(4.31*t)
  }
  return root
}
