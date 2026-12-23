const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(4)
 const output=path.join(__dirname,'evidence','04.04-08-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:17000})
 async function moveTo(x){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.085)return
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
 try{
  await moveTo(2.25)
  await keys.down('s')
  await wait(()=>window.readAcceptanceState().state.hold>.42)
  await keys.press('Space')
  await wait(()=>window.readAcceptanceState().state.ledge===1)
  await keys.up('s')
  const stable=await capture('firme-grip-start',true)
  while((await read()).state.t-stable.state.t<1.65){
   const gaze=(await read()).state
   assert.equal(gaze.ledge,1)
   if(Math.abs(gaze.x-gaze.rock)<.63)await moveTo(gaze.rock<=1?2.24:1.03)
   else await page.waitForTimeout(32)
  }
  const supported=await capture('firme-grip-remains-solid',true)
  assert.equal(supported.state.ledge,1)
  assert.equal(supported.state.power,2)

  for(const expected of [1,0,0]){
   await moveTo(1.13)
   await keys.down('s')
   const charged=await read()
   if(charged.state.rock===1)await moveTo(2.24)
   await wait(()=>window.readAcceptanceState().state.hold>.42)
   await keys.press('Space')
   const jump=await capture('takeoff-'+expected+'-'+charged.state.power)
   assert.equal(jump.state.power,expected)
   if(charged.state.power===0)assert(jump.state.v<9)
   else assert(jump.state.v>9.5)
   while((await read()).state.ledge<0){
    const gaze=(await read()).state
    if(Math.abs(gaze.x-gaze.rock)<.55)await moveTo(gaze.rock<=1?2.24:1.03)
    else await page.waitForTimeout(28)
   }
   await keys.up('s')
   assert.equal((await read()).state.ledge,1)
  }
  await moveTo(2)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.ledge===2&&window.readAcceptanceState().state.power===3)
  const rest=await capture('descansa-refills-empty-meter',true)
  assert.equal(rest.state.ledge,2)
  assert.equal(rest.state.power,3)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
