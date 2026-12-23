const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'long'
assert(['long','short'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(15,{mobile:true})
 const output=path.join(__dirname,'evidence','15.01-03-06-09-'+route+'-'+build.slice(0,8))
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
  await wait(t=>window.readAcceptanceState().state.t>=t,t+amount)
 }
 async function go(x,room=0){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.06)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function advanceHill(until){
  await keys.down('d')
  try{
   for(let i=0;i<45;i++){
    const view=await read()
    if(until(view))return
    if(view.state.y===0)await keys.press('Space')
    await ticks(.12)
   }
  }finally{await keys.up('d')}
  throw Error('Legitimate jumps did not clear the expected part of the hill')
 }
 async function measureWind(label){
  await wait(()=>{const s=window.readAcceptanceState().state;return Math.sin(s.t*3)>.78&&Math.cos(s.t*3)>.33})
  const start=await capture(label+'-initial-flag-and-position')
  await keys.press('Space')
  await ticks(.31)
  const end=await capture(label+'-airborne-displacement',true)
  assert(end.state.y>.65)
  await wait(()=>window.readAcceptanceState().state.y===0)
  return Math.abs(end.state.x-start.state.x)
 }
 try{
  if(route==='short'){
   await keys.press('s')
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Atajo'))
   const fast=await capture('select-corto-extra-rock',true)
   await advanceHill(v=>v.state.score==='Vuelta 2')
   const first=await capture('short-route-reuses-start-without-long-reward',true)
   assert.equal(first.state.coins,fast.state.coins)
   assert.equal(first.game.lives,fast.game.lives)
   const path=await page.evaluate(()=>window.readAcceptanceMotion())
   assert(path.some(sample=>sample.x>7.43&&sample.x<7.56))
   return
  }

  await go(2.28)
  await keys.down('s')
  try{
   await go(5.02)
   await wait(()=>{
    const {state:s,game:g}=window.readAcceptanceState()
    const x=10-s.a*4*g.stats.enemySlow%10
    return x>5.46&&x<5.82
   })
   const shelter=await capture('cueva-refugio-crouch-before-rock',true)
   await wait(()=>{
    const {state:s,game:g}=window.readAcceptanceState()
    return 10-s.a*4*g.stats.enemySlow%10<4.33
   })
   const safe=await capture('boulder-passes-crouched-pilgrim-in-refugio',true)
   assert(Math.abs(shelter.state.x-safe.state.x)<.1)
  }finally{await keys.up('s')}
  await go(6.42)
  const awaiting=await wait(()=>{
   const {state:s,game:g}=window.readAcceptanceState()
   const x=10-s.a*4*g.stats.enemySlow%10
   return x>s.x+1.1&&x<s.x+1.47?s.x:false
  })
  const launchX=await awaiting.jsonValue()
  await keys.press('Space')
  await ticks(.34)
  const over=await capture('ordinary-jump-clears-rolling-boulder',true)
  assert(over.state.y>.7&&Math.abs(over.state.x-launchX)<.45)
  await wait(()=>window.readAcceptanceState().state.y===0)
  const low=await measureWind('lower-loop-wind')
  const lowSpeed=(await read()).spiral.speed
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Roca!'))
  const denied=await capture('exposed-approach-pushes-pilgrim-back',true)
  assert(denied.state.x<5.2)
  await advanceHill(v=>v.state.score==='Vuelta 2')
  const loop=await capture('long-route-first-loop-awards-coins',true)
  assert(!loop.spiral.short)
  assert(loop.spiral.speed>lowSpeed)
  assert(loop.state.coins>=2)
  await advanceHill(v=>v.state.x>=6.55)
  await wait(()=>window.readAcceptanceState().state.y===0)
  const high=await measureWind('upper-loop-wind')
  assert(high>low*1.6)
  const beforeTop=await read()
  await advanceHill(v=>v.state.room===1)
  const heart=await capture('longer-route-earns-heart',true)
  assert.equal(heart.game.lives,beforeTop.game.lives+1)

  await wait(()=>Math.sin(window.readAcceptanceState().state.t*4)>.9)
  await keys.press('Space')
  await ticks(.05)
  const soot=await capture('resbala-soot-refuses-wall-jump',true)
  assert(soot.state.y<.15)
  await wait(()=>Math.sin(window.readAcceptanceState().state.t*4)<.3)
  await keys.press('Space')
  await wait(()=>window.readAcceptanceState().state.x===8&&window.readAcceptanceState().state.y===.86)
  const landed=await capture('wall-jump-reaches-first-ledge',true)
  assert(landed.state.y>.78)
  await ticks(.66)
  await capture('rapido-ledge-cracks-before-fall',true)
  await wait(()=>window.readAcceptanceState().state.msg.includes('otra vez'))
  await wait(()=>{const v=window.readAcceptanceState();return v.spiral.ledgeFall>0&&v.state.y<.62&&v.state.y>.09})
  await capture('failed-ledge-drops-instead-of-resetting',true)
  await wait(()=>window.readAcceptanceState().spiral.ledgeFall===0)
  const fell=await capture('crumble-drops-to-lower-loop-without-life-loss',true)
  assert(fell.state.y<landed.state.y-.55)
  assert.equal(fell.game.lives,landed.game.lives)
  for(let wall=1;wall<=5;wall++){
   await wait(()=>Math.sin(window.readAcceptanceState().state.t*4)<.36)
   await keys.press('Space')
   await wait(wall=>{
    const s=window.readAcceptanceState().state
    return s.room===2||s.y===wall*.86&&s.x===(wall%2?8:2)
   },wall)
   if(wall<=2)await capture('chimney-alternates-wall-'+wall,true)
  }
  const climbed=await capture('chimney-retry-reaches-springs',true)
  assert.equal(climbed.state.room,2)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
