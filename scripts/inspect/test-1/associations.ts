import { contextualForm } from "../../../src/quest/context"
import { ALL_WORDS as W, SPELLED, pictureOf } from "../../../src/quest/words"
import { pieces } from "../../../src/quest/gloss"
import { lessonFor } from "../../../src/quest/lesson"
import * as st from "../../../src/quest/store"
import { readFileSync } from "node:fs"
import assert from "node:assert/strict"
const rows=(n:string)=>readFileSync("docs/test-evidence-1/"+n+".tsv","utf8").trimEnd().split("\n").slice(1).map(r=>r.split("\t"))
const lines=rows("train").map(r=>r[0])
const fail:string[]=[]
for(const level of [1,5,10]){
 st.resetAll()
 for(const w of W)st.introduceForm(w)
 // a player who has met every word, in every sense a sentence uses it (a sense nobody met is a new word and waits for its day)
 for(const es of lines)for(const k of es.toLowerCase().replace(/[^\p{L}\s]/gu,"").trim().split(/\s+/)){const w=contextualForm(es,k); if(w)st.introduceForm(w)}
 for(const [,es,k] of rows("train-conflicts")){
  st.S().lines=lines.filter(x=>x!==es)
  const p=lessonFor("frases",{level})!.pack!
  const found=p.sentences.find(x=>x.line.es===es)?.parts.find(w=>w.es===k)
  const original=SPELLED.get(k)!
  if(!found||found.id===original.id||found.en===original.en){fail.push(es+" "+k);continue}
  const before=st.rec(original.id).right
  p.sentence(es,true,false,4)
  assert.equal(st.rec(original.id).right,before)
 }
}
console.log("bad links",fail.length,fail.slice(0,3))
const broken=rows("gloss-conflicts").filter(([,es,part,en])=>pieces(es).some(p=>p.es===part&&p.en===en))
console.log("bad glosses",broken.length)
const aliases=W.filter(w=>w.emoji&&pictureOf(w.es)!==w.emoji)
console.log("bad aliases",aliases.length)
assert.equal(fail.length+broken.length+aliases.length,0)
for(const [line,gloss] of [["Sal de la casa.","go out"],["Añade más sal a la sopa.","salt"],["No hay nada.","nothing"],["Nada en el río.","swim"],["La llama arde.","flame"],["Llama a tu madre.","call"],["La llama come.","llama"],["Vino ayer.","came"],["Bebe vino.","wine"],["El banco presta dinero.","bank"],["Me siento en el banco.","bench"],["Abre el sobre.","envelope"],["Sobre la mesa.","on"],["Sé amable con tus vecinos.","be"],["El sol sale por el este.","east"]]){
 assert.ok(pieces(line).some(p=>p.en.includes(gloss)),line+JSON.stringify(pieces(line)))
}
for(const level of [1,5,10]){
 st.S().lines=[]
 const first=lessonFor("frases",{level})!.pack!
 const es=first.sentences[0].line.es
 const before=first.words.map(w=>st.rec(w.id).right)
 first.sentence(es,true,true,4)
 first.sentence(es,false,false,4)
 assert.deepEqual(st.S().lines,[es])
 assert.deepEqual(first.words.map(w=>st.rec(w.id).right),before)
 for(const outcome of ["miss","hint","forced"]) {
  st.S().lines=[]
  const starts=new Set<string>()
  for(let n=0;n<8;n++){
   const pack=lessonFor("frases",{level})!.pack!
   starts.add(pack.sentences[0].line.es)
   for(const {line} of pack.sentences)pack.sentence(line.es,outcome!=="miss",outcome==="hint",outcome==="forced"?1:4)
  }
  assert.equal(starts.size,8)
 }
 assert.deepEqual(first.words.map(w=>st.rec(w.id).right),before)
 st.S().lines=[]
 for(let i=0;i<240;i++){
  for(const {line} of lessonFor("frases",{level})!.pack!.sentences)st.builtLine(line.es)
 }
 const missed=lines.filter(x=>!st.S().lines!.includes(x))
 console.log(level,st.S().lines!.length,missed.length,missed.slice(0,4))
 assert.equal(missed.length,0)
}
