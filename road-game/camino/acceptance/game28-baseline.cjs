const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(28,{mobile:true})
 const base=path.join(__dirname,'evidence','28-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+name+'.png'})
  return observations[name].state
 }
 const go=async x=>{
  await keys.down('d')
  try{await wait(x=>{const s=window.readAcceptanceState().state;return s.room>0||s.x>=x},x)}
  finally{await keys.up('d')}
 }
 try{
  await capture('starting-crust-and-stop-pad')
  await go(3.17)
  await keys.down('s')
  try{await wait(()=>window.readAcceptanceState().state.msg.startsWith('Hielo frágil'))}
  finally{await keys.up('s')}
  await capture('stopping-on-thin-crust-causes-hit')
  await go(6.45)
  await keys.down('s')
  try{await wait(()=>window.readAcceptanceState().state.room===1)}
  finally{await keys.up('s')}
  await capture('ordinary-brake-approach-reaches-block')
  await keys.press('s')
  await capture('pushing-block-with-short-action')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
