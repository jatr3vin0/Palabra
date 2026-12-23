import '../qa/27/rail.mjs'
import assert from 'node:assert/strict'
import {silverAct} from '../silver.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=silverAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 let switched=false
 for(let i=0;i<30*hz&&!s.done;i++){
 const z=g.mineState().z
 s.x=z<13?5:z<24?2:z<66?8:2
 if(z>20&&z<22&&!switched){g.down();switched=true}
 if(z>=90)g.down()
 if(z>=60&&z<65)s.t=2
 g.step(1/hz,0,false)
}
assert(s.done);assert(events.some(a=>a[1]==='¡Agáchate!'));assert(events.some(a=>String(a[1]).startsWith('Curva final')))
 console.log(hz,'silver passed')
}
