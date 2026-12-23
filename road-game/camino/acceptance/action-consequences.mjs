import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import {run,length} from '../route.ts'

const out=process.argv[2]??'acceptance/action-consequences.json'
const build=createHash('sha256').update(readFileSync('Camino.html')).digest('hex')
const history=[]
const gravityActions=new Set(['land','jump','bounce','bump','paint','catch','crush','smash','guard','echo','gavel','quake','waveJump','bossLatch','push','rush','traffic','sneak','crawl','wait','release','dash','retreat','harvest'])
const physicalJump=new Set(['branch','rail','web','crate','log','chain','stone','rock','stack','boards','sack','wagon'])
const prerequisites={
 serve:'Missing carried object',pour:'Missing container',unlock:'Missing key',
 fragile:'Missing cargo',stool:'Missing stool',drink:'Missing drink',cool:'Missing valve positions',
 keyGate:'Missing promise key',buy:'Missing coins',pay:'Missing coins',
 board:'Raft absent',clock:'Early action'
}
function fixture(entry,n,room,index,phase){
 const events=[]
 const g=(entry.words?run:platform)(entry,1,(kind,data)=>events.push({kind,data}),{crossStoryComplete:true,help:{shield:1}})
 Object.assign(g.s,entry.words?{n,phase,engaged:true}:{room,index,n,phase,engaged:true})
 return {g,s:g.s,events}
}
function result(row,fixture,prior){
 const {g,s,events}=fixture
 const deduction=events.filter(e=>e.kind==='heartHit'||e.kind==='wrongAnswer')
 if(deduction.length)assert.equal(s.lives,prior.lives-deduction.length)
 const state={n:s.n,phase:s.phase,lives:s.lives,shield:s.shield}
 const shows=events.filter(e=>['impact','contact','guarded','heartHit','wrongAnswer'].includes(e.kind))
 assert(!events.some(e=>e.kind==='report'&&e.data[1]===true),'Wrong input paid out the objective')
 assert.equal(s.n,prior.n,'Wrong input completed the objective')
 if(!shows.length)throw Error('No consequence reached by the fixture')
 Object.assign(row,{evidence:shows,state,result:'PASS'})
}
for(const entry of entries){
 let n=0
 const rows=[]
 const groups=entry.words?entry.sections.map((_,i)=>entry.words.slice(i*5,i===entry.sections.length-1?undefined:i*5+5)):entry.sections.map(s=>s.words)
 for(const [room,words] of groups.entries())for(const [index,[word,,,points]] of words.entries()){
  const goals=points.filter(p=>entry.words?p.move!=='miss':!['wrong','other','falseBlock'].includes(p[3]))
  for(const [placement,p] of points.entries()){
   const type=entry.words?p.move:p[3]
   const phase=goals.indexOf(p)
   const row={id:[entry.id+1,n+1,placement+1].join('.'),level:room+1,word,type,result:'OPEN',scenario:''}
   rows.push(row)
   if(type==='other'&&goals[0]?.[3]==='either'){
    row.scenario='A sunflower is also correct';row.result='VALID ALTERNATIVE'
    continue
   }
   try{
    const test=fixture(entry,n,room,index,Math.max(phase,0)),{g,s,events}=test
    const prior={n,lives:s.lives}
    if(entry.words){
     const boundary=n*length+p.z
     if(type==='miss'){
      s.phase=goals.findIndex(goal=>goal.z===p.z)
      assert(s.phase>=0,'Decoy missing matching objective')
      Object.assign(s,{x:p.x,z:boundary-.5})
      row.scenario='Submit the authored decoy'
      g.down()
     }else if(['jump','duck','slam','dash','toss','dive','surface','heal'].includes(type)||['smash','shield'].includes(type)&&!phase){
      row.scenario=type==='jump'?'Move into the goal without jumping':'Reach the goal without using the required move'
      const obstacle=type==='jump'&&physicalJump.has(p.art)||['duck','smash','shield'].includes(type)
      Object.assign(s,{x:p.x,z:boundary+(entry.id===0?-.9:.61),mask:0})
      if(!obstacle&&!['dive','toss','heal'].includes(type))g.down()
      for(let tick=0;tick<180&&!events.some(e=>['impact','contact','wrongAnswer','heartHit','guarded'].includes(e.kind))&&s.phase===phase&&!s.done;tick++)g.step(1/120,0,false)
     }else{
      row.scenario='Commit from the wrong lane'
      Object.assign(s,{x:p.x<=0?2.5:-2.5,z:boundary-.29})
      g.down()
      for(let tick=0;tick<35&&!events.some(e=>['impact','contact','wrongAnswer','heartHit','guarded'].includes(e.kind))&&s.phase===phase&&!s.done;tick++)g.step(1/120,0,false)
     }
    }else if(type==='falseBlock'||type==='wrong'||type==='other'){
     row.scenario=type==='falseBlock'?'Jump into the wrong block':'Submit the authored decoy'
     Object.assign(s,{x:p[0],y:p[1]})
     if(type==='falseBlock'){
      Object.assign(s,{y:g.goal()[1]+1,v:5,ground:false})
      g.step(1/120,0,false)
     }else g.down()
    }else if(gravityActions.has(type)||prerequisites[type]&&!(type==='pour'&&word==='fuego')){
     row.scenario=prerequisites[type]??'Press Action when the objective calls for a different movement'
     Object.assign(s,{x:p[0],y:p[1],ground:true})
     if(type==='clock')s.clock=1.42
     if(type==='board')s.clock=Math.PI/1.64
     g.down()
    }else{
     row.scenario='Use the Action button outside the object’s interaction range'
     const [x,y]=p
     const far=x>g.zone().width/2?1:g.zone().width-1
     Object.assign(s,{x:far,y,ground:true})
     g.down()
     if(s.n!==n||s.phase!==phase)throw Error('Out-of-range input advanced the objective')
     assert.equal(s.lives,prior.lives,'Exploring away from the goal cost a heart')
     row.result='OUT-OF-RANGE SAFE'
     continue
    }
    result(row,test,prior)
    if(entry.words&&type==='jump'&&physicalJump.has(p.art)){
     // Crossing a physical jump obstacle without jumping must spend one
     // shield or one heart. A cue alone is insufficient for this case.
     assert(row.evidence.some(event=>event.kind==='guarded'),word+' did not contact the obstacle')
     const bare=fixture(entry,n,room,index,phase)
     Object.assign(bare.s,{shield:0,x:p.x,z:n*length+p.z+(entry.id===0?-.9:.61)})
     for(let tick=0;tick<180&&!bare.events.some(event=>event.kind==='heartHit')&&!bare.s.done&&bare.s.phase===phase;tick++)bare.g.step(1/120,0,false)
     assert.equal(bare.s.lives,2,word+' obstacle heart loss')
     assert(bare.events.some(event=>event.kind==='heartHit'))
     assert.equal(bare.s.phase,phase,word+' missed jump advanced the objective')
     // Continuous contact is one impact. Recovery remains available through Jump.
     for(let tick=0;tick<12;tick++)bare.g.step(1/120,0,false)
     assert.equal(bare.s.lives,2,word+' repeated penalty while against the same obstacle')
     row.unprotectedImpact=true
    }
   }catch(error){row.result='OPEN';row.detail=error.message.split('\n')[0]}
  }
  n++
 }
 history.push({game:entry.id+1,name:entry.name,build,rows})
 writeFileSync(out,JSON.stringify(history,null,2))
 console.log(entry.id+1,rows.filter(r=>r.result==='PASS').length,rows.length)
}
const all=history.flatMap(game=>game.rows)
for(const status of ['PASS','OUT-OF-RANGE SAFE','VALID ALTERNATIVE','OPEN']){
 console.log(status,all.filter(row=>row.result===status).length)
}
if(all.some(row=>row.result==='OPEN'))process.exitCode=1
