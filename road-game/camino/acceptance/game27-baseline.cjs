const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(27,{mobile:true})
 const output=path.join(__dirname,'evidence','27-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000})
 const distance=n=>wait(n=>parseInt(window.readAcceptanceState().state.score)>=n,n)
 async function capture(name){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:output+'-'+name+'.png'})
 }
 async function go(x){
  const axis=(await read()).state.x<x?'d':'a'
  await keys.down(axis)
  try{
   await wait(({x,axis})=>axis==='d'?window.readAcceptanceState().state.x>=x:window.readAcceptanceState().state.x<=x,{x,axis})
  }finally{await keys.up(axis)}
 }
 try{
  await capture('starting-cart-and-rival')
  await distance(13)
  await capture('center-line-collects-silver')
  await go(2.12)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Vía abierta'))
  await capture('left-lever-activates-before-junction')
  await distance(31)
  await keys.press('s')
  await keys.press('s')
  await keys.press('s')
  await distance(35)
  await capture('original-curve-with-attempted-boost')
  await distance(46)
  await capture('missing-broken-gap-jump')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
