import assert from 'node:assert/strict'
import {saltFixture} from '../qa/28/ice.mjs'

for(const hz of [30,60,120]){
 const {main,events,g,s,advance,action}=saltFixture(hz)
 s.room=2;action(1.84)
 assert.equal(s.room,4)
 s.x=7.8;advance(.26)
 assert(g.brineState().chain>0)
 advance(.78)
 assert.equal(s.room,1)
 assert.equal(main.lives,2)

 s.room=2;s.x=7.32;s.y=.5;s.v=-2
 advance(.084)
 assert(g.brineState().standingOnCrab)
 const x=g.brineState().crabX
 advance(3.65)
 assert(events.some(a=>a[1]==='¡Se levanta!'))
 assert(g.brineState().crabTime<=0&&Math.abs(g.brineState().crabX-x)>.1)

 s.room=3
 s.x=3.02;g.jump();advance(1/hz)
 assert.equal(g.measure(),1)
 advance(2.24)
 assert.equal(g.measure(),1)
 s.x=6.82;g.jump();advance(1/hz)
 assert.equal(g.measure(),2)
 advance(2.35)
 assert.equal(g.measure(),1)
 console.log(hz,'salt bridge, crab and pillar diagnostics passed')
}
