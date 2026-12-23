const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(35,{mobile:true})
 const base=path.join(__dirname,'evidence','35-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+name+'.png'})
 }
 try{
  await capture('original-crossroads-and-map')
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.tip.includes('regresa'))}
  finally{await keys.up('d')}
  await capture('original-wrong-fork-and-call')
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.x<6)
  await capture('original-paid-return')
  await keys.down('a')
  try{await wait(()=>window.readAcceptanceState().state.tip.includes('cofre de pan'))}
  finally{await keys.up('a')}
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.room===1)
  await capture('original-safe-path-and-mirror-entry')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
