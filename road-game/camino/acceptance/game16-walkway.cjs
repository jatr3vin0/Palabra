const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'upper'
assert(['upper','lower','collapse'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(16,{mobile:true})
 const output=path.join(__dirname,'evidence','16.01-06-08-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ticks(amount){
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,t+amount)
 }
 async function go(x,room=0){
  const current=(await read()).state.x
  if(Math.abs(current-x)<.055)return
  const direction=current<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function crossToStones(){
  await keys.down('d')
  try{
   for(let attempt=0;attempt<47;attempt++){
    const v=await read()
    if(v.state.room===1)return
    if(v.state.y===0&&v.state.score==='Abajo')await keys.press('Space')
    await ticks(.1)
   }
  }finally{await keys.up('d')}
  throw Error('Walkway did not reach the stone crossing')
 }
 try{
  await capture('upper-and-lower-signs-at-branch',true)
  if(route==='lower'){
   await page.locator('[data-key=ArrowDown]').tap()
   await wait(()=>window.readAcceptanceState().state.score==='Abajo')
   const down=await capture('choose-abajo-through-normal-action',true)
   assert.equal(down.state.pace,.62)
   await go(4.4)
   await wait(()=>window.readAcceptanceState().state.x<2.15)
   const cost=await capture('lower-enemy-contacts-unprotected-pilgrim',true)
   assert(cost.state.inv>0)
   await crossToStones()
   const lower=await capture('lower-path-reaches-next-section',true)
   assert.equal(lower.state.coins,0)
   return
  }
  await go(2.07)
  await capture('primero-plank-warns',true)
  await go(3.04)
  await keys.down('d')
  try{
   await keys.press('Space')
   await wait(()=>window.readAcceptanceState().state.x>5.18)
  }finally{await keys.up('d')}
  const arc=await capture('jump-follows-entire-coin-arc',true)
  assert(arc.state.coins===3&&arc.state.inv>4)
  if(route==='collapse'){
   await wait(()=>window.readAcceptanceState().state.score==='Abajo')
   const collapse=await capture('plank-falls-to-the-lower-platform-route',true)
   assert.equal(collapse.state.pace,.62)
   assert(collapse.game.lives===arc.game.lives)
   await wait(()=>window.readAcceptanceState().timber.depth>=.84)
   await wait(()=>{
    const s=window.readAcceptanceState().state
    return Math.abs(s.x-5-Math.sin(s.t))<.3&&!s.y
   })
   const guarded=await capture('estrella-protects-on-lower-enemy-contact',true)
   assert(guarded.state.x>4.5&&guarded.state.inv>0)
   assert(guarded.state.msg==='Estrella te protege')
   await crossToStones()
   await capture('lower-planks-recover-without-restarting',true)
   return
  }
  await crossToStones()
  const upper=await capture('upper-fast-walkway-reaches-next-section',true)
  assert.equal(upper.state.coins,3)
  await wait(()=>window.readAcceptanceState().state.y===0)
  for(const [index,x] of [2.25,4.25,6.25,8.25].entries()){
   await go(x,1)
   const intact=await capture('stone-'+(index+1)+'-starts-sinking',true)
   assert(Math.abs(intact.timber.limit-(.85-index*.1))<.02)
   await wait(x=>window.readAcceptanceState().state.x<=Math.max(1.055,x-1.7),intact.state.x)
   const sunken=await capture('stone-'+(index+1)+'-sinks-and-recovers',true)
   assert(sunken.state.msg.includes('Se hunde'))
  }
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
