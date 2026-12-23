import assert from 'node:assert/strict'
import {entries} from '../courses.ts'
import {run} from '../route.ts'
import {platform} from '../side.ts'

for(const [kind,create,entry,position] of [
 ['runner',run,entries[0],{x:1.6,z:4.15}],
 ['platform',platform,entries[2],{x:10.15,y:1.7,ground:true}]
]){
 for(const shield of [0,1]){
  const events=[]
  const game=create(entry,1,name=>events.push(name),{crossStoryComplete:true,help:{shield}})
  Object.assign(game.s,position)
  const crate=kind==='runner'?game.pickups.find(p=>p.z===5&&p.art==='crate'):game.items[0].find(p=>p.x===11&&p.art==='crate')
  assert(crate)
  for(let frame=0;frame<160;frame++)game.step(1/120,kind==='runner'?0:1,false)
  assert.equal(game.s.lives,shield?3:2,kind)
  assert.equal(game.s.shield,0,kind)
  assert.equal(events.filter(name=>name===(shield?'guarded':'heartHit')).length,1,kind)
  assert(!crate.taken)
  for(let frame=0;frame<40&&!crate.taken;frame++)game.step(1/120,kind==='runner'?0:1,true)
  assert(crate.taken,kind)
  assert.equal(game.s.lives,shield?3:2,kind)
 }
 console.log(kind+' crate passed')
}
