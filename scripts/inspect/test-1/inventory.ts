import {ALL_WORDS,UNIT_BY_ID,BY_ID,SPELLED,pictureOf,sentenceOf} from '../../../src/quest/words'
import {stationWords,STATION_COUNT} from '../../../src/quest/stations'
import checks from '../../../src/quest/data/picture-checks.json'
import man from '../../../public/voice-clips/manifest.json'
const loc=new Map<string,number[]>()
for(let i=0;i<STATION_COUNT;i++)for(const w of stationWords(i))loc.set(w.id,[...loc.get(w.id)??[],i+1])
const clips=new Map(Object.values(man.clips).flatMap(d=>Object.entries(d)))
const rows=ALL_WORDS.map(w=>{
 const [,sheet,i]=w.emoji.split(':')
 const s=sentenceOf(w.id)
 return {...w,band:UNIT_BY_ID[w.u!]?.cefr,stops:loc.get(w.id),byId:BY_ID[w.id]?.es,byText:SPELLED.get(w.es)?.id,byPic:pictureOf(w.es),label:checks[sheet]?.labels[i],clip:clips.get(w.es),sayClip:w.say&&clips.get(w.say),s,exampleClip:s&&clips.get(s.es)}
})
await Bun.write("scripts/inspect/test-1/local/words.json",JSON.stringify(rows))
console.log(rows.length,rows.filter(w=>w.emoji).length,new Set(rows.filter(w=>w.emoji).map(w=>w.emoji)).size)
