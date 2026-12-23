const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'jam'
assert(['jam','risk'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(18,{mobile:true})
 const output=path.join(__dirname,'evidence','18.06-08-10-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:17000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ticks(amount){
  const t=(await read()).state.t
  await wait(t=>{const v=window.readAcceptanceState();return !v.inChallenge||v.state.t>=t},t+amount)
 }
 async function go(x,room){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.055)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const v=window.readAcceptanceState()
    return !v.inChallenge||v.state.room!==room||(direction==='d'?v.state.x>=x:v.state.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function act(){
  await keys.press('s')
  await ticks(.06)
 }
 async function peak(name){
  await wait(()=>window.readAcceptanceState().state.y===0)
  await keys.press('Space')
  await ticks(.11)
  await wait(()=>window.readAcceptanceState().state.v<=0)
  return capture(name,true)
 }
 try{
  await act()
  await act()
  await keys.down('s')
  try{await go(9.21,0)}
  finally{await keys.up('s')}
  const snapped=await capture('broken-chain-starts-freely-moving-chaser',true)
  assert.equal(snapped.state.room,1)
  if(route==='risk'){
   const free=await peak('without-traveler-jump-peak')
   await wait(()=>window.readAcceptanceState().state.y===0)
   await act()
   const taken=await capture('picks-up-injured-traveler',true)
   assert(taken.state.art==='neighbor'&&taken.state.pace<1)
   const carried=await peak('carrying-traveler-reduces-jump-peak')
   assert(carried.state.y<free.state.y-.45)
   await go(1.78,1)
   await act()
   const denied=await capture('cannot-drop-traveler-outside-seguro',true)
   assert(denied.state.art==='neighbor')
   await go(3.02,1)
   await act()
   const setDown=await capture('seguro-allows-setting-traveler-down',true)
   assert(!setDown.state.art)
   await act()
   const reunited=await capture('traveler-picked-back-up-in-the-same-seguro')
   assert(reunited.state.art==='neighbor'&&reunited.chain.traveler===setDown.chain.traveler)
   await act()
   await go(3.99,1)
   await act()
   const dust=await capture('polvo-hides-rock-and-halts-tracking',true)
   assert(dust.chain.dust>1.5)
   await keys.down('d')
   try{await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Salta la roca'))}
   finally{await keys.up('d')}
   const hidden=await capture('hidden-rock-remains-a-real-obstacle',true)
   assert(hidden.state.x<4.4&&hidden.chain.dust>0)
   assert(Math.abs(hidden.chain.chase-dust.chain.chase)<.12)
   await wait(()=>window.readAcceptanceState().chain.dust<0)
   await ticks(.24)
   const pursuit=await capture('dust-clears-and-chaser-resumes',true)
   assert(pursuit.chain.chase>hidden.chain.chase+.3||pursuit.state.msg.startsWith('¡León!'))
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Se cerró la puerta'))
   const shut=await capture('timed-out-gate-closes-visibly',true)
   assert(shut.chain.closed>0&&shut.chain.gate===0)
   await wait(()=>window.readAcceptanceState().chain.gate>7)
   const retry=await capture('gate-reopens-with-local-retry',true)
   assert(retry.state.x<1.45&&retry.state.room===1)
  }

  await go(1.03,1)
  await act()
  await wait(()=>window.readAcceptanceState().state.art==='neighbor')
  await capture('traveler-retrieved-for-exit',true)
  await go(4.03,1)
  if(route==='jam')await act()
  await go(5.27,1)
  await keys.press('Space')
  await go(route==='jam'?8.72:9.2,1)
  if(route==='jam'){
   const edge=await capture('preparing-to-bait-lion-at-gate')
   assert(edge.state.room===1)
   await wait(()=>window.readAcceptanceState().chain.jam)
   const wedged=await capture('lion-wedges-gate-and-adds-time',true)
   assert(wedged.chain.chase>8&&wedged.chain.gate>4)
   assert(wedged.state.art==='neighbor')
   await keys.down('d')
   try{await wait(()=>!window.readAcceptanceState().inChallenge)}
   finally{await keys.up('d')}
  }else{
   await wait(()=>!window.readAcceptanceState().inChallenge)
  }
  const escaped=await capture('traveler-escapes-before-gate-falls',true)
  assert(!escaped.inChallenge)
  assert.equal(escaped.game.lives,snapped.game.lives+1)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
