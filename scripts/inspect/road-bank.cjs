// bun scripts/inspect/road-bank.cjs — real clip index, isolated mastery.
const assert=require('node:assert/strict'),fs=require('node:fs')
const manifest=require('../../public/voice-clips/manifest.json')
const sheets=[]
globalThis.Image=class{ set src(v){if(!v.startsWith("/pictos/"))return;sheets.push(v);this.complete=true;this.naturalWidth=2304;this.onload?.()} }
const {ALL_WORDS}=require('../../src/quest/words')
const {record,rec}=require('../../src/quest/store')
const {isNew}=require('../../src/quest/srs')
const {pathWords}=require('../../src/quest/paths/road.gen.mjs')
const {linkPath,lessonWords,BY_ES}=require('../../src/quest/paths/link')
const {roadWord}=require('../../src/quest/roadart')
const things=require('../../src/quest/data/road-things.json'),teach=require('../../src/quest/data/roads-teach.json')
const voice=require('../../src/lib/voice')
;(async()=>{
 globalThis.window={__clipBoot:Promise.resolve({manifest,url:file=>file})}
 voice.primeVoice()
 await Promise.resolve()
 delete globalThis.window
 assert(voice.hasClip('derecha'))
 for(const n of [0,2500,5000]){
  const seen=new Set()
  for(const w of ALL_WORDS.slice(0,n)){
   if(isNew(rec(w.id)))record(w.id,true)
  }
  let total=0,local=0,pictured=0,bank=0
  for(let k=0;k<40;k++){
   const pack=pathWords(k),context=new Set([...pack,...things[k].map(roadWord),...teach[k].orders].map(es=>BY_ES.get(es)?.id))
   const words=lessonWords(k,pack,pathWords)
   if(!n){assert.deepEqual(words,[]);continue}
   const {config,pics}=linkPath(k,words,()=>{},pathWords),h=config.host
   assert.equal(words.length,k?10:8)
   assert.equal(new Set(words.map(es=>BY_ES.get(es).id)).size,words.length)
   const near=words.filter(es=>context.has(BY_ES.get(es).id)).length
   local+=near;total+=words.length
   if(n===5000)assert(near>=Math.round(.75*words.length),k+' '+near)
   const gates=h.recall(words,false)
   assert.equal(gates.length,words.length)
   for(const es of words){
    const w=BY_ES.get(es)
    assert(!isNew(rec(w.id))&&voice.hasClip(es),es)
    assert.equal(pics[es],w.emoji)
    if(w.emoji)pictured++
    if(!context.has(w.id))bank++
    seen.add(w.id)
    const pair=h.pair(es,'',words)
    assert.equal(pair.length,2,es)
    assert.equal(pair.filter(o=>o.right).length,1,es)
    assert(pair.every(o=>!!o.label===!w.emoji))
    h.practice(w.id,true,false)
   }
   for(const es of words)if(pics[es])require("../../src/quest/pictos").picWanted(pics[es])
   const art=words.map(es=>pics[es]).filter(Boolean)
   if(art.length)assert.equal(config.art.treasure(k,1),art[0])
   assert(h.runs.flat().every(es=>words.includes(es)))
  }
  console.log({n,total,local,pictured,bank,unique:seen.size})
  if(n)assert(bank>0)
 }
 // Even a bank word never drawn by the sampler needs two valid signs.
 let checked=0
 for(let i=0;i<ALL_WORDS.length;i+=10){
  const words=ALL_WORDS.slice(i,i+10).map(w=>w.es).filter(voice.hasClip)
  const h=linkPath(0,words,()=>{},pathWords).config.host
  for(const es of words){
   const pair=h.pair(es,'',words)
   assert.equal(pair.length,2,es)
   assert.equal(pair.filter(o=>o.right).length,1,es)
   assert(pair.every(o=>o.ready?.()!==false),es)
   assert.equal(h.recall([es],false).length,1,es)
   checked++
  }
 }
 assert(checked>=4994)
 for(const url of new Set(sheets))assert(fs.existsSync('public'+url),url)
 console.log({checked,sheets:new Set(sheets).size})
})().catch(e=>{console.error(e);process.exitCode=1})
