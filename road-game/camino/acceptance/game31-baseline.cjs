const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(31,{mobile:true})
 const base=path.join(__dirname,'evidence','31-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+name+'.png'})
 }
 async function move(x,left=false){
  const key=left?'a':'d'
  await keys.down(key)
  try{await wait(({x,left})=>{const v=window.readAcceptanceState();return left?v.state.x<=x:v.state.x>=x},{x,left})}
  finally{await keys.up(key)}
 }
 try{
  await capture('original-patrol-lantern-and-key-gallery')
  await move(2.04)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.art==='key')
  await capture('original-heavy-key')
  await move(4.99)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.art==='')
  await capture('dropping-original-key')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
