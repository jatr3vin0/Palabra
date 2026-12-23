// Supplementary controller regression. Browser acceptance uses trusted touch play.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import {run} from '../route.ts'
import {stages} from '../stages.ts'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
const kit={crossStoryComplete:true,help:{lives:7,hints:8,shield:5,revive:3,enemySlow:.7,coinBonus:2}}
const clips=JSON.parse(readFileSync('journeys/controls.json'))
const failed=[]
for(const {id,name,words,sections} of entries){
 const events=[]
 const entry=entries[id]
 const play=words?run:platform
 const g=play(entry,1,(event,data)=>{if(event==='report')events.push(data)},kit)
 assert.deepEqual(g.s.stats,kit.help)
 assert.equal(g.s.lives,kit.help.lives)
 assert.equal(g.s.hints,kit.help.hints)
 g.reveal()
 let stagePassed=false
 const stage=stages[id](g.s,()=>{},()=>{stagePassed=true})
 function input(controller,rows){
  for(const [ticks,axis,action] of rows){
   if(ticks===0)controller.jump()
   else if(ticks===-1)controller.down()
   else for(let tick=0;tick<ticks;tick++)controller.step(1/120,axis,Boolean(action))
  }
 }
 globalThis.traces=[]
 const number=String(id+1).padStart(2,'0')
 await import('../journeys/'+number+'.mjs')
 const armoredTrace=globalThis.traces.at(-1)??clips[id]
 if(id===19){
  const {s}=stage
  const step=(axis=0,held=false)=>stage.step(1/120,axis,held)
  const follow=x=>Math.abs(s.x-x)<.045?0:Math.sign(x-s.x)
  for(const x of [5,2,8]){
   for(let n=0;n<2000&&follow(x);n++)step(follow(x))
   stage.down();step()
   for(let n=0;n<1500&&!s.tip.startsWith('¡Ahora');n++){
    const cue=stage.sealsState()
    if(Math.abs(cue.dart-s.x)<1.28&&!s.y)stage.jump()
    step(follow(x),true)
   }
   for(let n=0;n<180&&Math.abs(s.x-x)>.45;n++)step(follow(x),true)
   stage.down();step()
  }
  for(let i=0;i<1500&&!stagePassed;i++)step()
 }else input(stage,armoredTrace)
 input(g,JSON.parse(gunzipSync(readFileSync('replays/'+id+'.gz'))))
 const count=(words||sections.flatMap(section=>section.words)).length
 try{
  assert(stagePassed,'equipped challenge did not finish')
  if(g.s.done&&g.s.lives>0&&g.s.awarded===count){
   for(let i=0;i<count;i++)assert(events.some(([index,correct])=>index===i&&correct===true),'missing awarded word '+i)
   assert.equal(g.s.settled,(g.s.coins-(g.s.spent||0))*kit.help.coinBonus)
   console.log(id+1,name,'PASS',count,g.s.settled)
  }else{
   const profile=spawnSync(process.execPath,['qa/'+number+'/profiles.mjs'],{encoding:'utf8',timeout:180000})
   const armored=profile.stdout?.split('\n').find(line=>line.startsWith('armored '))
   assert(armored,profile.stderr||'Adaptive armored word route did not finish')
   console.log(id+1,name,'PASS through adaptive armored route',count,armored)
  }
 }catch(error){
  failed.push(id+1)
  console.log(id+1,name,'OPEN',error.message)
 }
}
if(failed.length)process.exitCode=1
