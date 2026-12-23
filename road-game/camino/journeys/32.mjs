import {flockAct} from '../flock.ts'
import {play} from './play.mjs'
import assert from 'node:assert/strict'

play(flockAct,({g,s,step,until,wait,act,jump})=>{
 const field=g.shepherdState

 function steer(x){
  for(let i=0;i<1080;i++){
   const f=field(),speed=Math.abs(s.vx)
   if(Math.abs(s.x-x)<.14&&speed<.4)return
   const friction=f.damped==='grava'?4.43:.87
   const power=f.lamb?5.57:8.52
   const delay=Math.log1p(friction*speed/power)/friction
   const brakePoint=s.x+Math.sign(s.vx)*(speed-power*delay)/friction
   if(f.gate<=0&&Math.abs(s.x-7.72)<1&&Math.sign(s.x-7.72)!==Math.sign(x-7.72)&&!s.y)jump()
   step(Math.abs(x-brakePoint)<.05&&speed<.4?0:Math.sign(x-brakePoint))
  }
 }
 function closePen(n){
  for(let i=0;i<30&&!s.done;i++){
   let f=field()
   if(f.count===n&&!f.herd.at(-1).inside){
    if(f.gate>0){steer(7.06);act()}
    if(field().locked||s.done)return
   }
   if(f.gate<1.5){steer(7.06);if(field().gate<=0)act()}
   f=field()
   if(f.herd.at(-1).inside){steer(8.82);wait(156)}
   const outside=f.herd.slice(0,n).filter(a=>!a.inside&&!a.caught)
   if(!outside.length){wait(36);continue}
   const ahead=Math.min(...outside.map(a=>a.x))
   steer(Math.max(.47,Math.min(6.95,ahead-.9)))
   for(let j=0;j<9;j++){
    f=field()
    if(f.count===n&&!f.herd.at(-1).inside||f.locked||f.gate<.52)break
    const missing=f.herd.slice(0,n).filter(a=>!a.inside&&!a.caught)
    if(!missing.length)break
    steer(Math.max(.46,Math.min(7.03,Math.min(...missing.map(a=>a.x))-.69)))
    if(Math.abs(s.x-5.06)<.3)act()
    wait(28)
   }
  }
  assert(s.done||field().locked,'pen did not close on '+n)
 }

 steer(4.16);act()
 closePen(3)
 steer(1.67);jump();wait(15);act()
 steer(7.06);if(field().gate<=0)act()
 until(()=>s.room===1,()=>step(1))
 until(()=>s.room===2,()=>{
  if(s.x>4.35&&s.x<5.4&&!s.y)jump()
  step(s.x>9.39?0:1)
 })
 steer(4.16);act()
 closePen(4)
})
