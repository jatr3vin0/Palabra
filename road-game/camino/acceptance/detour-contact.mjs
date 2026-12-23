import assert from 'node:assert/strict'
import {equipment} from '../armor.ts'
import {passage} from '../passage.ts'
import {trails} from '../trails.ts'

const cases={
 slide:{position:{x:7,y:-.49,v:-4},axis:1,fall:true},
 pipe:{position:{x:7,y:-.49,v:-4},axis:1,fall:true},
 glide:{position:{x:7,y:-.49,v:-4},axis:1,fall:true},
 lift:{position:{x:7,y:-.49,v:-4},axis:1,fall:true},
 vine:{position:{x:7,y:-.49,v:-4},axis:1,fall:true},
 hook:{position:{x:7,y:-.49,v:-4},axis:1,fall:true},
 ice:{position:{x:7,y:-.49,v:-4},axis:1,fall:true},
 cart:{position:{x:6,y:-.49,v:-4,ride:true},axis:1,fall:true},
 horse:{position:{x:6,ride:true},axis:1},
 race:{position:{x:10,run:3},axis:1},
 roll:{position:{x:10,run:3},axis:1},
 cloak:{position:{x:6},axis:1},
 shrink:{position:{x:6},axis:1},
 boss:{position:{x:8},axis:0},
 stomp:{position:{x:5},axis:0}
}

let total=0
for(const [level,trail] of trails.entries())for(const [trailStep,kind] of trail.steps.entries()){
 const probe=cases[kind]
 if(!probe)continue
 for(const protection of [null,probe.fall?'revive':'shield']){
  const events=[]
  const wallet={...equipment({}),level,trailStep,engaged:true}
  if(protection)wallet[protection]=1
  const game=passage(wallet,(name,data)=>events.push([name,data]),()=>assert.fail('Unexpected win'))
  Object.assign(game.s,probe.position)
  game.step(1/120,probe.axis,false)
  assert.equal(wallet.lives,protection?3:2,trail.name+' '+kind)
  assert.deepEqual(events.filter(([name])=>name==='heartHit'),protection?[]:[['heartHit',{lives:2}]])
  if(protection)assert.equal(wallet[protection],0)
  assert(game.s.fail>0)
  for(let frame=0;frame<65;frame++)game.step(1/120,0,false)
  assert.equal(game.s.x,1.5)
  assert.equal(game.s.fail,0)
  assert.equal(wallet.lives,protection?3:2)
 }
 total++
}
console.log(total,'authored detour stages with hazard, protection and retry checks')
