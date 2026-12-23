const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(21,{mobile:true})
 const output=path.join(__dirname,'evidence','21-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:34000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
 }
 async function go(x){
  const axis=(await read()).state.x<x?'d':'a'
  await keys.down(axis)
  try{
   await wait(({x,axis})=>axis==='d'?window.readAcceptanceState().state.x>=x:window.readAcceptanceState().state.x<=x,{x,axis})
  }finally{await keys.up(axis)}
 }
 try{
  await wait(()=>window.readAcceptanceState().state.t>=1.3)
  await capture('running-light-and-ground',true)
  await keys.down('s')
  await capture('held-action-walking-light',true)
  await wait(()=>window.readAcceptanceState().state.t>=5.8)
  await capture('middle-route-near-mud',true)
  await go(1.85)
  await wait(()=>window.readAcceptanceSpeech().some(cue=>cue.text==='¡Viene el agua!'))
  await capture('first-water-warning',true)
  await wait(()=>window.readAcceptanceState().state.t>=19.5)
  await go(1.85)
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Agua!'))
  await capture('lowest-lane-after-water-strike',true)
  await keys.up('s')
  await wait(()=>window.readAcceptanceState().state.room===1)
  await capture('tree-before-wrong-movement',true)
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.msg.startsWith('Espera a que'))}
  finally{await keys.up('d')}
  await capture('tree-early-movement-outcome',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
