const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const num=+process.argv[2],count=+process.argv[3]
const root='/workspace/road-game/camino/'
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-speech-dispatcher','--disable-webgl'],ignoreDefaultArgs:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:390,height:744},hasTouch:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 // Observe speech event completion without replacing synth or modifying game text.
 const source=fs.readFileSync(root+'Camino.html','utf8').replace("new URLSearchParams(location.search)","new URLSearchParams('nivel="+(num-1)+"')").replaceAll('requestAnimationFrame(frame)','void 0').replace('speechSynthesis.speak(v)',`
  window.logs??=[]
  const log={text:v.text,lang:v.lang,request:Date.now()}
  window.logs.push(log)
  v.addEventListener("start",()=>log.start=Date.now())
  v.addEventListener("end",()=>log.end=Date.now())
  v.addEventListener("error",e=>log.error=e.error)
  speechSynthesis.speak(v)`).replace(/function frame\(ms *\)/,`
 window.stepWord=i=>{
   const s=game.s
   let room=0,index=i
   while(sideMode&&index>=course.sections[room].words.length)index-=course.sections[room++].words.length
   Object.assign(s,{room,index,carry:course.id===2&&i===1?'water':''})
   Object.assign(s,{n:i,z:i*28,phase:0,x:0})
   travelled.add(s);bonus=null;if(i||game.task()[0]===journeyGuide[course.id][0])game.reveal()
   return game.task()[0]
 }
 function frame(ms)`)
 await p.setContent(source)
 await p.waitForFunction(()=>speechSynthesis.getVoices().some(x=>x.lang.startsWith('es')),null,{timeout:8000})
 await p.tap('#start');await p.tap('#skipHelp')
 const out=[]
 for(let i=0;i<count;i++){
  const target=await p.evaluate(i=>stepWord(i),i)
  await p.waitForFunction(i=>window.logs?.[i]?.end||window.logs?.[i]?.error,i,{timeout:12000})
  const log=await p.evaluate(i=>logs[i],i)
  console.log(i,target,log.text,log.end-log.start,log.error||'')
  out.push({target,...log});fs.writeFileSync('g'+num+'-events.json',JSON.stringify(out,null,2))
  assert.equal(log.lang,'es-ES');assert(log.text.toLowerCase().includes(target.toLowerCase()))
  assert(log.start&&log.end>log.start&&!log.error)
  await p.waitForTimeout(380)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
