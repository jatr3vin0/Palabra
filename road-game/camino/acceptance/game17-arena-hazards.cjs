const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'trench'
assert(['trench','exposed','debris','lava'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(17,{mobile:true})
 const output=path.join(__dirname,'evidence','17.01-04-05-07-09-'+route+'-'+build.slice(0,8))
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
 async function go(x){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.058)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{
    const s=window.readAcceptanceState().state
    return direction==='d'?s.x>=x:s.x<=x
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 try{
  await capture('initial-pisa-dust-and-ring',true)
  if(route==='debris'){
   await keys.down('d')
   try{
    await wait(()=>window.readAcceptanceState().state.x>2.79)
    await keys.press('Space')
    await wait(()=>window.readAcceptanceState().state.x>6.86)
   }finally{await keys.up('d')}
   await wait(()=>window.readAcceptanceState().maul.cycle>1.62)
   const shadow=await capture('peligro-shadow-before-ceiling-rock',true)
   assert(shadow.state.x>6.7&&shadow.maul.cycle<1.8)
   await wait(()=>window.readAcceptanceState().state.msg.includes('¡Escombro!'))
   const hurt=await capture('same-zone-collides-during-fall',true)
   assert(hurt.state.x<4.25)
   await go(7)
   const pass=await capture('cross-debris-zone-between-falls',true)
   assert(pass.state.x>=6.94)
   return
  }
  if(route==='exposed'){
   await wait(()=>window.readAcceptanceState().state.inv>0)
   const struck=await capture('grounded-wave-knocks-pilgrim-back',true)
   assert(struck.state.x>=1.8)
   await go(3)
   await at(2.18)
   await keys.press('Space')
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Abajo'))
   const hand=await capture('jumping-into-sweep-costs-a-heart',true)
   assert.equal(hand.game.lives,struck.game.lives-1)
   return
  }
  await at(.88)
  await keys.press('Space')
  await at(1.43)
  const dodge=await capture('jump-over-ring-at-same-lane',true)
  assert(dodge.state.x<1.2&&dodge.state.y>.6)
  if(route==='trench'){
   await go(3)
   await keys.down('s')
   try{
    await at(2.73)
    const covered=await capture('crouched-in-abajo-arm-passes-safely',true)
    assert(covered.state.x>2.7&&covered.game.lives===dodge.game.lives)
    await at(4.18)
    const braced=await capture('holding-columna-during-roar',true)
    await at(4.47)
    const still=await capture('pillar-prevents-roar-drift',true)
    assert(Math.abs(still.state.x-braced.state.x)<.07)
   }finally{await keys.up('s')}
   await at(4.87)
   const loose=await capture('releasing-pillar-resumes-roar-push',true)
   assert(loose.state.x<2.63)
  }else{
   await go(3)
   await keys.down('s')
   try{
    await at(5.16)
    await capture('first-stomp-cracks-the-fragil-floor',true)
    await at(7.55)
    await go(3)
    await wait(()=>window.readAcceptanceState().state.msg.includes('Maul cayó'))
    await capture('second-stomp-opens-lava-hurting-maul',true)
   }finally{await keys.up('s')}
   await keys.down('d')
   try{await wait(()=>window.readAcceptanceState().state.msg.includes('Frágil'))}
   finally{await keys.up('d')}
   const dropped=await capture('pilgrim-lava-approach-has-consequence',true)
   assert(dropped.state.y<-.4)
  }
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
