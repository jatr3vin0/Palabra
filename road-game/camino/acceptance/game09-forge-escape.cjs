const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

const route=process.argv[2]||'safe'
assert(['safe','caught'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(9,{mobile:true})
 const output=path.join(__dirname,'evidence','09.05-06-08-10-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:20000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x,room){
  const now=(await read()).state.x
  if(Math.abs(now-x)<.06)return
  const direction=now<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function act(){
  await keys.press('s')
  const at=(await read()).state.t
  await wait(at=>{const view=window.readAcceptanceState();return !view.inChallenge||view.state.t>=at+.065},at)
 }
 async function hold(fn){
  await keys.down('s')
  try{await fn()}finally{await keys.up('s')}
 }
 try{
  await act()
  await go(6,0)
  await hold(()=>wait(()=>window.readAcceptanceState().state.tip==='Sal por la derecha'))
  await go(9.1,0)
  const iceSafe=await capture('timely-valve-crossing-keeps-some-ice',true)
  assert(iceSafe.state.room===1&&!iceSafe.state.score.endsWith('Hielo 0'))
  for(const [i,x] of [5,2,8].entries()){
   await go(x,1)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await keys.press('Space')
   await wait(n=>window.readAcceptanceState().measure===n,i+1)
  }
  await wait(()=>Math.sin(window.readAcceptanceState().state.a*3)<-.4)
  await capture('dark-corridor-between-flares',true)
  await go(1.99,2)
  await keys.down('d')
  await page.waitForTimeout(420)
  await keys.up('d')
  const pushed=await capture('unbraced-pilgrim-stalls-under-fan',true)
  assert(pushed.state.x<2.13)
  await wait(()=>Math.sin(window.readAcceptanceState().state.a*3)>.3)
  await capture('jet-flare-reveals-grate-and-route',true)
  await hold(async()=>{
   await go(3.3,2)
   const braced=await capture('holding-agarrate-crosses-air-current',true)
   assert(braced.state.x>=3.3)
  })
  await wait(()=>window.readAcceptanceState().state.x<2.4)
  await capture('release-allows-wind-to-push-back',true)
  await hold(async()=>{
   await go(4.93,2)
   await wait(()=>Math.sin(window.readAcceptanceState().state.a*3)>.45)
   await capture('dry-jet-floor-before-water-valve',true)
  })
  await act()
  await wait(()=>window.readAcceptanceState().state.msg.includes('Agua · se apaga'))
  await wait(()=>Math.sin(window.readAcceptanceState().state.a*3)>.45)
  await capture('water-replaces-fire-with-steam',true)
  await hold(()=>go(6,2))
  await wait(()=>Number(window.readAcceptanceState().state.score.match(/Calor (\d+)/)?.[1])>=45)
  await capture('steam-contact-builds-heat',true)
  await keys.press('Space')
  await go(7,2)
  await act()
  await capture('explota-fuse-and-neighboring-fire-enemies',true)
  if(route==='safe'){
   await hold(()=>go(5.23,2))
   await wait(()=>window.readAcceptanceState().state.msg.includes('¡A salvo!'))
   await capture('safe-retreat-avoids-explosion',true)
  }else{
   await wait(()=>window.readAcceptanceState().state.msg.includes('¡Explosión!'))
   const blast=await capture('near-chain-triggers-real-impact',true)
   assert(blast.state.x<4.6)
  }
  await hold(()=>go(9.15,2))
  await capture('burning-wall-begins-pursuit')
  if(route==='safe'){
   await go(4,3)
   await act()
   const shortcut=await capture('atajo-valve-grants-shortcut',true)
   assert(shortcut.state.x>=7.9)
  }else{
   await wait(()=>window.readAcceptanceState().state.msg.includes('Te alcanzó'))
   await capture('falling-behind-fire-recovers-at-start',true)
   await go(4.64,3)
   await keys.press('Space')
   await go(6.05,3)
   await capture('coin-detour-earns-six',true)
  }
  await keys.down('d')
  try{await wait(()=>!window.readAcceptanceState().inChallenge)}
  finally{await keys.up('d')}
  await capture('forges-escape-complete',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
