const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(34,{mobile:true})
 const base=path.join(__dirname,'evidence','34-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+name+'.png'})
 }
 async function move(x){
  await keys.down('d')
  try{await wait(x=>window.readAcceptanceState().state.x>=x,x)}
  finally{await keys.up('d')}
 }
 try{
  await capture('original-lamp-and-tomb-entry')
  await move(4.02)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Gira'))
  await capture('original-mirror-wrong-angle')
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Luz alineada'))
  await capture('original-mirror-alignment')
  await move(8.02)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.room===1)
  await capture('original-entrance-to-prisoner-hall')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
