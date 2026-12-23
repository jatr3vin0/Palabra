const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'both'
assert(['attack','meat','both'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(18,{mobile:true})
 const output=path.join(__dirname,'evidence','18.01-05-07-08-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:16000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 const at=t=>wait(t=>window.readAcceptanceState().state.t>=t,t)
 async function ticks(amount){
  const t=(await read()).state.t
  await at(t+amount)
 }
 async function go(x){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.05)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{
    const s=window.readAcceptanceState().state
    return s.room!==0||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 async function act(){
  await keys.press('s')
  await ticks(.07)
 }
 async function measure(name){
  await keys.down('d')
  try{
   const start=await capture(name+'-start')
   await ticks(.16)
   const end=await capture(name+'-end',true)
   return (end.state.x-start.state.x)/(end.state.t-start.state.t)
  }finally{await keys.up('d')}
 }
 try{
  if(route==='meat'){
   const free=await measure('without-meat-run')
   await go(1.02)
   await act()
   const meat=await capture('crate-provides-carne',true)
   assert(meat.state.art==='meat')
   const slow=await measure('carrying-meat-run')
   assert(slow<free*.75)
   assert(!(await read()).state.score.startsWith('Carne'))
   await act()
   await wait(()=>window.readAcceptanceState().state.score.startsWith('Carne'))
   const bait=await capture('thrown-carne-distracts-lions',true)
   assert(!bait.state.art)
   await go(6.59)
   await at(bait.state.t+4.73)
   const still=await capture('carne-continues-to-distract-near-expiry',true)
   assert(still.state.score.startsWith('Carne'))
   await wait(()=>!window.readAcceptanceState().state.score.startsWith('Carne'))
   await capture('five-second-meat-window-ends',true)
   await wait(()=>window.readAcceptanceSpeech().some(cue=>cue.text.includes('Ataca')&&cue.text.includes('Derecha')))
   const right=await capture('derecha-paw-warns-before-sweep',true)
   await at(right.state.t+.27)
   await keys.press('Space')
   await at(right.state.t+.66)
   const avoided=await capture('jump-dodges-right-paw-sweep',true)
   assert(avoided.state.x>5.9&&avoided.state.y>.7)
   return
  }
  await go(1.56)
  await ticks(.27)
  const outside=await capture('outside-chain-radius-lion-stays-idle',true)
  assert(!outside.speech.some(cue=>cue.text.includes('Ataca')))
  await go(2.12)
  await wait(()=>window.readAcceptanceSpeech().some(cue=>cue.text.includes('Ataca')))
  const left=await capture('inside-chain-radius-izquierda-attacks',true)
  if(route==='attack'){
   await go(3.27)
   await wait(()=>window.readAcceptanceState().state.msg.includes('zarpazo'))
   const hit=await capture('staying-in-paw-arc-causes-recovery',true)
   assert(hit.state.x<=1.1)
   await wait(()=>{const v=window.readAcceptanceState();return v.chain.lions[0].t<1.89&&v.chain.lions[0].t>1.2})
   const caught=await capture('single-lion-briefly-tangled-without-shortcut',true)
   assert(caught.chain.tangle<=0)
   await go(1.56)
   await at(3.54)
   const raw=await capture('roar-unbraced-start',true)
   await at(3.88)
   const flinch=await capture('roar-moves-exposed-pilgrim-backward',true)
   assert(flinch.state.x<raw.state.x-.5)
   await go(1.56)
   await at(7.48)
   await keys.down('s')
   try{
    await at(7.59)
    const braced=await capture('roar-crouch-start')
    await at(7.88)
    const safe=await capture('crouched-pilgrim-resists-roar',true)
    assert(Math.abs(braced.state.x-safe.state.x)<.09)
   }finally{await keys.up('s')}
   return
  }
  assert.equal(left.state.coins,0)
  await keys.press('Space')
  await go(5.19)
  await wait(()=>window.readAcceptanceState().state.msg==='¡Enredo!')
  const crossed=await capture('both-chains-cross-and-open-enredo',true)
  assert.equal(crossed.state.coins,5)
  assert(crossed.speech.some(cue=>cue.text.includes('Derecha')))
  await go(6.26)
  const snap=await capture('enredo-shortcut-and-snapped-chain-start-chase',true)
  assert.equal(snap.state.room,1)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
