// Run after inventory.ts. Do not interpret a flag as a confirmed defect.
import {ALL_WORDS as W,PHRASES,SPELLED, BY_ID, sentenceOf} from '../../../src/quest/words'
import {pieces,orderWord} from '../../../src/quest/gloss'
import {syllables} from '../../../src/quest/syllables'
import {lessonFor,HOW,roadPlan,orderWords,words} from '../../../src/quest/lesson'
import * as st from '../../../src/quest/store'
import exams from '../../../src/quest/data/exams.json'
import {writeFileSync as put} from 'node:fs'
const E='docs/test-evidence-1/',L='scripts/inspect/test-1/local/'
const plain=(x:string)=>x.toLowerCase().replace(/^(el|la|los|las) /,'')
const tokens=(x:string)=>x.toLowerCase().match(/\p{L}+/gu)??[]
const wordsBy=Object.groupBy(W,w=>plain(w.es))
const idBy=Object.groupBy(W,w=>w.id)
const ref=Object.groupBy(W,w=>sentenceOf(w.id)?.es??'')
const en=Object.groupBy(W,w=>w.en.toLowerCase())
const bank=await Bun.file(L+'words.json').json()
const screen=[],detail=[],cases=[]
const risky=/^(sal|nada|llama|vino|banco|sobre|bajo|plancha|como|para|cura|lanza|deber|pueblo|perdón|fuente|traje|canto|copa|vela|llave|capital|río|cerca|paso|vino|piso|casa|papa|orden|cura|cola|gato|sierra|planta|sueño|lima|saco|cara|solo|cabo|carta|media|naranja|mañana|corte|muñeca|frente|vaso|segundo|tiempo|derecho|derecha|izquierda|verano|barco|vivo|viejo|cuenta|madre|cielo|camino|comida|ropa|bien|trabajo|marca|bota|mejor|llamo|cena|canto|poder|fuego|falta|ojo|noche|rosa|luz)$/
function check(loc:string,x:string){
 const ps=pieces(x)
 if(tokens(x).some(k=>risky.test(k))) cases.push([loc,x,...ps.map(p=>[p.es,p.en,p.word?.id,p.pic].join('|'))])
 return ps
}
for(const w of bank){
 const f=[],k=plain(w.es),s=w.s,other=orderWord(k)
 if(w.byId!==w.es||w.byText!==w.id||idBy[w.id].length>1)f.push("identity")
 if(wordsBy[k]?.length>1||other&&other.id!==w.id)f.push("homograph")
 if(en[w.en.toLowerCase()].length>1)f.push("sameEN")
 if(!w.clip||!w.en.trim()||s&&!w.exampleClip)f.push('link')
 if(w.emoji&&w.byPic!==w.emoji)f.push("lookup")
 if(!w.stops||w.stops.length!==1||w.stops[0]!==w.st||w.es.length>22)f.push("access")
 if(w.es.normalize()!==w.es||/  |^ | $|[^\p{L} ¡!¿?,.0-9-]/u.test(w.es)||/[?]/.test(w.es)!==/¿/.test(w.es))f.push("writing")
 if(/^(la|las) \w+os?$|^(el|los) \w+as?$|^las? [a-z]+s$/.test(w.es))f.push("article")
 if(/^(el|la|los|las) /.test(w.es)&&/^to /.test(w.en))f.push("class")
 if(!s)f.push('noExample')
 const syl=tokens(w.es).map(t=>syllables(t).join('-')).join(' ')
 let later=[],unmapped=[]
 if(s){
 const t=tokens(s.es),ps=check(w.id,s.es)
 if(!(' '+t.join(' ')+' ').includes(' '+tokens(k).join(' ')+' '))f.push("surface")
 if(ref[s.es]?.length>1)f.push("reuse")
 if(!s.en||s.es.normalize()!==s.es||/  |^ | $|\s[,.!?]/.test(s.es)||/\?/.test(s.es)!==/¿/.test(s.es)||/!/.test(s.es)!==/¡/.test(s.es))f.push("punct")
 if(/(?<!\p{L})(vosotros|vosotras|vuestro|vuestra|sois|habéis|tenéis|os|coger|cogió|coge|vos|ordenador|zumo|chaqueta|bañera|vale|coche|patatas?|móvil|calcetines|ducha|autobús|setas?|conducir|platicar|corregid)(?!\p{L})|[áéí]is(?!\p{L})/iu.test(s.es))f.push("MX")
 if(t.length>9||s.es.length>60)f.push("long")
 later=t.filter(x=>wordsBy[x]?.every(y=>y.st>w.st))
 unmapped=t.filter(x=>!wordsBy[x])
 if(later.length>2)f.push("later")
 detail.push([w.id,s.es,s.en,ps.map(p=>[p.es,p.en,p.word?.id].join('|')).join(' / ')].join('\t'))
 }
 screen.push([w.id,w.st,w.band,w.es,w.en,syl,s?.es||'',f.join(','),later.join(' '),unmapped.join(' ')].join('\t'))
}
put(E+'bank.tsv',['id\tstation\tunitBand\tes\ten\tparts\texample\ttriage\tlaterSurface\tunknownSurface',...screen].join('\n')+'\n')
put(L+'detail.tsv',detail.join('\n'))
const scores=[]
for(const [b,e] of Object.entries(exams)){
 const pool=e.items
 for(const [i,it] of pool.entries()){
 const o=it.choices||it.options,a=it.es||it.answer,spoken=it.say||[it.passage,it.question].filter(Boolean).join(' ')||it.sentence
 const t=' '+tokens(spoken).join(' ')+' ',matches=o.filter(x=>t.includes(' '+tokens(x).join(' ')+' '))
 const possible=o.map(x=>SPELLED.get(x)?.id||'?')
 const id=b+'-'+(i+1)
 check(id,spoken)
 scores.push([id,it.type,a,o.join(' / '),spoken,matches.join(' / '),possible.join(' / '),o.filter(v=>v===a).length, o.indexOf(a)+1].join('\t'))
 }
}
put(E+'questions.tsv',['id\ttype\tkey\toptions\tprompt\tliteralMatches\tids\tkeys\tfilePosition',...scores].join('\n')+'\n')
const forms=[]
for(const [name,list] of [...Object.entries(HOW),...Array.from({length:40},(_,i)=>['road'+(i+1),roadPlan(i+1).orders.join(', ')])]){
 for(const w of orderWords(list))if(SPELLED.get(w.es)?.id!==w.id)forms.push([name,w.es,w.id,w.en,SPELLED.get(w.es)?.id])
}
for(const line of new Set(Object.values((await Bun.file('public/voice-clips/manifest.json').json()).clips).flatMap(d=>Object.keys(d))))if(line.includes(' '))check("manifest",line)
for(const x of ["Sal de la casa.","Añade sal.","No hay nada.","Nada en el río.","La llama arde.","Llama a tu madre.","La llama come.","Vino ayer.","Bebe vino.","El banco presta dinero.","Me siento en el banco.","Sobre la mesa.","Abre el sobre.","Mi hermana me plancha los pantalones."])check("synthetic",x)
put(L+'cases.json',JSON.stringify({cases,forms},null,1))
console.log({cases:cases.length,forms:forms.length,words:screen.length,lines:detail.length,exam:scores.length})
