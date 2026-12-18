import {decorate} from './icons.js'
import {createEngine} from './engine.js'
decorate()
const engine=createEngine(document.querySelector('#view'),{quality:'Auto',shadows:true})
engine.preview(89)
let then=performance.now()
function frame(now){
 const dt=Math.min(.066,(now-then)*.001)
 then=now
 engine.spectator(dt)
 document.querySelector('#loading').hidden=true
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
