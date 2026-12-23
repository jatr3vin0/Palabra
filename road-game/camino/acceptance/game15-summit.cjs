const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(15,{mobile:true})
 const output=path.join(__dirname,'evidence','15.04-05-10-summit-'+build.slice(0,8))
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
 async function go(x,room){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.055)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function spring(name){
  await wait(()=>window.readAcceptanceState().state.y===0)
  const t=(await read()).state.t
  await keys.press('Space')
  await wait(t=>{
   const s=window.readAcceptanceState().state
   return s.t>t+.46&&s.v>6&&s.y<.42
  },t)
  return capture(name,true)
 }
 try{
  await keys.down('d')
  try{
   for(let i=0;i<85&&(await read()).state.room===0;i++){
    if((await read()).state.y===0)await keys.press('Space')
    await ticks(.09)
   }
  }finally{await keys.up('d')}
  assert.equal((await read()).state.room,1)
  for(let wall=1;wall<=5;wall++){
   await wait(()=>Math.sin(window.readAcceptanceState().state.t*4)<.36)
   await keys.press('Space')
   await wait(wall=>{
    const s=window.readAcceptanceState().state
    return s.room===2||s.y===wall*.86&&s.x===(wall%2?8:2)
   },wall)
  }
  assert.equal((await read()).state.room,2)
  await go(3.04,2)
  const soft=await spring('suave-spring-compresses-and-rebounds')
  await go(5.19,2)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await go(7,2)
  const strong=await spring('fuerte-spring-rebounds-higher-on-same-fall')
  assert(strong.state.v>soft.state.v+1.7)
  await go(8.75,2)
  await wait(()=>window.readAcceptanceState().state.v< -2.4)
  await go(7,2)
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Techo!'))
  await capture('overshoot-hits-ceiling',true)
  await go(8.75,2)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await go(7,2)
  await keys.press('Space')
  await wait(()=>window.readAcceptanceState().state.room===3)
  const bell=await capture('controlled-spring-jump-rings-summit-bell',true)
  assert(bell.tones.some(tone=>Math.abs(tone.value-1078)<1))

  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Vía equivocada'))
  const wrong=await capture('wrong-rail-switch-forces-local-retry',true)
  assert(wrong.measure===0&&wrong.state.room===3)
  for(const [i,x] of [2,8,2,2,8].entries()){
   await wait(label=>window.readAcceptanceState().state.tip.includes(label),x===2?'izquierda':'derecha')
   const ready=await capture('junction-sign-'+(i+1),true)
   assert(ready.state.tip.includes(x===2?'izquierda':'derecha'))
   await go(x,3)
   await wait(n=>window.readAcceptanceState().measure>=n,i+1)
  }
  await wait(()=>window.readAcceptanceState().state.room===4)
  const descent=await capture('last-junction-unlocks-slide-route',true)
  assert.equal(descent.state.msg,'Campana · atajo abierto')
  const descentCoins=descent.state.coins
  await go(2,4)
  await wait(()=>window.readAcceptanceState().state.score.startsWith('Descenso 2'))
  const got=await capture('first-descent-coin-line-collected',true)
  assert.equal(got.state.coins,descentCoins+2)
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Perdiste'))
  const missed=await capture('missed-line-does-not-reset-descent',true)
  assert.equal(missed.state.coins,got.state.coins)
  for(const [i,x] of [2,2,8].entries()){
   await go(x,4)
   if(i<2)await wait(n=>window.readAcceptanceState().state.score.startsWith('Descenso '+n),i+4)
  }
  await wait(()=>!window.readAcceptanceState().inChallenge)
  await capture('slide-reaches-exit-after-missed-line',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
