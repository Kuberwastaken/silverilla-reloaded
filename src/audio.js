// Effects are synthesized locally. The two legacy tracks play only outside runs.
export function soundSystem(options){
  const menu=new Audio('/game-menu.mp3'),end=new Audio('/game-end.mp3')
  let ctx,master,noise,music=menu
  menu.loop=end.loop=true
  function levels(){
    menu.volume=end.volume=options.mute?0:options.music*.55
    if(master)master.gain.value=options.mute?0:options.effects*.65
  }
  function unlock(){
    if(!ctx) {
      ctx=new AudioContext()
      master=ctx.createGain()
      const compressor=ctx.createDynamicsCompressor()
      master.connect(compressor).connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
      const channel=noise.getChannelData(0)
      for(let i=0;i<channel.length;i++)channel[i]=2*Math.random()-1
      levels()
    }
    if(ctx.state==='suspended')ctx.resume()
    if(music?.paused)music.play().catch(()=>{})
  }
  function track(name){
    const next=name==='menu'?menu:name==='end'?end:null
    if(music!==next){
      music?.pause()
      music=next
      if(music&&ctx){music.currentTime=0;music.play().catch(()=>{})}
    }
  }
  function tone(type,hz,to,duration,amp,delay=0){
    const t=ctx.currentTime+delay
    const gain=ctx.createGain()
    let src,filter
    if(type==='noise'){
      src=ctx.createBufferSource();src.buffer=noise
      filter=ctx.createBiquadFilter();filter.type='lowpass'
      src.connect(filter)
    }else{
      src=ctx.createOscillator()
      src.type=type
    }
    const node=filter||src
    node.frequency.setValueAtTime(hz,t)
    node.frequency.exponentialRampToValueAtTime(to,t+duration)
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.linearRampToValueAtTime(amp,t+.012)
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
    node.connect(gain).connect(master)
    src.start(t);src.stop(t+duration+.01)
  }
  function fx(type,v=1){
    if(!ctx||options.mute||!options.effects||v<.025)return
    const rumble=(d,p=1)=>{tone('noise',700,70,d,v*p);tone('sine',126,32,d*.85,v*.7*p)}
    const notes=(list,dt=.074)=>list.forEach((n,i)=>tone('square',n,n,.19,v*.13,i*dt))
    switch(type){
      case 'click':notes([392,587]);break
      case 'loot':notes([554,830,1108]);break
      case 'award':notes([392,493,587,784,1174],.09);break
      case 'craft':tone('noise',6200,300,.2,.45*v);notes([330,659,988]);break
      case 'swing': case 'throw':tone('noise',2300,270,.22,v*.3);break
      case 'hit':case 'chop':rumble(.16);tone('triangle',480,85,.12,v*.5);break
      case 'damage':case 'bite':rumble(.33);tone('sawtooth',130,48,.23,v*.33);break
      case 'boom':rumble(1.9,2);tone('noise',3600,120,1.8,v,.15);break
      case 'slam':case 'jump':case 'charge':rumble(.72);break
      case 'roar':
        for(const f of [61,74,96,142])tone('sawtooth',f*1.8,f*.7,1.1,.2*v,.04)
        rumble(1.25);break
      case 'splash':tone('noise',1800,800,.51,v*.48);break
      case 'step':tone('noise',840,91,.12,v*.24);break
      case 'tick':tone('square',880,880,.09,.18*v);break
      case 'alarm':for(let i=0;i<3;i++)tone('sawtooth',220,552,.71,v*.24,i*.74);break
      case 'birds':for(let i=0;i<3;i++)tone('sine',1270+i*135,2360,.12,.065*v,i*.174);break
      case 'wave':tone('noise',650,1120,1.96,.081*v);break
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){music?.pause();ctx?.suspend()}
    else if(ctx)unlock()
  })
  return {track,fx,levels,unlock}
}
