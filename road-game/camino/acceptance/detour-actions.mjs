import assert from 'node:assert/strict'
import {equipment} from '../armor.ts'
import {passage} from '../passage.ts'
import {trails} from '../trails.ts'
import {writeFileSync} from 'node:fs'

const rejected={forge:10,shop:7,exit:11,key:12,lock:12,torch:11,lever:11,rescue:11,
 rock:10,bomb:10,stamp:4,toss:11,root:7,bean:7,block:4,statue:4}
const hazard=new Set(['slide','pipe','glide','lift','vine','hook','ice','cart','horse','race','roll','cloak','shrink','boss','stomp'])
const outcomes=[]
for(const [level,trail] of trails.entries())for(const [trailStep,kind] of trail.steps.entries()){
 const row={game:level+1,stage:trailStep+1,kind}
 outcomes.push(row)
 const wallet={...equipment({}),level,trailStep,engaged:true,coins:0}
 const events=[]
 const game=passage(wallet,(kind,value)=>events.push({kind,value}),()=>assert.fail('Unexpected completion after wrong input'))
 if(rejected[kind]!==undefined){
  game.s.x=rejected[kind]
  game.down()
  assert(events.some(event=>event.kind==='contact'),trail.name+' '+kind+' had no recovery cue')
  assert.equal(wallet.trailStep,trailStep)
  assert.equal(wallet.lives,3)
  row.result='BLOCKED WITH CUE'
  row.events=events
 }else if(hazard.has(kind)){
  // The matching fixture stresses damage, armor expenditure and retry.
  row.result='HAZARD IN detour-contact.mjs'
 }else{
  // A button away from its target is an exploration input. It must not
  // complete the detour, grant currency, or charge the player.
  if(kind==='wall')game.s.x=6
  game.down()
  assert.equal(game.s.p,0)
  assert.equal(game.s.won,0)
  assert.equal(wallet.coins,0)
  assert.equal(wallet.lives,3)
  row.result='OUT-OF-RANGE SAFE'
 }
}
writeFileSync(process.argv[2]??'acceptance/detour-actions.json',JSON.stringify(outcomes,null,2))
console.log(outcomes.length,'detour stages inventoried')
for(const result of [...new Set(outcomes.map(row=>row.result))])console.log(result,outcomes.filter(row=>row.result===result).length)
