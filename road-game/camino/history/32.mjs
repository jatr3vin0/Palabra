import {makeFlockFixture} from '../qa/32/flock.mjs'
import assert from 'node:assert/strict'

for(const hz of [30,60,120]){
 const {g,s,events,advance,use}=makeFlockFixture(hz)
 use(2.74)
 assert(g.shepherdState().command==='ven'&&events.some(e=>e[1]==='¡Ven!'))
 use(5.06)
 assert(g.shepherdState().command==='ve'&&events.some(e=>e[1]==='¡Ve!'))
 s.x=1.12;use(1.12)
 assert(g.shepherdState().ballArmed)
 advance(5.8,1)
 assert(g.shepherdState().ballExit&&g.shepherdState().ballSize>.7)
 assert(g.shepherdState().ballV===0)
 console.log(hz,'shepherd calls and physical snowball diagnostics passed')
}
