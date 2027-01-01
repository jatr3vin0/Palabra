const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {narrator}=require('../../../public/voice-clips/manifest.json').clips
const questions=require('../../../src/quest/data/exams.json')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME || undefined,args:['--no-sandbox']})
 try{for (const [width,height] of [[393,750],[741,323],[360,640]]){
   const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
   await p.addInitScript(()=>{window.__palabraQA=true;Math.random=()=>.999999})
   await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8211/')
   await p.waitForFunction(()=>window.__quest); await p.waitForTimeout(650)
   await p.touchscreen.tap(9,9)
   const waitClip=async file=>{
     await p.waitForFunction(file=>window.__palabraAudio?.some(e=>e.ev==="start"&&e.file?.endsWith(file)),file,{timeout:30000})
     const events=await p.evaluate(()=>window.__palabraAudio)
     const n=events.findLast(e=>e.ev==="start"&&e.file.endsWith(file)).n
     await p.waitForFunction(n=>window.__palabraAudio.some(e=>e.n===n&&e.ev==="end"),n,{timeout:20000})
   }
   await p.evaluate(()=>{__quest.closeAll();__quest.tell("derecha")})
   await waitClip(narrator.derecha) // its own recording is whole again (29 Dec 2026); before, the shout stood in for it
   await p.evaluate(()=>__quest.play('examen_a0',__quest.words.slice(0,40)))
   await p.waitForFunction(()=>__quest.scene()?.dbg&&document.body.dataset.screen==="play")
   await p.waitForTimeout(400)
   await p.evaluate(items=>{
     const s=__quest.scene()
     for(let i=0;i<26;i++){
       const it=items[i],k=it.options.indexOf(it.es),wide=innerWidth>innerHeight,n=it.options.length
       const h=wide?(424-(n-1)*12)/n:n===4?88:104
       s.down({x:wide?540:360,y:(wide?210:575)+k*(h+(wide?12:11))+h/2})
       for(let j=0;j<150&&s.dbg().i===i;j++)s.update(.05)
     }
   },questions.A0.items)
   assert.equal(await p.evaluate(()=>__quest.scene().dbg().i),26)
   await waitClip(narrator["Recoge el plato."])
   assert(!await p.evaluate(files=>window.__palabraAudio.some(e=>files.some(f=>e.file?.endsWith(f))),[narrator["Toca el plato."]]))
   console.log(width,"two replacement recordings completed")
   await p.close()
 }}finally{await b.close()}
})()
