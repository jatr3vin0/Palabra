const assert = require('node:assert/strict')
const {openChallenge} = require('./browser.cjs')
const {writeFileSync} = require('node:fs')
const path = require('node:path')

async function run(){
 const mode=process.argv[2]
 const game=mode==='river'?2:1
 const {browser,page,read,build,errors}=await openChallenge(game,{mobile:true,practice:mode==='red'})
 const snapshots={}
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:26000})
 const cdp=await page.context().newCDPSession(page)
 const point=async(selector,id,fraction=.5)=>{
  const b=await page.locator(selector).boundingBox()
  assert(b)
  return {x:b.x+b.width*fraction,y:b.y+b.height/2,id}
 }
 const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 async function save(name){
  snapshots[name]=await read()
  await page.screenshot({path:path.join(__dirname,'evidence',`mobile-${mode}-${build.slice(0,8)}-${name}.png`)})
  return snapshots[name]
 }
 try{
  if(mode==='red'){
   await page.locator('#audio').tap()
   const middle=await point('#thumb',1)
   const action=await point('[data-key=ArrowDown]',2)
   await touch('touchStart',[middle])
   await wait(()=>window.readAcceptanceState().state.waiting&&window.readAcceptanceState().state.guide===3)
   await touch('touchStart',[middle,action])
   const before=await save('center-held')
   await wait(t=>window.readAcceptanceState().state.t>=t+.65,before.state.t)
   const still=await read()
   assert.equal(still.state.check,before.state.check)
   assert(Math.abs(still.state.x)<.12)
   const right=await point('#thumb',1,.81)
   await touch('touchMove',[right,action])
   await wait(()=>window.readAcceptanceState().state.check===104)
   assert((await save('selected-right')).state.x>.33)
   await touch('touchMove',[middle,action])
   await wait(()=>window.readAcceptanceState().state.waiting&&window.readAcceptanceState().state.guide===1)
   const left=await point('#thumb',1,.17)
   await touch('touchMove',[left,action])
   await wait(()=>window.readAcceptanceState().state.check===118)
   await touch('touchEnd',[])
   assert((await save('selected-left')).state.x<-.33)
  }else if(mode==='lives'){
   await page.keyboard.down('w');await page.keyboard.down('s')
   await wait(()=>window.readAcceptanceState().state.z>22.2)
   await page.keyboard.up('s')
   await wait(()=>window.readAcceptanceState().game.lives===2)
   await page.keyboard.up('w')
   await wait(()=>document.querySelector('#hearts').getAttribute('aria-label')==='2 vidas')
   const loss=await save('lost-one-at-checkpoint')
   assert(loss.state.deaths===1&&loss.state.z<26.4)
   assert.equal(await page.locator('.emptyHeart').count(),1)
   for(let lives=1;lives>=0;lives--){
    await page.keyboard.down('w');await page.keyboard.down('s')
    await wait(()=>window.readAcceptanceState().state.z>22.2)
    await page.keyboard.up('s')
    await wait(n=>window.readAcceptanceState().game.lives===n,lives)
    await page.keyboard.up('w')
   }
   await wait(()=>/0 vidas/.test(document.querySelector('#copy').textContent))
   await save('game-over')
   await page.locator('#start').tap()
   await wait(()=>window.readAcceptanceState().inChallenge&&window.readAcceptanceState().game.lives===3)
  }else{
   const before=await save('speech-at-start')
   assert(before.speech.some(a=>a.language==='es-ES'&&a.text.length>5))
   assert(await page.locator('#thumb').isVisible()&&await page.locator('#jumpKey').isVisible())
   await page.locator('#audio').tap()
   const muted=await read()
   await page.locator('#voice').tap()
   assert.equal((await read()).speech.length,muted.speech.length)
   await page.locator('#audio').tap()
   await wait(num=>window.readAcceptanceSpeech().length>num,muted.speech.length)
   const beforeReturn=(await read()).speech.length
   await page.locator('#detour').tap()
   await wait(()=>!window.readAcceptanceState().inChallenge)
   await wait(n=>window.readAcceptanceSpeech().slice(n).some(a=>a.text.includes('pan')),beforeReturn)
   await save('road-voice-after-return')
  }
  assert.deepEqual(errors,[])
 }catch(error){
  snapshots.failure=await read().catch(()=>null)
  throw error
 }finally{
  writeFileSync(path.join(__dirname,'evidence',`mobile-${mode}-${build.slice(0,8)}.json`),JSON.stringify({build,snapshots,errors},null,2))
  await browser.close()
 }
}

run().catch(error=>{console.error(error);process.exitCode=1})
