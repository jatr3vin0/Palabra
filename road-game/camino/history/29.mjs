import '../qa/29/river.mjs'
import assert from 'node:assert/strict'
import {glowAct} from '../glow.ts'

for(const hz of [30,60,120]){
 const events=[]
 const g=glowAct({coins:0,shield:0},(...event)=>events.push(event),()=>{})
 const {s}=g
 const advance=(duration,axis=0,held=false)=>{
  for(let i=0;i<Math.round(duration*hz);i++)g.step(1/hz,axis,held)
 }
 s.room=2;s.pace=1;s.x=3.12;s.y=.4
 advance(.91)
 assert.equal(g.riverState().dropChoice,0)
 assert(g.riverState().landed)
 advance(1.1,-1)
 assert(s.x>=1.57)
 s.x=3.54;g.down();advance(1/hz)
 assert(g.riverState().treasure&&s.coins===7)
 s.x=9.17;advance(1/hz)
 assert.equal(s.room,3)
 s.x=9.18
 for(let i=0;i<hz*8&&s.room===3;i++)advance(1/hz)
 assert.equal(s.room,4)
 s.x=8.06
 for(let i=0;i<hz*11&&!s.done;i++){
  const clock=g.riverState().fish.clock
  if(clock>1.28&&clock<1.39&&!s.y)g.jump()
  if(s.x<7.8)advance(1/hz,1,true)
  else advance(1/hz,0,true)
 }
 assert(s.done&&g.main.coins>=12)
 assert(events.some(e=>e[1]==='¡Pez!'))
 console.log(hz,'river commitment and lamp diagnostics passed')
}
