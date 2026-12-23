import {promiseAct} from '../../promise-act.ts'
import {platform} from '../../side.ts'
import {prison} from '../../paths/30.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const m={coins:0,engaged:true,stats:{enemySlow:1}}
 const events=[],g=promiseAct(m,(...event)=>events.push(event),()=>{}),s=g.s
 const tick=(axis=0,held=false)=>g.step(1/hz,axis,held)
 const use=x=>{s.x=x;g.down();tick()}
 use(1);assert(g.castleState().cellKey)
 use(9.15);assert.equal(s.room,2)
 use(2.66);assert.deepEqual(g.castleState().clue,['derecha','izquierda','arriba'])
 s.x=3.72;g.jump();tick();assert.equal(s.room,0)
 assert(g.castleState().chuteUsed)
 use(1.89);assert.equal(s.room,1)
 const clear=g.castleState().radius
 use(7.72);assert(g.castleState().real&&g.castleState().radius<clear)
 g.jump()
 for(let i=0;i<hz*.22;i++)tick()
 g.jump();tick();assert.equal(g.castleState().refusedJumps,1)
 s.y=s.v=0;use(5.57);assert.equal(g.castleState().oil,6)
 use(4.23);assert(!g.castleState().real&&g.castleState().dropped)
 g.jump()
 for(let i=0;i<hz*.22;i++)tick()
 g.jump();tick()
 assert.equal(g.castleState().secondJumps,1)
 s.y=s.v=0;use(4.23);use(1.19);use(9.14)
 s.x=5.37
 for(let i=0;i<hz*4&&!g.castleState().wallOpen;i++)tick(1,true)
 assert(g.castleState().wallOpen)
 use(9.16);assert.equal(s.room,3)
 for(let i=0;i<hz*30&&!s.done;i++){
  const f=g.castleState()
  s.x=[8,2,5,8][f.passed]||8
  if(f.passed===2&&f.escapeZ>51.16&&!s.y)g.jump()
  tick()
 }
 assert(s.done&&m.shield===1&&m.hints===1&&m.coins===11,JSON.stringify({s,m,castle:g.castleState()}))
 const a=platform(prison,1,()=>{}),p=a.s
 Object.assign(p,{room:0,index:4,n:4,phase:2,y:4})
 for(const x of [130,135,140]){p.x=x;a.down()}
 assert.equal(p.letters,'SUR');assert.equal(p.coins,9)
 Object.assign(p,{room:3,index:2,n:17,phase:2,x:95,y:4,shock:1.63,pulses:1,ground:true})
 a.step(1/hz,0);assert.equal(p.pulses,0)
 for(let i=0;i<2;i++){p.shock=1.63;p.y=5;p.ground=false;a.step(1/hz,0)}
 assert.equal(p.phase,3)
 console.log(hz,'castle passed')
}
