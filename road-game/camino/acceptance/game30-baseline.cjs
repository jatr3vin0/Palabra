const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(30,{mobile:true})
 const base=path.join(__dirname,'evidence','30-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 const distance=n=>wait(n=>window.readAcceptanceState().measure>=n,n)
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
  await capture('original-start-and-fork-sign')
  await move(2.16,true)
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Atajo'))
  await capture('original-short-branch')
  await move(8.07)
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Tesoro'))
  await capture('original-crate-pickup')
  await distance(1.24)
  await capture('continued-through-pit-without-jumping')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
