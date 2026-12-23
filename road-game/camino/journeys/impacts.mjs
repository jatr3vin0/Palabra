import assert from 'node:assert/strict'
import {run} from '../route.ts'
import {yard} from '../paths/00.ts'
import {pilgrimage} from '../pilgrimage.ts'
import {pathCall} from '../feedback.ts'
import {laneAxis} from '../touch.ts'
const hits=[],record=(event,value)=>hits.push([event,value])
const g=run(yard,1,record),s=g.s
s.engaged=true
g.reveal()
function walk(lane,n){for(let i=0;i<n;i++)g.step(1/120,laneAxis(lane,s.x,s.vx))}
assert.match(pathCall(g,false,0),/Izquierda · Entra en la casa/)
walk(0,500)
assert(s.z>14&&s.z<16&&!s.awarded)
walk(1,160)
assert(s.z<16&&!s.awarded&&s.stopReason.includes('Castillo cerrado'))
walk(-1,165)
assert.equal(s.awarded,1)
assert.match(pathCall(g,false,0),/tejados/)
const h=pilgrimage(s,record,()=>{})
const advance=(n)=>{for(let i=0;i<n;i++)h.step(1/120,0,false)}
advance(520)
assert(h.s.z>13&&h.s.z<15&&!h.s.deaths)
h.down();advance(280)
assert(h.s.z>20&&h.s.z<22&&!h.s.deaths)
assert.match(h.tip,/Roca/)
h.down();advance(65)
assert(h.s.z>22&&h.s.gold>=3&&h.objects.find(o=>o.k==='rock').used)
assert(hits.some(([k,v])=>k==='burst'&&v.includes('Roca')))
advance(240)
assert(h.s.deaths===1&&hits.some(([k,v])=>k==='impact'&&v.includes('Tortuga')))
console.log('House, wrong fork, correction, solid crate, blocked rock, spin reward, turtle recovery passed')
