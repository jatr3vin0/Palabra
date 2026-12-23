const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
 const {browser,page,read,errors,build}=await openChallenge(37,{mobile:true})
 const base=path.join(__dirname,'evidence','37-baseline-'+build.slice(0,8))
 const observations={}
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:8000})
 async function save(label){
  observations[label]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+label+'.png'})
 }
 try{
  await save('original-hammocks')
  const {state}=await read()
  await wait(t=>window.readAcceptanceState().state.t>=t,state.t+.95)
  await wait(()=>window.readAcceptanceState().prompt.includes('Suave'))
  await page.keyboard.press('Space')
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Espera'))
  await save('original-weak-timing')
  await wait(()=>window.readAcceptanceState().prompt.includes('Ahora'))
  await page.keyboard.press('Space')
  await wait(()=>window.readAcceptanceState().measure>0)
  await save('original-perfect-timing')
  assert.deepEqual(errors,[])
 }catch(error){
  await save('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
