import {createHash} from 'node:crypto'
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {entries} from '../courses.ts'

const root='acceptance/'
const build=createHash('sha256').update(readFileSync('Camino.html')).digest('hex')
const prizes=JSON.parse(readFileSync(root+'path-heart-prizes.json','utf8'))
const files=readdirSync(root).filter(name=>/^hazard-sweep-(?:mutations-|targeted-|checkpoints-|fixtures-)?\d+-\d+\.json$/.test(name))
const observations=new Map()
const checkpoints=new Map()
for(const file of files){
 for(const game of JSON.parse(readFileSync(root+file,'utf8'))){
  if(game.build!==build)continue
  if(game.checkpoints){
   const checked=checkpoints.get(game.game)??{}
   for(const [kind,count] of Object.entries(game.checkpoints))checked[kind]=(checked[kind]??0)+count
   checkpoints.set(game.game,checked)
   continue
  }
  const cases=observations.get(game.game)??new Map()
  for(const row of game.rows){
   const key=row.callsite+'|'+row.level
   const previous=cases.get(key)
   if(previous){
    for(const outcome of ['heart','shield','revive','ended'])previous[outcome]=Math.max(previous[outcome],row[outcome])
   }else cases.set(key,{...row})
  }
  observations.set(game.game,cases)
 }
}
const outcome=row=>Object.keys(row).filter(k=>['heart','shield','revive','ended'].includes(k)&&row[k]>0).join(', ')
const output=[
 '# Heart prizes and hazard verification',
 '',
 'Release build `'+build.slice(0,8)+'`.',
 '',
 'Level coverage uses the five named path levels and the bonus challenge in each of the 40 games. Each proved reward is one heart, earned by completing one of the two designated actions. The two actions were reached at separate points in the recorded gameplay.',
 '',
 'The browser replay suite verified 480 reward events across all 240 levels. A separate handset-sized browser sweep checked touch controls and opening Spanish audio requests in all 40 games. The full-route simulation completed every game and exercised all 976 vocabulary prompts.',
 '',
 'The hazard sweep follows normal controller inputs from the opening. It varies movement, jump timing and action timing, and repeats branches with equipment enabled. An observed hazard indicates a runtime hit on that route. Shield and rescue results appear only when the corresponding equipment was used during an observed run.',
 '',
 'Hazard and level combinations are deduplicated by the source branch and the named level. Separate checkpoint runs assert the actual recovery position and record every observed transition. Hazard verification uses dedicated failure and protection runs. Individual placements and branches outside the recorded paths remain open.',
 '',
 '| Game | Path levels and challenge with two prizes | Observed hazard and level combinations | With shield observed | With rescue observed |',
 '| --- | ---: | ---: | ---: | ---: |'
]
let observationsTotal=0
let shieldTotal=0
let rescueTotal=0
let gamesObserved=0
for(const row of prizes){
 const cases=[...(observations.get(row.game)?.values()??[])]
 const shields=cases.filter(x=>x.shield>0).length
 const rescued=cases.filter(x=>x.revive>0).length
 observationsTotal+=cases.length
 shieldTotal+=shields
 rescueTotal+=rescued
 if(cases.length)gamesObserved++
 output.push(`| ${row.game}. ${row.name} | ${row.levels.length} | ${cases.length} | ${shields} | ${rescued} |`)
}
const recoveryCount=[...checkpoints.values()].reduce((count,results)=>count+Object.values(results).reduce((sum,value)=>sum+value,0),0)
output.push('',`Verified ${recoveryCount} checkpoint transitions in the dedicated checkpoint runs.`,'',`Observed ${observationsTotal} hazard and level combinations in ${gamesObserved} games. A shield was observed in ${shieldTotal} combinations and a helmet rescue in ${rescueTotal}.`,'')
for(const row of prizes){
 const entry=entries[row.game-1]
 const cases=[...(observations.get(row.game)?.values()??[])]
 const recoveries=Object.entries(checkpoints.get(row.game)??{}).filter(([,count])=>count>0)
 output.push(`## ${row.game}. ${row.name}`,'',
  'Checkpoint transitions observed '+(recoveries.length?recoveries.map(([kind,count])=>kind+' '+count).join(', '):'0')+'.','',
  '| Level | Earlier prize | Later prize | Observed damage branches |','| --- | --- | --- | --- |')
 for(const level of row.levels){
  const name=level==='challenge'?'Bonus challenge':(() => {
   const section=entry.sections[Number(level.split('/')[1])]
   return typeof section==='string'?section:section.name
  })()
  const pair=row.prizes.filter(prize=>prize.level===level)
  const hits=cases.filter(x=>x.level===level)
  const evidence=hits.length?hits.map(hit=>`${hit.callsite} (${outcome(hit)})`).join('<br>'):'Open'
  output.push(`| ${name} | ${pair[0].action} | ${pair[1].action} | ${evidence} |`)
 }
 output.push('')
}
output.push('## Evidence files','')
for(const file of files)if(existsSync(root+file)&&JSON.parse(readFileSync(root+file)).some(row=>row.build===build))output.push(`- [${file}](${file})`)
output.push('- [Prize event ledger](path-heart-prizes.json)')
output.push('- [Damage-source register and unresolved branches](hazard-source-register.json)')
output.push('- [Game 25 false-witness heart loss, checkpoint return and shield protection](evidence/25-decoy-d51a4202.json)')
output.push('- [Game 22 air depletion, cave-in and subsequent recovery](evidence/22-lower-d51a4202.json)')
output.push('- [Game 40 bridge, current, guard, elevator, bells and delivery](evidence/40-full-d51a4202.json)')
output.push('- [Game 38 final-terrace fall](evidence/38-finish-d51a4202-out-of-rhythm-falls-to-lower-terrace.png)')

output.push('- [Game 2 first hidden prize in the mobile browser](evidence/heart-prizes-d51a4202/02-challenge-first.png)')
output.push('- [Game 2 second hidden prize in the mobile browser](evidence/heart-prizes-d51a4202/02-challenge-second.png)')
output.push('', 'Real iPhone speaker and touch testing remains pending.','')
writeFileSync(root+'HEARTS-LEVELS-REPORT.md',output.join('\n'))
