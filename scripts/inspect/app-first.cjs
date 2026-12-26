// A quick tap must be enough. Closing or skipping must never credit unheard words.
const pw=require('playwright'),assert=require('node:assert/strict')
const pSize={width:393,height:750},lSize={width:741,height:323}
async function test(engine,o){
 const b=await pw[engine].launch(),errors=[]
 try{
  const p=await b.newPage({viewport:o==='p'?pSize:lSize,isMobile:true,hasTouch:true})
  p.setDefaultTimeout(6500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{window.__palabraQA=true})
  await p.goto(process.env.QUEST_URL)
  const pick=p.locator('.pal-title button:has-text("Soy una niña")')
  await pick.tap()
  await p.reload()
  await pick.tap()
  await p.locator('.pal-title button:has-text("Empezar")').tap()
  for(const [i,w] of ['derecha','izquierda','salta','abre'].entries()){
   const m=p.locator('[data-meet=basics][data-now="'+w+'"]').last()
   await m.waitFor()
   if(i===1)await p.setViewportSize(o==='p'?lSize:pSize)
   await m.locator('[aria-label="'+w+'"]').tap()
   await p.waitForFunction(w=>!document.querySelector('[data-meet=basics][data-now="'+w+'"]'),w)
  }
  await p.locator('[data-word]').waitFor()
  assert.equal(await p.locator('[data-skip]:visible').count(),0)
  await p.locator('[data-meet] [aria-label=Salir]').first().tap()
  await p.waitForTimeout(1800)
  assert.equal(await p.locator('[data-path]').count(),0)
  assert.equal(await p.evaluate(()=>__quest.route()),0)
  assert.deepEqual(errors,[])
  console.log(engine,o,'OK')
 }finally{await b.close()}
}
Promise.all(['p','l'].map(o=>test(process.argv[2]||'webkit',o))).catch(e=>{console.error(e);process.exitCode=1})
