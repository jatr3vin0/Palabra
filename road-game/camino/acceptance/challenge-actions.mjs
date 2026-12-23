import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {entries} from '../courses.ts'
import {equipment} from '../armor.ts'
import {challengeMeter,stages} from '../stages.ts'

const build=createHash('sha256').update(readFileSync('Camino.html')).digest('hex')
const inputs=JSON.parse(readFileSync('journeys/controls.json'))
const reports=[]
const path=process.argv[2]??'acceptance/challenge-actions.json'

function simulate(entry,trace,mutation,until=Infinity){
 const events=[]
 const wallet={...equipment({}),level:entry.id,coins:0,shards:0,deaths:0}
 let complete=false,frame=0,progress=-1,changedInputs=0,injected=false
 const markers=[]
 const g=stages[entry.id](wallet,(name,data)=>{
  if(!mutation||frame>=mutation.from)events.push({frame,name,data})
 },()=>{complete=true})
 const measure=()=>{
  const next=challengeMeter(entry.id,g).value
  if(next>progress){progress=next;markers.push({value:next,frame})}
 }
 measure()
 outer:for(const [ticks,axis,held] of trace){
  if(frame>=until||wallet.done||complete)break
  const active=mutation&&frame>=mutation.from&&frame<(mutation.to??Infinity)
  if(ticks===0){if(active&&mutation.type==='no jump')changedInputs++;else g.jump()}
  else if(ticks<0){if(active&&mutation.type==='no action')changedInputs++;else g.down()}
  else for(let i=0;i<ticks;i++){
   if(frame>=until||wallet.done||complete)break outer
   const changed=mutation&&frame>=mutation.from&&frame<(mutation.to??Infinity)
   if(changed&&!injected&&['extra action','early jump'].includes(mutation.type)){
    if(mutation.type==='extra action')g.down()
    else g.jump()
    injected=true
    changedInputs++
   }
   const movement=changed&&mutation.type==='opposite direction'?-axis:changed&&mutation.type==='stop moving'?0:axis
   const hold=!!held&&!(changed&&mutation.type==='no action')
   if(movement!==axis||hold!==!!held)changedInputs++
   g.step(1/120,movement,hold)
   frame++
   measure()
  }
 }
 return {complete,done:wallet.done??false,lives:wallet.lives,deaths:wallet.deaths,coins:wallet.coins+(complete?0:g.s.coins??0),frame,progress,markers,events,changedInputs}
}

for(const entry of entries){
 const normal=simulate(entry,inputs[entry.id])
 assert(normal.complete,entry.name+' successful challenge inputs')
 const points=new Set([0,...normal.markers.map(marker=>Math.max(0,marker.frame-120)),Math.max(0,normal.frame-120)])
 const samples=[]
 for(const from of points){
  const until=Math.min(normal.frame+1,from+420)
  const baseline=simulate(entry,inputs[entry.id],null,until)
  for(const type of ['no jump','no action','opposite direction','stop moving','extra action','early jump']){
   const trial=simulate(entry,inputs[entry.id],{from,type},until)
   const baselineEffects=new Set(baseline.events.filter(event=>event.frame>=from).map(event=>JSON.stringify([event.name,event.data])))
   const effects=trial.events.filter(event=>['wrongAnswer','heartHit','guarded','impact','bad','contact'].includes(event.name)&&!baselineEffects.has(JSON.stringify([event.name,event.data]))).slice(0,12)
   let result='NO FAILURE CONFIRMED'
   if(!trial.changedInputs)result='NO INPUT CHANGED'
   else if(trial.deaths>baseline.deaths)result='HEART LOSS'
   else if(trial.progress<baseline.progress||baseline.complete&&!trial.complete)result='PROGRESS LOST'
   else if(trial.coins<baseline.coins)result='REWARD MISSED'
   else if(effects.length)result='FEEDBACK OBSERVED'
   let continuation
   if(result==='NO FAILURE CONFIRMED'){
    const following=simulate(entry,inputs[entry.id],{from,to:until,type})
    continuation={complete:following.complete,progress:following.progress,deaths:following.deaths,lives:following.lives,coins:following.coins}
    if(following.deaths>normal.deaths)result='LATER HEART LOSS'
    else if(!following.complete)result='LATER PROGRESS LOST'
    else if(following.coins<normal.coins)result='LATER REWARD MISSED'
    else result='ALTERNATE COMPLETION'
   }
   samples.push({from,until,type,result,continuation,changedInputs:trial.changedInputs,baseline:{progress:baseline.progress,complete:baseline.complete,deaths:baseline.deaths},
    observed:{progress:trial.progress,complete:trial.complete,deaths:trial.deaths},effects})
  }
 }
 const outcomes=Object.fromEntries([...new Set(samples.map(s=>s.result))].map(result=>[result,samples.filter(s=>s.result===result).length]))
 reports.push({game:entry.id+1,name:entry.name,build,outcomes,markers:normal.markers,samples})
 writeFileSync(path,JSON.stringify(reports,null,2))
 console.log(entry.id+1,entry.name,JSON.stringify(outcomes))
}
