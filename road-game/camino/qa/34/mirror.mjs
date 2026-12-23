import {mirrorsAct} from '../../mirrors.ts'
import assert from 'node:assert/strict'

export function tombFixture(hz){
 const main={coins:0,engaged:true,stats:{enemySlow:1}}
 const events=[],g=mirrorsAct(main,(...event)=>events.push(event),()=>{}),s=g.s
 function advance(seconds,axis=0,held=false){for(let i=0;i<Math.round(hz*seconds);i++)g.step(1/hz,axis,held)}
 function use(x){s.x=x;g.down();advance(1/hz)}
 function until(test,axis=0){for(let i=0;i<hz*10&&!test();i++)advance(1/hz,axis);assert(test(),JSON.stringify(s))}
 return {g,s,main,events,advance,use,until,view:g.tombState}
}

for(const hz of [30,60,120]){
 const {g,s,main,advance,use,until,view}=tombFixture(hz)
 use(8.25)
 assert(s.msg.startsWith('Sello'))
 use(4.17);use(4.17);advance(.79)
 assert(view().seal)
 use(8.25)
 assert(s.msg.startsWith('Peso'))
 s.x=2.15;until(()=>view().stoneLatch,1)
 s.y=1
 use(8.25)
 assert.equal(s.room,1)
 use(3.32);advance(.47)
 use(4.18);assert(view().partnerLamp)
 use(5.27);until(()=>view().secondLatch)
 use(6.91);until(()=>view().slotOpen)
 use(9.39);assert.equal(s.room,2)
 use(5);assert.equal(view().early,1)
 until(()=>view().late===1)
 while(view().flashes<3){until(()=>view().ready);use(5)}
 until(()=>s.done)
 assert(main.shield===1&&main.coins===12)
 assert(view().rise>2.3)
 console.log(hz,'weighted tomb and dawn diagnostics passed')
}
