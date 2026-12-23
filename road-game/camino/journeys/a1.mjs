import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import {run} from '../route.ts'
import {stages,journeyGuide} from '../stages.ts'
import {trailRace,apparitions} from '../engagement.ts'
import assert from 'node:assert/strict'
const clips=JSON.parse(readFileSync('journeys/controls.json'))
const dir='journeys/a1-logs'
mkdirSync(dir,{recursive:true})
let words=0
assert.equal(new Set(apparitions.map(a=>a[0])).size,40)
for(const a of entries){
 const id=a.id,len=(a.words||a.sections.flatMap(z=>z.words)).length
 const store=new Map(),cache={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 let seed=id+91
 const rng=()=>((seed=seed*16807%2147483647)/2147483647)
 const make=(person=0,mix=false)=>trailRace(id,len,cache,person,mix,()=>{},rng)
 const race=make(),log=[],events=[],create=a.words?run:platform
 const notify=(k,v)=>{
  if(k==='report'&&v[1]===true){events.push(v[0]);race.earn(g.task()[0]);race.mission(v[0],g.task()[0],g.s)}
  if(k==='bad')race.miss('restan '+(len-g.s.n))
  if(k==='milestone')race.milestone(v)
  if(k==='coin'||k==='gem')race.loot()
 }
 const g=create(a,1,notify);g.s.engaged=true;g.reveal()
 let done=false
 const stage=stages[id](g.s,notify,()=>{done=true})
 const path=JSON.parse(gunzipSync(readFileSync('replays/'+id+'.gz')))
 function play(level,rows){
  for(let [n,x,held] of rows){
   if(!n){race.hit('J',g.s);level.jump()}
   else if(n<0){race.hit('A',g.s);level.down()}
   else while(n-->0){
    if(level===g&&!done&&g.task()[0]===journeyGuide[id][0])play(stage,clips[id])
    race.tick(1/120/race.s.wave)
    level.step(1/120,x,!!held)
    if(race.s.time>=log.length/4)log.push([+race.s.time.toFixed(2),g.s.n,level===stage?1:0,level.s.x,level.s.y,level.s.z,race.s.points,race.s.chain,+race.s.wave.toFixed(3),race.pending.length])
   }
  }
 }
 play(g,path)
 assert(race.s.milestone>0,'missing challenge '+id);assert(done&&g.s.done&&g.s.lives>0,'route '+id+' '+g.s.n)
 assert.equal(new Set(events).size,len,'credits '+id)
 race.tick(1.1);race.finish();assert.equal(race.s.found,len);assert.equal(race.s.bounty,50);assert.equal(g.s.seals,5)
 const probe=make(1),p=probe.s,awards=[],waves=[]
 for(let i=0;i<20;i++){
  const prev=p.points;probe.earn('palabra'+i);probe.tick(1)
  assert.equal(prev,p.points);probe.tick(.06);awards.push(p.points-prev)
 }
 assert.deepEqual(awards.slice().sort((a,b)=>a-b),[...Array(14).fill(20),...Array(5).fill(40),110])
 for(let i=0;i<5;i++){probe.miss('1 m');assert(!p.chain&&p.last.includes('1 m'))}
 for(let i=0;i<180;i++){probe.tick(1);waves.push(p.wave)}
 assert(Math.max(...waves.slice(120))>Math.max(...waves.slice(0,60)))
 assert(p.record.until>90&&p.record.until<400)
 probe.tick(p.record.until-.01);probe.tick(.02);assert(p.event>0)
 for(const k of p.pattern)probe.hit(k,g.s)
 assert.equal(p.event,0);probe.tick(1.1);probe.finish()
 const mix=make(0,true),again=make()
 assert(mix.s.record.complete&&mix.s.remix&&mix.s.wave>0)
 assert.equal(new Set([race.s.rule,mix.s.rule,again.s.rule]).size,3)
 assert(mix.rows.some(r=>r.i===1));mix.earn('oro');mix.tick(1.1)
 const bypass=create(a,1,()=>{});bypass.s.engaged=true;bypass.reveal()
 for(let i=0;i<len;i++){bypass.step(1/120,0,false);bypass.bypass()}
 assert(bypass.s.done&&!bypass.s.awarded,'skip '+id)
 writeFileSync(dir+'/'+(id+1)+'.json.gz',gzipSync(JSON.stringify({id,name:a.name,seed:1,words:len,points:race.s.points,stage:clips[id],path,columns:'seconds wordIndex inStage x y z score chain pace pending'.split(' '),log,probes:{awards,waves,event:p.title}})))
 console.log(id+1,a.name,len,race.s.points,Math.floor(race.s.time)+'s',p.title)
 words+=len
}
assert.equal(words,976)
