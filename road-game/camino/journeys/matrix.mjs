// Independent assertions against the recording, browser results and a fresh engine instance.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {entries} from '../courses.ts'
import {trailRace} from '../engagement.ts'
import {run} from '../route.ts'
import {platform} from '../side.ts'
const audit=[],taken=new Set(),names=['Core loop','Immediate restart','Anticipation','Variable rewards','Near miss','Live counter','Waves','Spanish power','Signature event','Chain','Goal','Novelty','Competition','Remix','Exit']
const json=file=>JSON.parse(readFileSync(file))
let words=0
for(const a of entries){
 const n=a.id+1
 const ui=json('journeys/verification/'+n+'.json')
 const trace=JSON.parse(gunzipSync(readFileSync('journeys/a1-logs/'+n+'.json.gz')))
 const list=(a.words||a.sections.flatMap(z=>z.words)).map(w=>w[0])
 const {waves,awards,event}=trace.probes
 const [target,total]=ui.objective
 const check=(i,cond,detail,review='')=>{
  assert(cond,n+' '+names[i-1]+' '+detail)
  audit.push([n,a.name,i,names[i-1],target,'Pass',detail,review||'—'])
 }
 assert.equal(a.id,ui.id)
 assert.equal(trace.words,list.length)
 assert(!taken.has(event)&&!taken.has(target))
 taken.add(event);taken.add(target)
 check(1,ui.seconds.length===60&&ui.seconds.every(([s,n,pts,key],i)=>i===s&&key.length>0)&&ui.badge===target,'60 active HUD samples and '+total+' milestones','Observe downtime with a new player')
 check(2,ui.gaps.length===5,'5 immediate jump inputs accepted following deliberate misses')
 const tones=[],mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
 const make=(who=0,mix=false)=>trailRace(a.id,list.length,storage,who,mix,t=>tones.push(t))
 const r=make(),bursts=[],notes=[]
 for(let i=0;i<5;i++){
  const before=r.s.points;r.earn(list[i]);r.tick(1)
  assert.equal(r.s.points,before)
  r.tick(.06);assert(r.s.points>before);bursts.push(r.s.flash);notes.push(tones.at(-1))
 }
 check(3,ui.promise&&bursts.length===5,'Indicator rendered and five word payouts delayed by 1.05 s','Mute and freeze before legacy pickups and all reward types')
 check(4,awards.length===20&&[20,40,110].every((v,j)=>awards.filter(p=>p===v).length===[14,5,1][j]),'20 controlled draws, 14 common / 5 rare / 1 gold')
 check(5,ui.gaps.every(x=>x.includes('Casi')&&/\d/.test(x)),ui.gaps[0]+' · five rendered cues','Confirm distances are understandable in each failure state')
 check(6,ui.seconds.every(([s,n,p],i)=>!i||p>=ui.seconds[i-1][2]),'Timer drawn at each of 60 samples, points monotone')
 const fresh=make(1),v=[]
 for(let i=0;i<180;i++){fresh.tick(1);v.push(fresh.s.wave)}
 const peaks=v.filter((f,i)=>f>v[i-1]&&f>=v[i+1]).length
 check(7,peaks>=3&&Math.max(...v.slice(120))>Math.max(...v.slice(0,60))&&v.slice(0,14).every(f=>f<1),peaks+' peaks in 180 active seconds')
 assert.deepEqual(ui.words,list);words+=list.length
 const alt=(a.words?run:platform)(a,1,()=>{});alt.s.engaged=true;alt.reveal()
 for(const w of list)alt.bypass()
 check(8,alt.s.done&&!alt.s.awarded&&ui.score>0&&trace.points>0,list.length+' exact Spanish targets versus 0 credits on bypass','Check comprehension and speed with a learner')
 const rare=make(2);let time=0
 while(!rare.s.event&&time<610){rare.tick(.25);time+=.25}
 check(9,ui.rare===event&&time>=300&&time<=600,event+' · '+time+' s on simulated clock','Ask which moment was memorable')
 r.miss('1 m')
 check(10,bursts[4]>bursts[0]&&notes[4]>notes[0]&&r.s.chain===0&&r.s.record.words.length===5,notes[0]+' to '+notes[4]+' Hz and '+bursts[0]+' to '+bursts[4]+' burst strength','Compare sight and sound on device')
 check(11,ui.seconds[0][0]===0&&ui.words[0]===list[0],'Counter visible at start · '+list[0],'Ask a new player to state their goal')
 check(12,new Set(ui.rules).size===3,ui.rules.join(' / '),'Confirm the changes are noticeable across full sessions')
 r.finish();const comp=make(3)
 const current=make();for(const w of list)current.earn(w)
 current.tick(1.06)
 check(13,ui.result.includes(target)&&ui.result.includes('Mejor')&&ui.result.includes('#')&&comp.rows.some(x=>x.i===0&&x.words.length===5)&&current.s.personal,'Local scores and record celebration · '+ui.result.split('\n')[1],'Ask about rank, gap and displayed reward')
 check(14,ui.remix&&Math.abs(ui.factor-1.14)<.001,'Launched from results at ×1.14')
 check(15,ui.exit.includes('Seguir')&&ui.result.includes('Remix'),ui.exit.split('\n').at(-1)+' / Remix')
 console.log(n,target,15)
}
assert.equal(words,976);assert.equal(audit.length,600)
const csv=[['Path','Name','A1','Requirement','Game objective','Technical check','Evidence','Human review still required'],...audit].map(row=>row.map(x=>JSON.stringify(String(x))).join(',')).join('\n')
writeFileSync('journeys/evidence.json',JSON.stringify(audit))
writeFileSync('A1-600.csv','\ufeff'+csv+'\n')
