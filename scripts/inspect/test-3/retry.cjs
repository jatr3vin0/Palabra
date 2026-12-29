// Standalone diagnostic for game cases where the keyboard driver missed the transition.
// Use the game's own scene solver. Separate from both user-facing play and pad evidence.
const F=require('../family-year.cjs'),fs=require('fs'),{webkit}=require('playwright')
const dir=__dirname+'/.work/'+(process.env.RESUME?'resume':'retry')+'/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await webkit.launch(),trace=[]
 try{
 for(const o of 'pl')for(const id of process.argv.slice(2).length?process.argv.slice(2):['frases','ahorcado']){
  const p=await b.newPage({viewport:o==='p'?{width:375,height:560}:{width:667,height:300},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const run=t=>p.evaluate(n=>fam.run(n),t)
  await p.addInitScript(F.hands,F.VOICES)
  await p.goto(process.env.QUEST_URL,{waitUntil:'domcontentloaded'})
  for(let i=0;i<200&&!await p.evaluate(()=>!!window.__quest);i++)await p.waitForTimeout(50)
  const r={o,id};trace.push(r)
  const shot=async k=>{await p.waitForTimeout(80);await p.screenshot({path:dir+o+'-'+id+'-'+k+'.jpg',quality:81,timeout:6000})}
  try{
    await p.evaluate(id=>{const q=__quest;q.fresh(2);q.closeAll();q.play(id,undefined,undefined,1)},id)
    for(let i=0;i<180&&!await p.evaluate(()=>__quest.ready()&&!!__quest.session());i++)await run(280)
    await run(500);await shot('1')
    await run(4800);await shot('2')
    const a=await p.evaluate(async resume=>{
      const c=__quest.session(),s=c.scene
      let wakes=0;for(let f=0;f<(resume?5500:9000)&&!c.over;f++){
        window.thin=true;fam.beat(50)
        if(resume&&s.listening?.()){s.resume();wakes++}
        if(f%5===0)s.solve?.()
        if(f%6===0)await fam.breathe()
      }
      window.thin=false
      return {wakes,ended:c.over,win:c.endWin,goal:c.goal,progress:c.progress,wrong:c.wrong,sec:c.t}
    },!!process.env.RESUME)
    Object.assign(r,a);await run(3000);await shot('3')
  }catch(e){r.error=e.message.slice(0,140);await shot('err')}
  console.log(o,id,r.ended,r.win,r.error||'')
  fs.writeFileSync(dir+'trace.json',JSON.stringify(trace))
  await p.close()
 }
 }finally{await b.close()}
})()
