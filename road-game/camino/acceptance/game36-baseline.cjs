const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(36,{mobile:true})
 const base=path.join(__dirname,'evidence','36-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:13000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+name+'.png'})
 }
 try{
  await capture('original-drowsiness-and-dig-site')
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.x>=4.9)}
  finally{await keys.up('d')}
  await keys.down('s')
  try{await wait(()=>window.readAcceptanceState().state.msg.startsWith('Interruptor'))}
  finally{await keys.up('s')}
  await capture('original-box-unlocks-from-below')
  await wait(()=>window.readAcceptanceState().state.t>=4.22)
  await capture('original-swarm-cycle')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
