import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'

const dir='acceptance/'
const build=createHash('sha256').update(readFileSync('Camino.html')).digest('hex')
const runs=readdirSync(dir).filter(name=>/^hazard-sweep-(?:mutations-|targeted-)?\d+-\d+\.json$/.test(name))
const confirmed=new Map()
for(const file of runs)for(const game of JSON.parse(readFileSync(dir+file))){
 if(game.build!==build)continue
 for(const record of game.rows)for(const location of record.callsite.split(' ← ')){
  const entry=confirmed.get(location)??{games:new Set(),heart:false,shield:false,revive:false}
  entry.games.add(game.game)
  entry.heart||=Boolean(record.heart||record.ended)
  entry.shield||=Boolean(record.shield)
  entry.revive||=Boolean(record.revive)
  confirmed.set(location,entry)
 }
}
const stages=readFileSync('stages.ts','utf8').split('\n')
const byFactory=new Map()
for(const line of stages){
 const match=line.match(/^import \{(\w+)\} from '\.\/(\w[\w-]*\.ts)'/)
 if(match)byFactory.set(match[1],match[2])
}
const selected=new Map([['route.ts','Runner levels'],['side.ts','Platform levels']])
for(const [id,line] of stages.filter(line=>/^ stage\(/.test(line)).entries()){
 const name=byFactory.get(line.match(/stage\((\w+)/)[1])
 if(name)selected.set(name,selected.has(name)?selected.get(name)+', '+(id+1):String(id+1))
}
const registry=[]
for(const [file,games] of selected.entries()){
 for(const [i,source] of readFileSync(file,'utf8').split('\n').entries()){
  const code=source.trim()
  if(code.startsWith('//')||code.startsWith('import ')||code.startsWith('function '))continue
  const shaped=/\b(?:resolveHeartHit|hurt|contact|hit|damage|damageCart|restartCavern|retryRidge|hazard|strike|penalty)\(/.test(code)
  const fall=/\b(?:restore|lose)\([^)]*[, ](?:true|'fall'|'hit')\)/.test(code)
  const checkpoint=/\bmiss\(true|\bfail\((?:'La ola|s.pushing\?)/.test(code)
  if(!shaped&&!fall&&!checkpoint)continue
  let disposition='Damaging branch'
  if(/'retry'|'stagger'/.test(code))disposition='Coverage depends on contact mode'
  const location=file+':'+(i+1)
  const evidence=confirmed.get(location)
  registry.push({
   location,games,disposition,source:code,
   observation:evidence?{...evidence,games:[...evidence.games].sort((a,b)=>a-b)}:null
  })
 }
}
writeFileSync(dir+'hazard-source-register.json',JSON.stringify(registry,null,2))
console.log(registry.length,'source lines inspected;',registry.filter(row=>row.observation).length,'had a recorded resolver call')
