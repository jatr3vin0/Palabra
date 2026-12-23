const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(6,{mobile:true})
 const output=path.join(__dirname,'evidence','06.04-06-10-finale-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:22000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x){
  const {state}=await read()
  if(Math.abs(state.x-x)<.08)return
  const forward=state.x<x
  const direction=forward!==(state.room===3)?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,forward,room})=>{
    const current=window.readAcceptanceState().state
    return current.room!==room||(forward?current.x>=x:current.x<=x)
   },{x,forward,room:state.room})
  }finally{await keys.up(direction)}
 }
 async function act(){
  const at=(await read()).state.t
  await page.locator('[data-key=ArrowDown]').tap()
  await wait(at=>{
   const state=window.readAcceptanceState().state
   return state.t>at+.025&&!state.action
  },at)
  const processed=(await read()).state.t
  await wait(processed=>window.readAcceptanceState().state.t>processed+.016,processed)
 }
 async function lift(){
  await go(5.04)
  let mounted=false
  for(let tries=0;tries<10;tries++){
   await keys.press('Space')
   try{
    await page.waitForFunction(()=>window.readAcceptanceState().state.y>1.67,null,{timeout:1000})
    mounted=true
    break
   }catch(error){
    if((await read()).state.room!==0)throw error
   }
  }
  assert(mounted)
  await wait(()=>window.readAcceptanceState().state.x>6.35)
  await act()
  await wait(()=>window.readAcceptanceState().state.room===1)
 }
 const enemy=s=>5+4*Math.sin(s.a*2)
 try{
  await lift()
  await act()
  await go(8)
  await act()
  await wait(()=>window.readAcceptanceState().state.room===2)
  const beforeRefuge=await read()
  await go(3.4)
  await act()
  const refuge=await capture('alternate-refugio-spends-one-key',true)
  assert.equal(refuge.game.lives,beforeRefuge.game.lives+1)
  assert(refuge.state.score.startsWith('2 '))
  await go(2)
  await act()
  const noSecond=await capture('treasure-remains-locked-after-refuge-choice',true)
  assert(noSecond.state.score.startsWith('2 '))
  assert.equal(noSecond.state.coins,refuge.state.coins)
  await go(5)
  await keys.down('s')
  await wait(()=>window.readAcceptanceState().state.tip.includes('Abre la salida'))
  await keys.up('s')
  await go(9)
  await act()
  await wait(()=>window.readAcceptanceState().state.room===3)

  const first=await capture('al-reves-warning',true)
  await keys.down('d')
  await page.waitForTimeout(180)
  await keys.up('d')
  const reversed=await capture('right-input-moves-left',true)
  assert(reversed.state.x<first.state.x)
  await keys.down('a')
  try{
   for(let attempt=0;attempt<150;attempt++){
    const view=await read()
    if(view.state.x>=8.26)break
    if(!view.state.y&&Math.abs(view.state.x-enemy(view.state))<1.35)await keys.press('Space')
    await page.waitForTimeout(22)
   }
  }finally{await keys.up('a')}
  const blocked=await capture('ambush-exit-locked-before-clearing',true)
  assert(blocked.state.room===3&&blocked.state.x>=8.22&&blocked.state.x<=8.29)
  for(let wave=1;wave<=2;wave++){
   const oldCoins=(await read()).state.coins
   for(let tries=0;tries<30;tries++){
    const s=(await read()).state
    if(s.coins>oldCoins)break
    if(s.x>8.1&&Math.abs(s.x-enemy(s))>1.3)await go(6.8)
    await wait(()=>{
     const s=window.readAcceptanceState().state
     return Math.abs(s.x-(5+4*Math.sin(s.a*2)))<1.1
    })
    await act()
   }
   const counted=await capture('ambush-wave-'+wave+'-cleared',true)
   assert(counted.state.coins>oldCoins)
  }
  await go(8.65)
  await wait(()=>window.readAcceptanceState().state.room===4)
  const shaft=await capture('sigue-shaft-entry',true)
  await go(3)
  await wait(()=>window.readAcceptanceState().state.a>1.4)
  const gap=await capture('left-coin-line-reward',true)
  assert.equal(gap.state.coins,shaft.state.coins+2)
  // Stay in the wrong lane for the next beam. The normal collision should
  // recenter the pilgrim without skipping the rest of the descent.
  await wait(()=>window.readAcceptanceState().state.a>2.74)
  const beam=await capture('wrong-air-lane-hits-beam',true)
  assert(beam.state.inv>0&&Math.abs(beam.state.x-5)<.2)
  await go(3)
  await wait(()=>window.readAcceptanceState().state.a>4.07)
  await go(7)
  await wait(()=>window.readAcceptanceState().state.room===5)
  await wait(()=>window.readAcceptanceSpeech().some(cue=>cue.text.includes('Atrapa la carta de casa')))
  const cards=await capture('interpreter-cards-arrive',true)
  assert(cards.measure===0)

  await go(8)
  await wait(()=>window.readAcceptanceState().state.msg.includes('Busca casa'))
  const wrong=await capture('wrong-card-spawns-ambush',true)
  for(let strike=0;strike<20&&(await read()).state.coins<=wrong.state.coins;strike++){
   await keys.press('s')
   await page.waitForTimeout(85)
  }
  assert((await read()).state.coins>wrong.state.coins)
  await capture('cleared-enemy-from-wrong-card',true)
  for(const [index,x] of [2,5,8].entries()){
   await go(x)
   await wait(wanted=>{
    const view=window.readAcceptanceState()
    return !view.inChallenge||view.measure>=wanted
   },index+1)
   await capture('matching-card-'+(index+1),true)
  }
  const complete=await capture('interpreter-encounter-finished',true)
  assert(!complete.inChallenge)
  for(const word of ['casa','pan','llave']){
   assert(complete.speech.some(cue=>cue.text.includes('Atrapa la carta de '+word)))
  }
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
