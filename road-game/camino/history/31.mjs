import '../qa/31/castle.mjs'
import assert from 'node:assert/strict'
import {promiseAct} from '../promise-act.ts'

for(const hz of [30,60,120]){
 const events=[],g=promiseAct({coins:0,stats:{enemySlow:1}},(...event)=>events.push(event),()=>{})
 const {s}=g
 const tick=(axis=0,held=false)=>g.step(1/hz,axis,held)
 const use=x=>{s.x=x;g.down();tick()}
 use(1)
 for(let i=0;i<=hz*45;i++)tick()
 assert.equal(g.castleState().post,1)
 assert(events.some(e=>e[0]==='bell'))
 use(9.15);use(2.64)
 assert.deepEqual(g.castleState().clue,['izquierda','derecha','abajo'])
 s.x=3.74;g.jump();tick()
 use(3.78);assert(g.castleState().fake)
 use(5.38)
 for(let i=0;i<hz*.52;i++)tick()
 assert(g.castleState().throwX>6.4)
 use(1.91);use(7.73);use(1.19)
 s.x=2.82
 for(let i=0;i<hz*10;i++)tick()
 assert.equal(g.castleState().tier,3)
 s.x=4.96
 for(let i=0;i<hz*.25;i++)tick(1)
 assert(s.x<5.19&&g.castleState().stops>0)
 use(s.x)
 for(let i=0;i<hz*5.7;i++)tick()
 assert.equal(g.castleState().tier,0)
 assert(g.castleState().patrols.some(p=>p.mode==='busca llave'))
 console.log(hz,'castle decoy, heat and bell diagnostics passed')
}
