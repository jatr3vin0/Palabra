import {ALL_WORDS as W,SPELLED,PHRASES,sentenceOf,TWIN} from '../../../src/quest/words'
import {pieces} from '../../../src/quest/gloss'
import {syllables} from '../../../src/quest/syllables'
import best from '../../../src/quest/data/sentences-best.json'
import raw from '../../../src/quest/data/sentences5000.json'
import man from '../../../public/voice-clips/manifest.json'
import {levelRoom} from '../../../src/quest/lesson'
import {clash} from '../../../src/quest/clash'
const E='docs/test-evidence-1/',L='scripts/inspect/test-1/local/'
const live=new Map<string,string[]>(),all=[],bad=[],parts=[], seen=new Set()
const tok=(x:string)=>x.toLowerCase().match(/\p{L}+/gu)??[]
for(const w of W){
 const s=sentenceOf(w.id); if(!s)continue
 live.set(s.es,[...live.get(s.es)??[],w.id])
}
for(const [k,a] of Object.entries(raw))for(const [i,x] of a.entries())all.push(['pool',k,i+1,x.es,x.en])
for(const [k,x] of Object.entries(best))all.push(['best',k,1,x.es,x.en])
for(const x of PHRASES)all.push(['phrase',x.id,1,x.es,x.en])
const lines=new Map<string,Set<string>>()
for(const [src,k,n,es,en] of all){
 if(!lines.has(es))lines.set(es,new Set())
 lines.get(es)!.add(en)
}
const rows=[]
for(const [src,k,n,es,en] of all){
 const f=[],ts=tok(es)
 if(!en||!es||/\s[,?.!]|  |^\s|\s$/.test(es)||es.includes('¿')!==es.includes('?')||es.includes('¡')!==es.includes('!')||!/[.!?…]$/.test(es))f.push('format')
 if(!en||!/[.!?…”"]$/.test(en))f.push('english')
 if(lines.get(es)!.size>1)f.push('translationVariants')
 if(/(?<!\p{L})(vos|os|vosotr[oa]s|vuest[ro]+[as]*|coge|coger|ordenador|zumo|patatas?|corregid|\p{L}+[áéí]is)(?!\p{L})/iu.test(es))f.push('dialect')
 if(es.length>60||ts.length>9)f.push('length')
 const ps=pieces(es)
 if(ps.some(p=>!p.en))f.push('glossGap')
 if(ps.some(p=>/\b(swim|wine|go out|no be|itself call|the room|the bench|the flame|over|you.re welcome)\b/i.test(p.en)))f.push('sense')
 if(!seen.has(es))for(const t of ts){const bits=syllables(t);if(bits.join('')!==t||bits.some(x=>!x))f.push('syllableLoss')}
 seen.add(es)
 rows.push([src,k,n,(live.get(es)||[]).join('/'),f.join(','),es,en].join('\t'))
}
await Bun.write(E+'sentences.tsv',['source\tkey\trow\tliveIDsBySpanish\ttriage\tes\ten',...rows].join('\n')+'\n')
const hashes=new Set(Object.values(man.clips).flatMap(d=>Object.keys(d)))
for(const line of hashes){
 if(!line.includes(' '))continue
 const ps=pieces(line)
 for(const p of ps)if(/(?:^| )(sal|nada|vino|banco|sobre|llama|cuarto|sé|pueblo|paga|lanza|plancha)(?:$|[^\p{L}])/iu.test(p.es))
 parts.push([(live.get(line)??[]).join('/'),line,p.es,p.en,p.word?.id,p.pic].join('\t'))
}
await Bun.write(E+'senses.tsv',['liveID\tline\tchunk\tEnglish\tlinkedID\tart',...parts].join('\n')+'\n')
const probe=await Bun.file(L+'cases.json').json()
await Bun.write(E+'probes.json',JSON.stringify({synthetic:probe.cases.filter(a=>a[0]=='synthetic'),differentOrderIDs:probe.forms},null,1))
console.log(rows.length,seen.size,live.size,parts.length,levelRoom('frases',10),Object.keys(TWIN).length)
