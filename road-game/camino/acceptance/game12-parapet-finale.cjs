const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'rope'
assert(['rope','charge','chased'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(12,{mobile:true})
 const output=path.join(__dirname,'evidence','12.06-10-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:17000})
 const at=time=>wait(time=>window.readAcceptanceState().state.a>=time,time)
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x){
  const current=(await read()).state.x
  if(Math.abs(current-x)<.07)return
  const direction=current<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{
    const at=window.readAcceptanceState().state.x
    return direction==='d'?at>=x:at<=x
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 async function action(){
  await keys.press('s')
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>t+.04,t)
 }
 try{
  await keys.press('Space')
  await wait(()=>window.readAcceptanceState().state.y>.66)
  await action()
  await go(8.01)
  await at(6.22)
  await capture('take-seguro-before-the-spans')
  await go(5.3)
  await at(8.81)
  await keys.press('Space')
  await at(9.34)
  const near=await capture('normal-jump-clears-cerca',true)
  assert(near.state.y>0&&near.state.a>=9.32)
  await at(9.73)
  await capture('roller-releases-barrel-train',true)

  if(route==='chased'){
   await go(5.32)
   await action()
   const missed=await capture('trying-to-grab-away-from-cuerda-earns-nothing')
   assert.equal(missed.state.coins,near.state.coins)
   await at(11.32)
   const rolling=await capture('roller-has-knocked-three-barrels-loose',true)
   const impacts=view=>view.tones.filter(tone=>Math.abs(tone.value-168)<1).length
   assert(impacts(rolling)>=impacts(near)+3)
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Barriles!'))
   const caught=await capture('barrel-chain-catches-an-exposed-pilgrim',true)
   assert(caught.state.x>=4.95&&caught.state.x<5.1)
   await go(6.2)
   await capture('barrel-recovery-allows-steering',true)
   return
  }
  if(route==='charge'){
   await at(11.53)
   await keys.press('Space')
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Grieta'))
   await capture('normal-jump-fails-at-lejos',true)
   await keys.down('s')
   try{
    await at(11.59)
    await keys.press('Space')
    await wait(()=>window.readAcceptanceState().state.v>10)
    await capture('charged-jump-has-higher-launch',true)
    await at(12.65)
   }finally{await keys.up('s')}
   await capture('charged-jump-clears-lejos',true)
   return
  }

  await go(2.01)
  await at(10.56)
  await action()
  await wait(()=>window.readAcceptanceState().state.y>.8)
  const rope=await capture('correct-cuerda-grab-starts-swing',true)
  assert(rope.state.coins>=8)
  await at(12.06)
  const cross=await capture('rope-swings-over-far-span',true)
  assert(cross.state.y>1)
  await at(13.48)
  await go(5)
  await at(14.1)
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.msg.includes('Equilibra'))}
  finally{await keys.up('d')}
  const fall=await capture('beam-overcorrection-lands-on-lower-ledge',true)
  assert(fall.game.lives>=rope.game.lives)
  assert(fall.state.y<-.48)
  for(let i=0;i<8&&(await read()).state.a<17.3;i++){
   await keys.down(i%2?'a':'d')
   await page.waitForTimeout(120)
   await keys.up(i%2?'a':'d')
   await page.waitForTimeout(110)
  }
  await at(18.05)
  await go(8)
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Ve al arco uno'))
  const wrong=await capture('wrong-first-gate-bounces-back',true)
  assert(wrong.state.x>=4.8&&wrong.state.x<=5.3)
  await go(2)
  await at(19.99)
  await capture('gate-uno-left-crossing',true)
  await at(20.025)
  await go(8)
  await at(21.99)
  await capture('gate-dos-right-crossing',true)
  await at(22.025)
  await go(5)
  await at(23.99)
  const third=await capture('gate-tres-center-crossing',true)
  for(const word of ['uno','dos','tres']){
   assert(third.speech.some(cue=>cue.text.toLowerCase().startsWith(word+'.')))
  }
  await at(24.25)
  await capture('corre-starts-wall-collapse',true)
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Derrumbe!'))
  const stumble=await capture('stumble-loses-distance-without-reset',true)
  assert(stumble.state.x>=3&&stumble.state.x<4.5&&stumble.state.a>24)
  await keys.down('d')
  try{await wait(()=>!window.readAcceptanceState().inChallenge)}
  finally{await keys.up('d')}
  await capture('sprint-escapes-the-wall',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
