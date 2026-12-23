const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(29,{mobile:true})
 const base=path.join(__dirname,'evidence','29-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+name+'.png'})
 }
 async function moveTo(x,room=0){
  await keys.down('d')
  try{await wait(({x,room})=>{const v=window.readAcceptanceState();return v.state.room>room||v.state.x>=x},{x,room})}
  finally{await keys.up('d')}
 }
 try{
  await capture('starting-raft-and-orchard')
  await moveTo(3.02)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.score==='Pesado')
  await capture('single-fruit-load')
  await keys.press('Space')
  await wait(()=>window.readAcceptanceState().state.y>.43)
  await capture('laden-raft-jump')
  await moveTo(7)
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.room===1)}
  finally{await keys.up('d')}
  await capture('default-water-letter-room')
  await moveTo(2,1)
  await keys.press('Space')
  await capture('attempted-leaf-and-letter')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
