const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(4,{mobile:true})
 const output=path.join(__dirname,'evidence','04.01-06-soup-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:22000})
 async function moveTo(x){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.1)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  await wait(({x,direction})=>{
   const at=window.readAcceptanceState().state.x
   return direction==='d'?at>=x:at<=x
  },{x,direction})
  await keys.up(direction)
 }
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function takeoff(){
  await keys.down('s')
  await wait(()=>window.readAcceptanceState().state.hold>.43)
  await keys.press('Space')
  await wait(()=>window.readAcceptanceState().state.y>.5)
 }
 try{
  const warned=await capture('visible-shaded-chute',true)
  assert(warned.state.warning>0)
  await moveTo(warned.refuge?.x||2.18)
  await wait(()=>window.readAcceptanceState().state.t>1.78)
  const safe=await capture('sidestepped-chute-safely',true)
  assert(safe.state.grace<=0)
  assert(Math.abs(safe.state.x-warned.state.rock)>.8)
  if(warned.refuge)assert(Math.abs(safe.state.x-warned.refuge.x)<.18)

  await moveTo(4.95)
  await keys.press('s')
  const full=await capture('filled-soup')
  assert(full.state.soup===3)
  await takeoff()
  await keys.up('s')
  await moveTo(6)
  await wait(()=>window.readAcceptanceState().state.ledge===0)
  const spilled=await capture('hard-landing-spilled-soup',true)
  assert.equal(spilled.state.soup,2)
  await keys.press('s')
  await takeoff()
  await moveTo(4.8)
  await wait(()=>window.readAcceptanceState().state.ledge===0)
  await keys.up('s')
  const soft=await capture('soft-landing-kept-soup',true)
  assert.equal(soft.state.soup,3)
  assert(soft.state.soft>spilled.state.soft)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
