const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'far'
assert(['far','near'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(16,{mobile:true})
 const output=path.join(__dirname,'evidence','16.03-05-09-10-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:21000})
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
  const current=(await read()).state.x
  if(Math.abs(current-x)<.06)return
  const direction=current<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function action(){
  await page.locator('[data-key=ArrowDown]').tap()
  await ticks(.045)
 }
 async function measureRain(label,crouched){
  if(crouched)await keys.down('s')
  try{
   await keys.down('d')
   try{await ticks(.17)}
   finally{await keys.up('d')}
   const released=await capture(label+'-release')
   await ticks(.23)
   const after=await capture(label+'-after-release',true)
   return after.state.x-released.state.x
  }finally{if(crouched)await keys.up('s')}
 }
 try{
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.room===1)}
  finally{await keys.up('d')}
  await go(.36,1)
  if(route==='far'){
   await wait(()=>{const a=window.readAcceptanceState().state.a%6;return a>2.18&&a<2.65})
   await capture('lluvia-cloud-before-shower',true)
   await wait(()=>{const a=window.readAcceptanceState().state.a%6;return a>3.15&&a<3.35})
   const slick=await measureRain('unbraced-rain',false)
   await go(.42,1)
   const stable=await measureRain('crouched-rain',true)
   assert(slick>stable+.07)
   await go(1.05,1)
   await wait(()=>{const s=window.readAcceptanceState().state;return s.t%5>1.16&&s.t%5<1.48})
   const plain=await capture('calm-jump-before-bird')
   await keys.press('Space')
   await ticks(.36)
   const noWind=await capture('calm-jump-keeps-horizontal-position',true)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await wait(()=>{const s=window.readAcceptanceState().state;return s.t%5>3.35&&s.t%5<3.68})
   await capture('bird-warns-before-flap',true)
   await wait(()=>{const s=window.readAcceptanceState().state;return s.t%5>3.91&&s.t%5<4.07})
   const start=await capture('gust-jump-start')
   await keys.press('Space')
   await ticks(.36)
   const gust=await capture('flap-pushes-pilgrim-in-air',true)
   assert(Math.abs(gust.state.x-start.state.x)>Math.abs(noWind.state.x-plain.state.x)+.28)
   assert(gust.speech.some(cue=>cue.text.startsWith('¡Viento!')))
   await wait(()=>window.readAcceptanceState().state.y===0)
  }
  await go(1.08,1)
  await wait(far=>{
   const s=window.readAcceptanceState().state
   const aligned=Math.cos((s.t+(3.99-s.x)/4)*3)
   return s.a%6<1.9&&(far?aligned>.91:aligned<-.91)
  },route==='far')
  await go(3.99,1)
  await action()
  const grabbed=await capture('balancea-grab-'+route,true)
  assert(grabbed.state.msg.includes('Agárrate'))
  await ticks(1.07)
  const swing=await capture('vine-landing-'+route,true)
  assert(route==='far'?swing.state.x>7.7:swing.state.x<7.4)
  await go(9.11,1)
  const bench=await capture('bench-offers-descansa',true)
  assert.equal(bench.state.room,2)
  if(route==='far'){
   await go(1.99,2)
   await action()
   const rested=await capture('bench-restores-heart-and-enemy-returns',true)
   assert(rested.game.lives===bench.game.lives+1)
   await keys.press('Space')
   await go(5.02,2)
  }else{
   await go(5.02,2)
   const skipped=await capture('passing-bench-keeps-hearts-and-no-enemy',true)
   assert(skipped.game.lives===bench.game.lives)
  }
  await wait(()=>window.readAcceptanceState().state.y===0)
  await ticks(.15)
  await keys.press('Space')
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.msg.startsWith('Corre y salta'))}
  finally{await keys.up('d')}
  const failed=await capture('standing-leap-fails-real-gap',true)
  assert(failed.state.x<1.25)
  await keys.down('d')
  try{
   await wait(()=>window.readAcceptanceState().state.x>4.62)
   await keys.press('Space')
   await wait(()=>window.readAcceptanceState().state.v>10.5)
   await capture('running-jump-launches-across-gap',true)
   await wait(()=>!window.readAcceptanceState().inChallenge)
  }finally{await keys.up('d')}
  await capture('running-jump-finishes-crossing',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
