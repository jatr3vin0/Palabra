// Isolated saves and game finishes. app-film.cjs TRIP=1 covers the real three roads and six games.
const assert=require('node:assert/strict'),pw=require('playwright')
const sizes=[{width:393,height:750},{width:741,height:323}]
async function check(browser,o){
 const p=await browser.newPage({viewport:sizes[o],hasTouch:true,isMobile:true}), errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(15000)
 const next=p.locator('.pal-next'), screen=p.locator('[data-stage=result]')
 const wins=()=>p.evaluate(()=>__quest.save().stops?.[__quest.stations[1].id]??0)
 async function action(kind,n){
   await p.locator('.pal-next[data-next='+kind+']').waitFor()
   assert.equal(await next.count(),1)
   assert.equal(await wins(),n)
   if(kind==='game')assert.ok((await next.getAttribute('aria-label')).includes('Jugar · ') && (await next.getAttribute('aria-label')).endsWith(n+' de 3 lámparas'))
   if(kind==='light'||kind==='retry')assert.equal(await next.locator('[data-wins]').getAttribute('data-wins'),String(n))
   assert.ok(await next.evaluate(e=>{
     const r=e.getBoundingClientRect()
     return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }),kind+' visible')
 }
 async function map(n){
   await action(n===3?'road':'game',n)
   const state=await p.evaluate(()=>__quest.scene().dbg())
   assert.equal(state.at,1)
   assert.equal(state.route,1)
   assert.ok(!state.travelling&&!state.beat)
 }
 async function game(){
   await p.evaluate(()=>__quest.play('parejas',undefined,undefined,2))
   await p.waitForFunction(()=>__quest.ready()&&__quest.session()&&!__quest.session().over)
 }
 async function finish(win){
   await p.evaluate(w=>{const c=__quest.session();if(w)c.progress=c.goal;c.finish(w)},win)
   for(;;){
     await p.locator('[data-stage=chest],[data-stage=result]').first().waitFor()
     if(await screen.count())break
     await p.locator('[aria-label=Abrir]').tap()
     await p.locator('[data-stage=chest] button:has-text("Genial")').tap()
   }
 }
 try{
   await p.goto(process.env.QUEST_URL)
   await p.waitForFunction(()=>window.__quest)
   await p.evaluate(()=>{__quest.fresh(0);__quest.setRoute(1);__quest.hub()})
   await map(0)
   const label=await next.getAttribute('aria-label')
   await next.tap()
   await p.locator('[data-meet] [aria-label=Salir]').first().tap()
   await map(0)
   assert.equal(await next.getAttribute('aria-label'),label)
   await game()
   await finish(false)
   await action('retry',0)
   await next.tap()
   await p.locator('[aria-label=Salir]').first().tap()
   await map(0)
   for(const n of [1,2,3]){
     await game()
     await finish(true)
     await action('light',n)
     await next.tap()
     await p.waitForFunction(beat=>__quest.scene().dbg().beat===beat,n===3?'unlock':'light')
     assert.equal(await next.count(),0)
     await p.setViewportSize(sizes[(n+o)%2])
     await map(n)
     if(n===1){
       await game()
       await p.locator('[aria-label=Salir]').tap()
       await map(1)
       const resume=await next.getAttribute('aria-label')
       await game()
       await p.clock.setFixedTime(new Date(Date.now()+86400000))
       await p.reload()
       await p.locator('[data-stage=daily] .pal-next').tap()
       await map(1)
       assert.equal(await next.getAttribute('aria-label'),resume)
     }
   }
   await next.tap()
   await p.waitForFunction(()=>__quest.scene().dbg().beat==='launch')
   await p.reload()
   await map(3)
   assert.deepEqual(errors,[])
   console.log(browser.browserType().name(),sizes[o].width,'pass')
 }catch(e){
   console.error(await p.evaluate(()=>[document.body.dataset.screen,document.querySelector('[data-stage]')?.dataset.stage,document.querySelector('[data-next]')?.dataset.next,document.querySelector('[data-meet]')?.dataset.meet]),errors)
   throw e
 }finally{await p.close()}
}
;(async()=>{for(const engine of process.argv.length>2?process.argv.slice(2):['chromium','webkit']){
 const b=await pw[engine].launch()
 try{for(const o of [0,1])await check(b,o)}finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1})
