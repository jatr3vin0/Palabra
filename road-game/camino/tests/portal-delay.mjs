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

// The quicker sunrise flight must still wait for the clip. Move across
// all three lanes with one gesture each, including a right-to-left sweep.
{
 let now=0,done=0,release
 const calls=[],landings=[],sounds=[]
 const main={n:24,lives:3,coins:0,shield:0}
 const gates=['la niebla','la campana','el guardia'].map((es,i)=>({
  es,fresh:false,written:false,options:[0,1,2].map(j=>({right:j===[2,0,1][i]})),
  answer(ok){landings.push([es,ok,now])},
 }))
 const flight=portal(main,gates,{id:0,swift:true,finale:true,first:false,streak:0,maxLives:3,
  wait:()=>2-now,say(es,end){calls.push(es);release=end},sfx(){},lose(kind){assert.equal(kind,sounds.length===2?'bell':'gem');sounds.push(kind)}},()=>done++)
 const tick=n=>{for(let i=0;i<n;i++){now+=.01;flight.step(.01)}}
 tick(185)
 assert.deepEqual(calls,[])
 for(const [i,x] of [600,120,360].entries()){
  tick(280)
  assert.equal(calls.length,i+1)
  assert.equal(calls[i],gates[i].es)
  assert.equal(landings.length,i)
  flight.pointer(x,700,true)
  release()
  tick(80)
  assert.equal(landings.length,i)
  tick(25)
  assert.deepEqual(landings[i].slice(0,2),[gates[i].es,true])
  assert.equal(sounds.length,i+1)
 }
 tick(180)
 assert.equal(done,1)
 assert.equal(main.lives,3)
}

// Moving into either written sign is the answer. Drifting straight
// between the two repeats the word and costs nothing.
{
 const main={n:20,lives:3,coins:0,shield:0},answers=[],calls=[]
 const gates=['muy','porque'].map((es,i)=>({
  es,options:[0,1].map(j=>({right:i!==j})),answer:ok=>answers.push(ok)
 }))
 const f=portal(main,gates,{id:6,swift:true,first:false,streak:0,maxLives:3,
  say(es,end){calls.push(es);end()},sfx(){},lose(){}},()=>{})
 const tick=n=>{for(let i=0;i<n;i++)f.step(.01)}
 tick(700)
 assert.equal(f.solve(),1)
 assert.deepEqual(answers,[])
 assert.deepEqual(calls,['muy','muy'])
 f.pointer(600,700,true)
 tick(400)
 assert.equal(f.solve(),-1)
 assert.deepEqual(answers,[true])
 assert.equal(f.s.lane,0)
 f.pointer(120,700,true)
 tick(320)
 assert.deepEqual(answers,[true,true])
 assert.equal(main.lives,3)
}

// A mistake cannot unlock the exit. Keep the miss, then open it by ear
// on a different, unassisted word.
{
 const landings=[],main={n:22,lives:3,shield:0,coins:0}
 const make=es=>({es,fresh:false,written:false,options:[{right:true},{right:false}],answer(ok){landings.push([es,ok])}})
 let done=0
 const f=portal(main,[make('hombre')],{id:7,swift:true,finale:true,first:false,streak:0,maxLives:3,
  reserve:()=>make('perdón'),say(es,end){end?.()},sfx(){},lose(){}},()=>done++)
 const tick=n=>{for(let i=0;i<n;i++)f.step(.01)}
 tick(120);f.pointer(620,700,true);tick(190)
 assert.equal(main.lives,2)
 tick(440)
 assert.equal(done,0,'The last wrong landing opened the exit')
 assert.deepEqual(landings,[['hombre',false]])
 f.pointer(110,700,true);tick(440)
 assert.equal(done,1)
 assert.deepEqual(landings,[['hombre',false],['perdón',true]])
}

// The middle landing must be steered into as deliberately as either wing.
{
 const answers=[],main={n:22,lives:3,shield:0,coins:0}
 const f=portal(main,[{es:'agua',options:[{right:false},{right:true},{right:false}],answer(ok){answers.push(ok)}}],
  {id:0,swift:true,finale:true,first:false,streak:0,maxLives:3,say(es,end){end?.()},sfx(){},lose(){}},()=>{})
 const tick=n=>{for(let i=0;i<n;i++)f.step(.01)}
 tick(440)
 assert.deepEqual(answers,[])
 f.pointer(360,700,true)
 tick(320)
 assert.deepEqual(answers,[true])
}
