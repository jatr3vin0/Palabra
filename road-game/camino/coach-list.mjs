// EVERY line the coach can say in the 40 paths. Plays each recorded run, adds the notes a winning run never shows, and writes COACH.json.
//   node coach-list.mjs            -> rewrite COACH.json            node coach-list.mjs --check [part/parts] -> fail when a line is not in COACH.json
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {cue,chapter,passages,coachTalk} from './coach.ts'
import {coachRare,coachCalls} from './coach-lines.ts'
import {entries} from './courses.ts'
import {platform} from './side.ts'
import {run} from './route.ts'
import {stages,journeyGuide} from './stages.ts'
import {pathCall,yardCalls,villageCalls,game20Calls} from './feedback.ts'
import {trails,tips} from './trails.ts'
const at=f=>readFileSync(new URL(f,import.meta.url)),clips=JSON.parse(at('journeys/controls.json')),check=process.argv.includes('--check'),[part,parts]=(process.argv.find(x=>/^\d+\/\d+$/.test(x))??'0/1').split('/').map(Number)
const all=new Map(),add=(es,from)=>{if(es&&!all.has(es))all.set(es,from)},see=(raw,word,from)=>raw&&add(cue(raw,word).es,from+' <= '+raw)
for(const l of [...Object.values(coachTalk),...Object.values(passages).flat(),...coachCalls])add(l,'fixed')
for(const raw of coachRare)see(raw,'','rare')
for(const table of [yardCalls,villageCalls,game20Calls])for(const row of table)for(const c of row)see(c,'','table')
for(const [id,a] of entries.map(e=>[e.id,e])){if(id%parts!==part)continue
 const g=(a.words?run:platform)(a,1,()=>{});g.reveal?.();let done=false
 add(chapter(id).es,'chapter '+(id+1));for(const z of a.sections??[])add(z.name,'place '+(id+1));for(const step of trails[id]?.steps??[])see(tips[step],'','bonus '+(id+1))
 const stage=stages[id](g.s,()=>{},()=>{done=true})
 const play=(level,rows)=>{for(let [n,x,held] of rows){if(!n)level.jump();else if(n<0)level.down();else while(n-->0){
  if(level===g&&!done&&g.task()[0]===journeyGuide[id][0])play(stage,clips[id])
  level.step(1/120,x,!!held)
  if(level!==g)see(level.tip,'','challenge '+(id+1));else if(!g.s.done)see(pathCall(g,!a.words,id),g.task()[0],'path '+(id+1))}}}
 play(g,JSON.parse(gunzipSync(at('replays/'+id+'.gz'))))
}
if(check){const known=new Set(JSON.parse(at('COACH.json'))),miss=[...all].filter(([es])=>!known.has(es));console.log(all.size,'lines,',miss.length,'not in COACH.json');for(const m of miss)console.log('  ',m.join('   '));process.exit(miss.length?1:0)}
writeFileSync(new URL('COACH.json',import.meta.url),JSON.stringify([...all.keys()].sort(),null,0).replace(/","/g,'",\n"')+'\n');console.log(all.size,'lines')
if(process.argv.includes('--from'))console.log([...all].map(m=>m.join('\t')).join('\n'))
