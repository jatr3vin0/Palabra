import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {gunzipSync} from 'node:zlib'

const checkpointHooks=new Map([
 ['scene.ts',{
  signature:"  hit(x:number,kind:'contact'|'fall'|'retry'='contact'){",
  wrapped:`  hit(x:number,kind:'contact'|'fall'|'retry'='contact'){
   const deaths=main.deaths??0
   const worn=main.shield+(main.revive??0)
   state.auditedHit(x,kind)
   const shouldRecover=(main.deaths??0)>deaths||kind==='fall'&&main.shield+(main.revive??0)<worn
   if(!s.done&&shouldRecover)globalThis.verifyHeartCheckpoint?.('challenge scene',[s.x,s.y,s.v],[x,0,0],true)
  },
  auditedHit(x:number,kind:'contact'|'fall'|'retry'){`
 }],
 ['route.ts',{
  signature:" function fail(danger='',damaging=false){",
  wrapped:` function fail(danger='',damaging=false){
   const before=s.deaths
   const armor=s.shield+s.revive
   auditedFail(danger,damaging)
   if(!s.done)globalThis.verifyHeartCheckpoint?.('runner',s.z,s.n*length,s.deaths!==before||s.shield+s.revive!==armor)
  }
  function auditedFail(danger='',damaging=false){`
 }],
 ['side.ts',{
  signature:" function miss(cost=false,reason='',fall=false,answer=false){",
  wrapped:` function miss(cost=false,reason='',fall=false,answer=false){
   const before=s.deaths
   const armor=s.shield+s.revive
   const safe=s.safe.slice()
   const protectedFall=fall&&armor>0
   const allowed=!s.delay&&!s.done
   auditedMiss(cost,reason,fall,answer)
   if(!s.done&&allowed)globalThis.verifyHeartCheckpoint?.('platform',[s.x,s.y],protectedFall?safe:s.checkpoint,s.deaths!==before||s.shield+s.revive!==armor)
  }
  function auditedMiss(cost=false,reason='',fall=false,answer=false){`
 }],
 ['pilgrimage.ts',{
  signature:' function hurt(reason:string){',
  wrapped:` function hurt(reason:string){
   const before=main.deaths
   const armor=main.revive??0
   auditedHurt(reason)
   if(!s.done&&(before!==main.deaths||armor!==(main.revive??0)))globalThis.verifyHeartCheckpoint?.('pilgrimage',s.z,s.check,true)
  }
  function auditedHurt(reason:string){`
 }]
])
const hook=registerHooks({load(url,context,next){
 const loaded=next(url,context)
 const file=url.split('/').at(-1)
 const checkpoint=checkpointHooks.get(file)
 if(file!=='armor.ts'&&!checkpoint)return loaded
 const source=new TextDecoder().decode(loaded.source)
 if(checkpoint){
  assert(source.includes(checkpoint.signature))
  return {...loaded,source:source.replace(checkpoint.signature,checkpoint.wrapped)}
 }
 const declaration='export function resolveHeartHit(s:HeartWallet,emit:(kind:string,data?:any)=>void,fall=false){'
 assert(source.includes(declaration))
 return {...loaded,source:source.replace(declaration,`
 export function resolveHeartHit(s:HeartWallet,emit:(kind:string,data?:any)=>void,fall=false){
  const previous={lives:s.lives,shield:s.shield,revive:s.revive??0,deaths:s.deaths??0,done:s.done}
  const result=resolveObservedHeartHit(s,emit,fall)
  globalThis.heartAudit?.(previous,s,result,fall,new Error().stack)
  return result
 }
 function resolveObservedHeartHit(s:HeartWallet,emit:(kind:string,data?:any)=>void,fall=false){`)}
}})

