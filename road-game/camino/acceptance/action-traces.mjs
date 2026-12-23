import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {gunzipSync} from 'node:zlib'

const traceHooks=new Map([
 ['route.ts',[' function reward(b:Beat){','  globalThis.observeAuthoredAction?.(s.n,s.phase,b.move)']],
 ['side.ts',[' function earn(){','  globalThis.observeAuthoredAction?.(s.n,s.phase,goal()[3])']]
])
const hook=registerHooks({load(url,context,next){
 const loaded=next(url,context)
 const mark=traceHooks.get(url.split('/').at(-1))
 if(!mark)return loaded
 const source=new TextDecoder().decode(loaded.source)
 assert(source.includes(mark[0]))
 return {...loaded,source:source.replace(mark[0],mark.join('\n'))}
}})
const {entries}=await import('../courses.ts')
const {run}=await import('../route.ts')
const {platform}=await import('../side.ts')
const {stages}=await import('../stages.ts')
const {trails}=await import('../trails.ts')
const build=createHash('sha256').update(readFileSync('Camino.html')).digest('hex')
const inputs=JSON.parse(readFileSync('journeys/controls.json'))
const out=process.argv[2]??'acceptance/action-traces.json'
const report=[]

function drive(controller,trace,onInput){
 let frame=0
 for(const [part,[frames,axis,hold]] of trace.entries()){
  if(frames===0){onInput?.(part,frame,'Jump');controller.jump()}
  else if(frames<0){onInput?.(part,frame,'Action');controller.down()}
  else for(let tick=0;tick<frames;tick++){
   onInput?.(part,++frame,hold?'Hold Action':axis?'Move':'Advance')
   controller.step(1/120,axis,!!hold)
  }
 }
}

for(const entry of entries){
 const points=[],observed=new Map()
 let wordIndex=0,action
 const levels=entry.words?entry.sections.map((_,index)=>entry.words.slice(index*5,index===entry.sections.length-1?undefined:index*5+5)):entry.sections.map(section=>section.words)
 for(const [level,words] of levels.entries())for(const [word,,,locations] of words){
  let phase=0
  for(const [index,point] of locations.entries()){
   const type=entry.words?point.move:point[3]
   const alternative=['miss','wrong','falseBlock','other'].includes(type)
   points.push({id:[entry.id+1,wordIndex+1,index+1].join('.'),level:level+1,word,type,phase:alternative?null:phase++,point,action:undefined})
  }
  wordIndex++
 }
 const g=(entry.words?run:platform)(entry,1,()=>{})
 let complete=false
 const challenge=stages[entry.id](g.s,()=>{},()=>{complete=true})
 drive(challenge,inputs[entry.id])
 assert(complete,entry.name+' challenge')
 globalThis.observeAuthoredAction=(word,phase,type)=>observed.set(word+'/'+phase,{...action,observedType:type})
 const trace=JSON.parse(gunzipSync(readFileSync('replays/'+entry.id+'.gz')))
 g.reveal()
 drive(g,trace,(part,frame,input)=>action={part,frame,input})
 assert(g.s.done&&g.s.lives>0,entry.name+' main path')
 for(const row of points)if(row.phase!==null)row.action=observed.get((+row.id.split('.')[1]-1)+'/'+row.phase)
 report.push({game:entry.id+1,name:entry.name,build,challengeComplete:complete,detours:trails[entry.id].steps,points})
 writeFileSync(out,JSON.stringify(report,null,2))
 console.log(entry.id+1,points.length,points.filter(row=>row.action).length)
}
hook.deregister()
