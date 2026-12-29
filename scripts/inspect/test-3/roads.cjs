// Diagnostic only. Reuse the project's pad player, clock and campfire picture fixture.
// Room markers are for observation only. Position and goals never drive the thumb.
const {webkit}=require('playwright'),fs=require('fs'),F=require('../family-year.cjs')
const dir=__dirname+'/.work/roads'
fs.mkdirSync(dir,{recursive:true})
const camp=fs.readFileSync(require.resolve('../campfire.cjs'),'utf8')
const lesson=Function('p',camp.slice(camp.indexOf('const lesson ='),camp.indexOf('await p.evaluate(() => { window.immortal'))+'return lesson()')
async function walk(b,n,o){
 const wide=o==='l', width=wide?741:393,height=wide?323:750,seed=5
 const p=await b.newPage({serviceWorkers:"block",viewport:{width,height},hasTouch:true,isMobile:true})
 const id=String(n).padStart(2,'0')+o
 const log={id,width,height,frames:[],errors:[]}
 p.on('pageerror',e=>log.errors.push(e.message.slice(0,120)))
 try{
 await p.addInitScript(F.hands,F.VOICES)
 await p.goto(process.env.QUEST_URL,{waitUntil:'domcontentloaded'})
 for(let j=0;j<200&&!await p.evaluate(()=>!!window.__quest);j++)await p.waitForTimeout(50)
 await p.evaluate(([k,w])=>{
   const q=__quest,s=q.save()
   s.gender=w?'girl':'boy';s.route=k;q.closeAll();q.path(k)
 },[n-1,wide])
 for(let i=0;i<200&&!await p.evaluate(()=>!!window.__path?.run);i++)await p.evaluate(()=>fam.run(300))
 log.taught=await lesson(p)
 await p.evaluate(F.fair,{policy:'walk',seed})
 await p.evaluate(F.thumb,{offset:1,skip:n%10,slips:seed})
 await p.evaluate(w=>{
   window.slipRate=w?.025:0
   window.past={};window.moves=[];window.markers=[];window.camps=[]
   window.advance=async()=>{
    const {run}=__path,d=run.debug(),s=d.s
    for(let j=0;j<400;j++){
     const r=run.state(),a=d.stage()?.s||s
     const room=(r.scene||'road')+'-'+(d.game.footing?a.room:Math.floor(s.n/5))+(a.cellar?'C':'')+(a.tunnel?'T':'')+(a.mirror?'M':'')
     const key=r.picking?'choice':r.portal?'gate':room
     if(!markers.length||markers.at(-1)[1]!==room)markers.push([F,room,s.n])
     const active=!r.busy&&!r.cards
     const age=active?(past[key]=(past[key]||0)+1):0
     const snap=active&&age===(key==='choice'||key==='gate'?7:23)
     if(window.__quest.save().camp?.n&&camps.at(-1)?.n!==__quest.save().camp.n)camps.push({...__quest.save().camp})
     window.F++
     beforeGlass()
     // Let the 550ms scene blend settle. A single painted frame can still be the last room.
     const draw=snap||age===5||age===17||age===22
     d.blind(!draw&&!r.picking&&!r.portal); window.thin=!draw
     fam.beat(50)
     await Promise.resolve()
     if(F%10===1||snap)await fam.breathe()
     if(!document.querySelector('[data-path]')||s.done||!s.lives||F>15500||F-progressAt>1550){
       const w=stopWalk()
       return {end:s.done&&s.lives?'win':s.lives?'check':'loss',F,task:s.n,markers,camps,attempts:w.attempts,stalls:w.stalls,miss:w.miss,jumps:w.jumps,events:w.events.slice(-10),doves:s.doves,errors:errs_.slice(-3)}
     }
     walk()
     if(snap)return {key,F,room:a.room,task:s.n,press:r.press,word:r.word,hero:Math.round(r.heroH),fires:r.fires}
    }
    return {}
   }
 },wide)
 while(true){
  const v=await p.evaluate(()=>advance())
  if(v.end){log.result=v;break}
  if(v.key){
    const file=id+'-'+v.key+'.jpg'
    await p.waitForTimeout(40);await p.screenshot({path:dir+'/'+file,quality:80,timeout:5000})
    log.frames.push({file,...v})
  }
 }
 if(log.result.end!=='win')await p.screenshot({path:dir+'/'+id+'-end.jpg',quality:80})
 }catch(e){log.error=e.message.slice(0,500)}
 finally{
 fs.writeFileSync(dir+'/'+id+'.json',JSON.stringify(log))
 console.log(id,log.result?.end,log.result?.F,log.frames.map(x=>x.key).join(','),log.errors.slice(0,1),log.error||'')
 await p.close()
 }
}
;(async()=>{const b=await webkit.launch()
try{for(let i=+process.argv[2];i<=+process.argv[3];i++)for(const o of process.argv[4]||'pl')await walk(b,i,o)}
finally{await b.close()}})()
