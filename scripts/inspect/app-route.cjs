// Check both unfinished and ready stops. No q.learn(), which would trip the legacy save rule.
const pw=require('playwright'),assert=require('node:assert/strict')
async function run(){
 const b=await pw[process.argv[2]||'chromium'].launch()
 try{
  for(const viewport of [{width:393,height:750},{width:741,height:323}]){
   const p=await b.newPage({viewport,isMobile:true,hasTouch:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(process.env.QUEST_URL)
   await p.waitForFunction(()=>window.__quest)
   const count=await p.evaluate(async()=>{
    const q=__quest,s=q.save(),$=sel=>document.querySelector(sel)
    const paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    s.gender='boy';q.hub();await paint()
    const mounted=async visible=>{
      const until=performance.now()+4000
      while(!!$('[data-progress]')!==visible&&performance.now()<until)await paint()
      if(!!$('[data-progress]')!==visible)throw Error('Map visibility did not change')
    }
    let n=0
    for(let k=0;k<=40;k++)for(const done of [false,true]){
     if ($('[data-progress]')) $('[data-lid] [aria-label="Volver"]').click(); q.closeAll();await mounted(false)
     s.stops={[q.stations[k].id]:done?3:0}
     q.setRoute(k);q.engage('world');await mounted(true)
     const check=(ok,name)=>{if(!ok)throw Error(k+' '+done+' '+name)}
     check(document.querySelectorAll('[data-place]').length===41,'stations')
     check(document.querySelectorAll('[data-road]').length===40,'roads')
     check(document.querySelectorAll('[data-road=done]').length===k,'progress')
     check(+$('[data-progress]').dataset.progress===k,'count')
     // Three wins also gate the first road. After the final stop, play continues in games.
     const expected=k<40&&done?'road':'game'
     check($('[data-map-next]')?.dataset.mapNext===expected,'next')
     check($('[data-map-next]').innerText.includes('Jugar'),'Jugar')
     const roads=[...document.querySelectorAll('[data-road]')]
     check(roads.every((el,i)=>el.dataset.road===(i<k?'done':i===k&&expected==='road'?'next':'shut')),'order')
     $('[data-place="40"]').click();await paint()
     check(q.route()===k && !$('[data-path]'),'skip')
     check($('[data-map-next]')?.dataset.mapNext===expected,'far destination')
     check(!!$('[data-missing]')===(k!==40),'lock')
     n++
    }
    return n
   })
   assert.equal(count,82);assert.deepEqual(errors,[])
   console.log(viewport.width,count,'states OK')
   await p.close()
  }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
