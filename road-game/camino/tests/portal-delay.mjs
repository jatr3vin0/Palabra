import assert from 'node:assert/strict'
import {portal} from '../portal.ts'

// An unavailable picture cannot ask a question. A slow picture and a slow
// voice each get their own clock. A shield protects even the final heart.
function check(mode){
 const main={n:0,lives:1,shield:mode==='shield'?1:0,coins:0}
 let loaded=false,endVoice,finished=0
 const answers=[]
 const options=[0,1,2].map(i=>({right:i===0,ready:()=>loaded,failed:()=>mode==='missing'}))
 const gate={es:'vende',options,answer:ok=>answers.push(ok)}
 const flight=portal(main,[gate],{id:19,streak:0,first:false,maxLives:1,say(es,end){endVoice=end},sfx(){},lose(){}},()=>finished++)
 const tick=n=>{for(let i=0;i<n;i++)flight.step(.01)}
 tick(950)
 if(mode!=='missing'){
  assert.equal(flight.s.phase,'learn')
  loaded=true
  tick(900)
  assert.deepEqual(answers,[])
  endVoice()
  tick(80)
  assert.deepEqual(answers,[])
  tick(550)
 }
 assert.ok(Number.isFinite(flight.s.travel))
 assert.equal(finished,1,mode)
 assert.deepEqual(answers,mode==='missing'?[]:[false])
 assert.equal(main.shield,0)
 assert.equal(main.lives,mode==='last'?0:1,mode)
}
for(const mode of ['missing','shield','last'])check(mode)
