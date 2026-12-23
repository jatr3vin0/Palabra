import {tombFixture} from '../qa/34/mirror.mjs'
import assert from 'node:assert/strict'

for(const hz of [30,60,120]){
 const {s,events,advance,use,view}=tombFixture(hz)
 s.y=1
 use(9.55)
 assert.equal(s.room,4)
 use(6.87);assert(s.coins===3)
 use(1.12);assert(s.room===0&&s.x>2)
 use(2.27)
 assert(!view().lit)
 for(let i=0;i<4;i++){use(3.23);advance(.11)}
 assert(events.filter(e=>e[1]==='¡Escucha!').length===4)
 assert(view().awoken>0)
 use(2.27)
 assert(view().lit)
 console.log(hz,'pipe and echo diagnostics passed')
}
