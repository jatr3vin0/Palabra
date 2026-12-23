const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(5,{mobile:true})
 const output=path.join(__dirname,'evidence','05.07-burrow-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:22000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x,direction='d'){
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{
    const pos=window.readAcceptanceState().state.x
    return direction==='d'?pos>=x:pos<=x
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 try{
  await go(1.85)
  await keys.press('Space')
  await go(5.75)
  await keys.press('Space')
  await go(9.7)
  await go(11.05)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.stone)
  await go(12.1)
  await keys.press('s')
  const wrong=await capture('rock-away-from-burrow-does-not-plug')
  assert(wrong.state.stone&&!wrong.state.plug)
  await wait(()=>window.readAcceptanceState().state.mobs>2.05)
  const first=await capture('first-mole-emerges',true)
  await wait(()=>window.readAcceptanceState().state.mobs<.15)
  await wait(()=>window.readAcceptanceState().state.mobs>1.6)
  const second=await capture('another-mole-emerges',true)
  assert(second.state.t-first.state.t>1)
  await go(14)
  await page.locator('[data-key=ArrowDown]').tap()
  const plugged=await capture('tapa-rock-plugs-burrow',true)
  assert(plugged.state.plug&&!plugged.state.stone)
  assert(plugged.state.gold>=second.state.gold+4)
  await wait(t=>window.readAcceptanceState().state.t>t+3.2,plugged.state.t)
  const clear=await capture('plugged-burrow-stays-clear')
  assert.equal(clear.state.mobs,0)
  assert.equal(clear.state.x,plugged.state.x)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
