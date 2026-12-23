import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {entries} from '../courses.ts'
import {run,length} from '../route.ts'
import {platform} from '../side.ts'

const rows=[]
for(const entry of entries){
 const sections=entry.words?Array.from({length:5},(_,i)=>entry.words.slice(i*5,i*5+5)):entry.sections.map(section=>section.words)
 let objective=0
 for(const [level,words] of sections.entries())for(const [index,[word,,,points]] of words.entries()){
  for(const [pointIndex,point] of points.entries()){
   if(entry.words?point.move!=='miss':!['wrong','other','falseBlock'].includes(point[3]))continue
   const events=[]
   const game=(entry.words?run:platform)(entry,1,(kind,data)=>events.push([kind,data]),{crossStoryComplete:true,help:{shield:1}})
   const s=game.s
   const evidence={game:entry.id+1,level:level+1,word,point:pointIndex+1,kind:entry.words?point.move:point[3]}
   try{
    if(entry.words){
     const phase=points.filter(p=>p.move!=='miss').findIndex(p=>p.z===point.z)
     assert(phase>=0,'Decoy has no matching objective')
     Object.assign(s,{n:objective,phase,x:point.x,z:objective*length+point.z-.5})
     game.down()
    }else{
     Object.assign(s,{n:objective,room:level,index,x:point[0],y:point[1]})
     if(point[3]==='other'&&game.goal()[3]==='either'){
      game.down()
      assert.equal(s.lives,3,'Valid alternate flower charged a heart')
      assert.equal(s.carry,point[2])
      assert.equal(s.phase,1)
      evidence.result='valid alternative'
      rows.push(evidence)
      continue
     }
     if(point[3]==='falseBlock'){
      Object.assign(s,{y:game.goal()[1]+1,v:5,ground:false})
      game.step(1/120,0,false)
     }else game.down()
    }
    assert.equal(s.lives,2,'Wrong choice did not cost one heart')
    assert.equal(s.shield,1,'A wrong choice spent the shield')
    assert.deepEqual(events.filter(([kind])=>kind==='wrongAnswer'),[['wrongAnswer',{word,lives:2}]])
    evidence.result='passed'
   }catch(error){
    evidence.result='OPEN'
    evidence.error=error.message.split('\n')[0]
   }
   rows.push(evidence)
  }
  objective++
 }
}
writeFileSync(process.argv[2]??'acceptance/authored-wrong-actions.json',JSON.stringify(rows,null,2))
const failed=rows.filter(row=>row.result==='OPEN')
for(const row of failed)console.log(JSON.stringify(row))
const wrong=rows.filter(row=>row.result!=='valid alternative')
console.log(wrong.length-failed.length+'/'+wrong.length,'wrong-action placements verified with controller fixtures')
console.log(rows.length-wrong.length,'valid alternate choice verified')
if(failed.length)process.exitCode=1
