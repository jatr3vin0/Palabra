// No seeded save. The app must introduce road directions with the engine's cards.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
async function test(engine){
 const b=await engine.launch(),errors=[]
 try{
 for(const viewport of [{width:393,height:750},{width:741,height:323}]){
  const p=await b.newPage({viewport,isMobile:true,hasTouch:true})
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.env.QUEST_URL)
  await p.locator('.pal-title button:has-text("Soy un niño")').tap()
  await p.locator('.pal-title button:has-text("Empezar")').tap()
  const first=[]
  for(let i=0;i<25;i++){
   await p.waitForFunction(()=>document.querySelector('[data-path],[data-meet]'))
   const step=await p.evaluate(()=>{
    const el=[...document.querySelectorAll('[data-meet]')].at(-1)
    return el&&[el.dataset.meet,el.dataset.now]
   })
   if(!step) break
   const [phase,w]=step
   if(phase!=='find')first.push(w)
   const key=phase==='basics'?'aria-label':phase==='see'?'data-word':'data-find'
   await p.locator('[data-meet='+phase+'] ['+key+'="'+w+'"]').last().tap()
   await p.waitForFunction(([phase,w])=>![...document.querySelectorAll('[data-meet]')].some(e=>e.dataset.meet===phase&&e.dataset.now===w),step)
  }
  await p.locator('[data-path]').waitFor()
  assert.equal(await p.evaluate(()=>__quest.route()),0)
  for(const w of ['derecha','izquierda','salta','abre','casa','rojo','hola','gira','corre'])assert.ok(first.includes(w),w+' missing from '+first.join(', '))
  assert.equal(first.length,new Set(first).size)
  console.log(engine.name(),viewport.width,first.join(' '))
  await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
;(async()=>{await test(chromium);await test(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
