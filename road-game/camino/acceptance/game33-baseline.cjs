const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(33,{mobile:true})
 const base=path.join(__dirname,'evidence','33-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+name+'.png'})
 }
 try{
  await capture('original-start-and-hourglass')
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.x>=2.45)}
  finally{await keys.up('d')}
  await capture('original-first-ledge')
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Caída'))
  await capture('standing-on-original-ledge-causes-fall')
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.tip.includes('Agarra'))}
  finally{await keys.up('d')}
  await capture('original-rope-warning')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