const {entries}=await import('../courses.ts')
const {equipment,resolveHeartHit}=await import('../armor.ts')
const {stages}=await import('../stages.ts')
const {platform}=await import('../side.ts')
const {run}=await import('../route.ts')
const targetedInputs=JSON.parse(readFileSync('acceptance/fixtures/heart-inputs.json','utf8'))
const stageInputs=JSON.parse(readFileSync('journeys/controls.json','utf8'))
const lower=+(process.env.CAMINO_FIRST??1)-1
const upper=+(process.env.CAMINO_LAST??40)
const selected=process.env.CAMINO_GAMES?.split(',').map(Number)
const all=[]
const build=createHash('sha256').update(readFileSync('Camino.html')).digest('hex')
const stride=+(process.env.CAMINO_STRIDE??5)
const mutations=process.env.CAMINO_MUTATIONS==='1'
const targeted=process.env.CAMINO_TARGETED==='1'
const checkOnly=process.env.CAMINO_CHECKPOINTS==='1'
const fixturesOnly=process.env.CAMINO_FIXTURES==='1'
const output='acceptance/hazard-sweep-'+(mutations?'mutations-':targeted?'targeted-':checkOnly?'checkpoints-':fixturesOnly?'fixtures-':'')+(selected?.join('_')??(lower+1)+'-'+upper)+'.json'
let trial
globalThis.verifyHeartCheckpoint=(kind,actual,expected,cost)=>{
 if(!trial||!cost)return
 assert.deepEqual(actual,expected,kind+' checkpoint')
 trial.checkpoints[kind]=(trial.checkpoints[kind]??0)+1
}
globalThis.heartAudit=(before,after,result,fall,stack)=>{
 if(!trial||result==='ended'&&before.done)return
 if(['heart','ended'].includes(result)){
  assert.equal(after.lives,before.lives-1)
  assert.equal(after.deaths,before.deaths+1)
  assert.equal(Boolean(after.done),after.lives===0)
 }else{
  assert.equal(after.lives,before.lives)
  assert.equal(after.deaths,before.deaths)
  assert.equal(after[result],before[result]-1)
 }
 const callsite=stack.split('\n').slice(2,6).filter(line=>!line.includes('heart-hazard-sweep.mjs'))
  .map(line=>line.match(/\/camino\/([^/:]+\.ts):(\d+)/)?.slice(1).join(':')).filter(Boolean).slice(0,3).join(' ← ')
 const key=callsite+'/'+(trial.bonus?'challenge':'path/'+(trial.main.room??Math.floor(trial.main.n/5)))
 const observation=trial.results.get(key)??{callsite,level:key.split('/').slice(1).join('/'),fall,heart:0,shield:0,revive:0,ended:0}
 observation[result]++
 trial.results.set(key,observation)
}
function drive(controller,inputs,frames=Infinity,afterStep){
 let elapsed=0
 for(const [ticks,axis,held] of inputs){
  if(elapsed>=frames)break
  if(!ticks)controller.jump()
  else if(ticks<0)controller.down()
  else for(let i=0;i<ticks&&elapsed<frames;i++){
   controller.step(1/120,axis,held)
   elapsed++
   afterStep?.(elapsed)
  }
 }
}
const policies=[
 [[900,0,false]],[[900,1,false]],[[900,-1,false]],
 [[-1],[900,1,true]],[[-1],[900,-1,true]],
 [[0],[120,1,false],[0],[600,1,false]]
]
for(const entry of (selected?entries.filter(entry=>selected.includes(entry.id+1)):entries.slice(lower,upper))){
 const results=new Map()
 const checkpoints={}
 const trace=JSON.parse(gunzipSync(readFileSync('replays/'+entry.id+'.gz')))
 const stageTrace=stageInputs[entry.id]
 function probe(bonus,armor,steps,offset,alternative,observe){
  const main=bonus?{...equipment(armor),level:entry.id,engaged:true,coins:0,done:false,deaths:0}:null
  const controller=bonus?stages[entry.id](main,()=>{},()=>{}):entry.words?run(entry,1,()=>{},armor):platform(entry,1,()=>{},armor)
  const wallet=main??controller.s
  controller.reveal?.()
  trial={bonus,main:wallet,results,checkpoints}
  drive(controller,steps,offset,observe&&((frames)=>observe(frames,controller,trial)))
  if(alternative&&!wallet.done)drive(controller,alternative)
  trial=null
 }
 const cuts=[]
 const hazardCuts=new Map()
 let last=-1
 if(!fixturesOnly)probe(false,{},trace,Infinity,null,(frame,controller)=>{
  const flags=controller.s
  const {n}=flags
  if(targeted)for(const [name,armed] of Object.entries({
   chase:flags.chaser>=0||flags.hunt>0, wave:flags.front, arena:flags.arena>0,
   shock:flags.shock>0, pit:flags.y<0, cart:flags.cart>0
  }))if(armed&&!hazardCuts.has(name+'/'+Math.floor(n/5)))hazardCuts.set(name+'/'+Math.floor(n/5),frame)
  if(n!==last){last=n;if(n%stride===0)cuts.push(frame)}
 })
 probe(true,{},targetedInputs[entry.id].parts,Infinity)
 probe(true,{crossStoryComplete:true,help:{shield:5,revive:3,lives:7}},targetedInputs[entry.id].parts,Infinity)
 // Each branch begins at the regular start and follows recorded movement,
 // jump and action inputs up to the first objective in that path level.
 if(!mutations&&!targeted&&!fixturesOnly)for(const offset of cuts)for(const policy of policies){
  probe(false,{},trace,offset,policy)
  probe(false,{crossStoryComplete:true,help:{shield:5,revive:3,lives:7}},trace,offset,policy)
 }
 const frames=stageTrace.reduce((sum,row)=>sum+Math.max(0,row[0]),0)
 if(!mutations&&!targeted&&!checkOnly&&!fixturesOnly)for(let offset=0;offset<frames;offset+=stride===1?150:240)for(const policy of policies){
  probe(true,{},stageTrace,offset,policy)
  probe(true,{crossStoryComplete:true,help:{shield:5,revive:3,lives:7}},stageTrace,offset,policy)
 }
 if(targeted)for(const offset of hazardCuts.values())for(const policy of policies.slice(0,5)){
  probe(false,{},trace,offset,policy)
  probe(false,{crossStoryComplete:true,help:{shield:5,revive:3,lives:7}},trace,offset,policy)
 }
 if(mutations)for(const [index,row] of stageTrace.entries()){
  const [n,x,held]=row
  if(n>0&&n<15)continue
  const alternate=n<=0?stageTrace.filter((_,i)=>i!==index):
   stageTrace.map((input,i)=>i===index?[n,-x,!held]:input)
  probe(true,{},alternate,Infinity)
  probe(true,{crossStoryComplete:true,help:{shield:5,revive:3,lives:7}},alternate,Infinity)
 }
 const rows=[...results.values()].sort((a,b)=>a.level.localeCompare(b.level)||a.callsite.localeCompare(b.callsite))
 all.push({game:entry.id+1,name:entry.name,build,rows,checkpoints})
 writeFileSync(output,JSON.stringify(all,null,2))
 console.log(entry.id+1,entry.name,rows.length)
}
for(const outcome of [
 [{lives:2,shield:1,revive:0},false,'shield'],
 [{lives:2,shield:1,revive:1},true,'revive'],
 [{lives:4,shield:0,revive:0},false,'heart'],
 [{lives:1,shield:0,revive:0},true,'ended']
]){
 const [wallet,fall,result]=outcome
 assert.equal(resolveHeartHit(wallet,()=>{},fall),result)
}
hook.deregister()
