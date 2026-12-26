// Reads app-film.cjs SKIP=1 logs. A voice or an answer by itself is not evidence of an introduction.
const fs=require('node:fs'),assert=require('node:assert/strict')
for(const dir of process.argv.slice(2)){
 const {t0,prompts,frames,errs,route,voices}=JSON.parse(fs.readFileSync(dir+'/film.json','utf8'))
 const seen=new Set(),missing=[],questions={},skips=frames.filter(f=>f.tap==='Saltar la lección')
 const literal=new Set(),unseenTokens=new Set(), noAudio=new Set(),unseenTasks=[]
 const clean=w=>w.toLocaleLowerCase('es').normalize('NFC').trim().replace(/^[¡¿]|[?!.]$/g,'')
 const words=w=>clean(w).match(/[\p{L}\p{N}]+/gu)||[]
 // The path API publishes the upcoming task while a gate is still closing.
 // Check its final playable state before the next task, including repeated trips.
 let task
 function finishTask(){
   if(task&&!task.shown)unseenTasks.push(task)
   task=null
 }
 for(const p of prompts){
  const w=clean(p.word)
  if(task&&p.source!=='gate'&&(task.source!==p.source||task.word!==w))finishTask()
  if(p.type==='show'){
   seen.add(w)
   for(const token of words(w))literal.add(token)
  }
  if(p.type==='task')task={word:w,source:p.source,shown:seen.has(w)}

  if(p.type==='ask'){
   const k=p.source.split(' ')[0]
   questions[k]=(questions[k]||0)+1
   for(const token of words(w))if(!literal.has(token))unseenTokens.add(token)
   if(!voices.some(v=>v.at<p.at&&v.end<=p.at&&v.end-v.at+120>=1000*v.duration&&clean(v.text)===w))noAudio.add(w)
   if(!seen.has(w))missing.push([((p.at-t0)/1000).toFixed(1),p.source,w])
  }
 }
 finishTask()
 const time=(frames.at(-1).at-t0)/1000
 console.log(dir,Math.round(time)+'s',route+' roads',seen.size+' shown',skips.length+' skips',questions,missing.length+' unmatched')
 if(missing.length){
  console.error('unmatched by game',missing.reduce((r,[,src])=>{r[src]=(r[src]||0)+1;return r},{}),missing.slice(0,3))
  process.exitCode=1
 }
 console.log('tokens without a prior presentation', [...unseenTokens], 'road tasks without a prior preview',unseenTasks)
 console.log('no earlier complete recording',noAudio.size,[...noAudio].slice(0,8))
 if(unseenTokens.size||unseenTasks.length||noAudio.size)process.exitCode=1
 if(errs.length){console.error(errs.slice(0,3));process.exitCode=1}
 if(process.env.COMPLETE){
  assert.ok(time>=3590,'finish the hour')
  assert.ok(skips.length,'reach a skippable lesson')
  assert.ok(questions.find&&questions.gate,'observe quizzes and gates')
  assert.ok(questions.frases&&route>=2,'reach the train and complete both roads')
 }
}
