import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import {run} from '../route.ts'
import {stages} from '../stages.ts'
import {awardHeartPrize} from '../heart-prizes.ts'

const challenges=JSON.parse(readFileSync('journeys/controls.json','utf8'))
const results=[]
const retryWallet={lives:3}
let prizesOnRetry=0
for(let visit=0;visit<2;visit++){
 awardHeartPrize(retryWallet,'path/0',0,'Primera acción',()=>prizesOnRetry++)
 awardHeartPrize(retryWallet,'path/0',1,'Segunda acción',()=>prizesOnRetry++)
}
assert.equal(retryWallet.lives,5)
assert.equal(prizesOnRetry,2)
for(const entry of entries){
 const skip=entry.words?run(entry,1,()=>{}):platform(entry,1,()=>{})
 skip.s.engaged=true
 skip.reveal()
 for(let n=0;n<5;n++)skip.bypass()
 assert.equal(skip.s.lives,3,entry.name+' paid a prize for skipping')
}

function play(controller,inputs){
 for(const [frames,axis,held] of inputs){
  if(frames===0)controller.jump()
  else if(frames<0)controller.down()
  else for(let frame=0;frame<frames;frame++)controller.step(1/120,axis,held)
 }
}
for(const entry of entries){
 const prizes=[]
 let controller,stage
 const announce=(kind,data)=>{
  if(kind==='heartPrize')prizes.push({...data,time:stage?.s.t??controller.s.clock,lives:controller.s.lives})
 }
 controller=entry.words?run(entry,1,announce):platform(entry,1,announce)
 controller.reveal()
 let completed=false
 stage=stages[entry.id](controller.s,announce,()=>{completed=true})
 play(stage,challenges[entry.id])
 assert(completed,entry.name)
 stage=null
 play(controller,JSON.parse(gunzipSync(readFileSync('replays/'+entry.id+'.gz'))))
 assert(controller.s.done&&controller.s.lives>0,entry.name)
 const levels=['challenge',...entry.sections.map((_,index)=>'path/'+index)]
 for(const level of levels){
  const pair=prizes.filter(prize=>prize.level===level)
  assert.equal(pair.length,2,entry.name+' '+level+' '+JSON.stringify(pair))
  assert.deepEqual(pair.map(prize=>prize.point),[0,1],entry.name+' '+level)
  assert(pair[1].time-pair[0].time>.25,entry.name+' '+level+' prizes overlapped')
 }
 assert.equal(prizes.length,levels.length*2,entry.name)
 results.push({game:entry.id+1,name:entry.name,levels,prizes})
 console.log(entry.id+1,entry.name,levels.length,prizes.length)
}
writeFileSync('acceptance/path-heart-prizes.json',JSON.stringify(results,null,2))
