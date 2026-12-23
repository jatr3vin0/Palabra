import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {entries} from '../courses.ts'
import {run,length} from '../route.ts'
import {platform} from '../side.ts'

const groundObstacles=new Set(['crate','stump','stone','debris','bug','skylight'])
const platformObstacles=new Set(['crate','brick','cracked','stack'])
const results=[]
for(const entry of entries){
 const events=[]
 const create=shield=>(entry.words?run:platform)(entry,1,(kind,data)=>events.push([kind,data]),{crossStoryComplete:true,help:{shield}})
 const catalog=create(0)
 const placements=entry.words?catalog.pickups.map((item,index)=>({item,index,room:Math.floor(item.z/length)})).filter(({item})=>groundObstacles.has(item.art)):
  catalog.items.flatMap((items,room)=>items.map((item,index)=>({item,index,room}))).filter(({item})=>platformObstacles.has(item.art))
 for(const {item,index,room} of placements){
  const record={game:entry.id+1,room:room+1,art:item.art,x:item.x,y:item.y,z:item.z}
  try{
   for(const shield of [0,1]){
    events.length=0
    const game=create(shield)
    const s=game.s
    const solid=['crate','stump','brick','cracked','stack'].includes(item.art)
    if(entry.words)Object.assign(s,{n:room,z:item.z-.8,x:item.x})
    else Object.assign(s,{room,index:0,n:entry.sections.slice(0,room).reduce((sum,section)=>sum+section.words.length,0),x:item.x-.69,y:item.y,ground:true,vx:4,hatch:entry.id===2&&room===2})
    const axis=entry.words?0:1
    for(let tick=0;tick<45&&!events.some(([name])=>name==='guarded'||name==='heartHit');tick++)game.step(1/120,axis,false)
    assert.equal(s.lives,shield?3:2)
    assert.equal(s.shield,0)
    assert.deepEqual(events.filter(([name])=>name==='heartHit'),shield?[]:[['heartHit',{lives:2}]])
    if(solid){
     const prop=entry.words?game.pickups[index]:game.items[room][index]
     assert(!prop.taken)
     for(let tick=0;tick<20;tick++)game.step(1/120,axis,false)
     assert.equal(s.lives,shield?3:2,'Repeated loss while continuously against the prop')
     for(let tick=0;tick<25&&!prop.taken;tick++)game.step(1/120,axis,true)
     assert(prop.taken,'The correct input did not clear the prop')
    }
   }
   record.result='passed'
  }catch(error){
   record.result='OPEN'
   record.error=error.message
   console.log(JSON.stringify(record))
  }
  results.push(record)
 }
}
writeFileSync(process.argv[2]??'acceptance/authored-contact.json',JSON.stringify(results,null,2))
const passed=results.filter(row=>row.result==='passed').length
console.log(passed+'/'+results.length,'authored static obstacle checks')
if(passed!==results.length)process.exitCode=1
