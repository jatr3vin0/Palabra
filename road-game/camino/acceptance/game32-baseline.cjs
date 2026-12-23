const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(32,{mobile:true})
 const base=path.join(__dirname,'evidence','32-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+name+'.png'})
 }
 try{
  await capture('starting-ice-and-pen')
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.score.includes('Abierto'))
  await capture('original-gate-opens')
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.x>=2.5)}
  finally{await keys.up('d')}
  await keys.press('s')
  await capture('attempted-first-herd-call-on-ice')
  await wait(()=>window.readAcceptanceState().state.t>=8.54)
  await capture('nightfall-in-original-same-field')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
