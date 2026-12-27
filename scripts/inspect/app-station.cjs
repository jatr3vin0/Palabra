const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
async function test(engine){
 const b=await engine.launch(),errors=[]
 try{
 const p=await b.newPage({isMobile:true,hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.env.QUEST_URL)
 await p.waitForFunction(()=>window.__quest)
 await p.evaluate(()=>{__quest.fresh(0);__quest.hub();__quest.closeAll()})
 for(const viewport of [{width:393,height:750},{width:741,height:323}]){
  await p.setViewportSize(viewport);await p.waitForTimeout(400)
  const count=await p.evaluate(async()=>{
   const q=__quest,s=q.save(),paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   let tests=0
   const games=()=>[...document.querySelectorAll('[data-game][data-level]')]
   const ids=[]
   for(const mode of [0,1,2,3])for(let i=0;i<q.stations.length;i++){
    const id=q.stations[i].id
    s.stops={[id]:mode};s.cleared={}
    if(mode)for(const game of ids[i])for(let n=1;n<=mode*3;n++)s.cleared[id+'|'+game+'|'+n]=2
    q.setRoute(i);q.openStation(i)
    // A busy renderer can still be showing the previous station after two frames.
    const until=performance.now()+2000
    do {
     await paint()
     if(performance.now()>until)throw Error([mode,i,'station render timeout'].join('/'))
    } while(document.querySelector('[data-station-id]')?.dataset.stationId!==String(id))
    const g=games(),check=(ok,k)=>{if(!ok)throw Error([mode,i,k].join('/'))}
    if(!mode)ids[i]=g.map(el=>el.dataset.game)
    check(g.length===3,'game count '+g.length)
    check(g.every(el=>+el.dataset.level===mode*3+1),'level')
    const current=g.filter(el=>el.classList.contains('pal-next'))
    if(i>0&&i<40&&mode<3)check(current.length===1&&current[0]===g[mode],'next')
    else check(!current.length,'road')
    check(g.every(el=>el.scrollWidth<=el.clientWidth+2),'overflow')
    if(mode){
     const d=g[0].nextElementSibling
     d.open=true
     check(d.querySelectorAll('button').length===mode*3,'replays')
     d.open=false
    }
    tests++
   }
   return tests
  })
  assert.equal(count,164)
  console.log(engine.name(),viewport.width,count)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
;(async()=>{await test(chromium);await test(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
