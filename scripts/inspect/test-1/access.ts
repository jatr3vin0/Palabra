import { ALL_WORDS as W } from "../../../src/quest/words"
import { howWords,lessonFor } from "../../../src/quest/lesson"
import * as st from "../../../src/quest/store"
import {readFileSync} from "node:fs"
import assert from "node:assert/strict"
const ids=new Set(readFileSync("docs/test-evidence-1/routes.tsv","utf8").trim().split("\n").filter(r=>r.endsWith("\t0\t0\t0")).map(r=>r.split("\t")[0]))
assert.equal(ids.size,941)
for(const game of ["simon","parejas","deletrea"]){
 st.resetAll()
 st.S().route=40
 for(const w of howWords(game)) st.introduceForm(w)
 let missed=[]
 for(const w of W.filter(w=>ids.has(w.id))){
  const pack=lessonFor(game,{focus:[w]})!.pack!
  if(!pack.fresh.includes(w))missed.push(w.id)
 }
 console.log(game,missed.length,missed.slice(0,5))
 assert.equal(missed.length,0)
}
for(const route of [0,1,2]){
 st.resetAll();st.S().route=route
 assert(!lessonFor("deletrea")!.pack!.fresh.some(w=>!w.emoji))
}
