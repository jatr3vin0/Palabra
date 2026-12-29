// Direct WebKit exam views. Keep the full report on screen, then observe the real transition.
const fs=require('fs'),{webkit}=require('playwright')
const parts=!!process.env.PARTIAL
const dir=__dirname+'/.work/'+(parts?'partial':'papers')+'/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await webkit.launch(),rows=[]
 try{
 const p=await b.newPage({viewport:{width:393,height:750},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 p.setDefaultTimeout(7000)
 await p.goto(process.env.QUEST_URL,{timeout:24000})
 await p.waitForFunction(()=>!!window.__quest,null,{timeout:20000})
 const wait=n=>p.waitForTimeout(n)
 for(const o of 'pl'){
  await p.setViewportSize(o==='p'?{width:393,height:750}:{width:741,height:323})
  for(const level of (parts?['a0','a2','b1','b2']:['a1','a0','a2','b1','b2'])){
   const row={o,level};rows.push(row)
   const shot=name=>p.screenshot({path:dir+o+'-'+level+'-'+name+'.jpg',quality:82,timeout:9700})
   try{
    await p.evaluate(o=>{const q=__quest;q.fresh(2);q.save().gender=o==='p'?'girl':'boy';q.closeAll();q.hub()},o)
    await wait(420)
    await p.evaluate(level=>{const q=__quest;q.closeAll();q.play('examen_'+level,q.words.slice(0,40))},level)
    await p.waitForFunction(()=>!!__quest.scene()?.solve?.()&&document.body.dataset.screen==='play')
    await wait(600);await shot('1')
    {
     const r=await p.evaluate(kind=>{
      const s=__quest.scene()
      let misses=0
      const types=new Set()
      for(let j=0;j<18000&&!s.dbg().report&&!__quest.session().over;j++){
       const pt=s.solve(),d=s.dbg()
       if(pt){
        types.add(d.type)
        if(d.type===kind&&misses<4){
         for(let y=90;y<1050&&s.solve();y+=23){
          if(Math.abs(y-pt.y)>92)s.down({x:pt.x,y})
         }
         if(!s.solve())misses++
        }
        if(s.solve())s.down(pt)
       }
       s.update(.05)
      }
      return {n:s.dbg().i+1,score:s.dbg().total,report:s.dbg().report,misses,types:[...types]}
     },parts?'hear-choose':'gap-fill')
     Object.assign(row,r)
    }
    await wait(1580);await shot('2')
    if(parts&&row.report)await p.evaluate(()=>{const s=__quest.scene();for(let n=0;n<120&&s.dbg().report&&!__quest.session().over;n++)s.update(.05)})
    const start=Date.now()
    await p.waitForFunction(()=>document.body.dataset.screen==='result',null,{timeout:18000})
    row.ms=Date.now()-start;await wait(590);await shot('3')
   }catch(e){row.error=e.message.split('\n')[0];await shot('err')}
   fs.writeFileSync(dir+'trace.json',JSON.stringify(rows))
   console.log(o,level,row.report,row.score,row.ms,row.error||'')
  }
 }
 }finally{await b.close()}
})()
