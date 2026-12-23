const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const root='/workspace/road-game/camino/'
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-speech-dispatcher','--disable-webgl'],ignoreDefaultArgs:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:390,height:744},hasTouch:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 // Observe speech event completion without replacing synth or modifying game text.
 const source=fs.readFileSync(root+'Camino.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0').replace('speechSynthesis.speak(v)',`
  window.logs??=[]
  const log={text:v.text,lang:v.lang,request:Date.now()}
  window.logs.push(log)
  v.addEventListener("start",()=>log.start=Date.now())
  v.addEventListener("end",()=>log.end=Date.now())
  v.addEventListener("error",e=>log.error=e.error)
  speechSynthesis.speak(v)`).replace(/function frame\(ms *\)/,`
 selected.set('reto','1');window.checkWarning=async()=>{
  selected.set('reto','1');enterRoad();const stage=bonus
  stage.s.z=39
  const before=performance.now()
  let n=0,deadline=0
  while(performance.now()-before<9000){
    const next=Math.floor((performance.now()-before)*.12)
    while(n<next){stage.step(1/120,0,false);n++}
    if(stage.s.fuse>0&&!deadline)deadline=Date.now()+stage.s.fuse*1000
    if(stage.s.deaths)break
    await new Promise(r=>setTimeout(r,16))
  }
  return {deadline,logs:window.logs,deaths:stage.s.deaths}
 }
 function frame(ms)`)
 await p.setContent(source)
 await p.waitForFunction(()=>speechSynthesis.getVoices().some(x=>x.lang.startsWith('es')),null,{timeout:8000})

 await p.tap('#start');await p.tap('#skipHelp')
 const res=await p.evaluate(()=>window.checkWarning())
 console.log(JSON.stringify(res))
 const cue=res.logs.find(e=>e.text.includes('Explota'))
 assert(cue?.end&&cue.end<res.deadline)
 assert(res.deaths===1)
 assert.deepEqual(errors,[])
 }finally{await b.close()}})()
