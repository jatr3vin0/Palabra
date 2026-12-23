const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(17,{mobile:true})
 const output=path.join(__dirname,'evidence','17.02-03-06-08-10-escape-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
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
 async function go(x,room,air=false){
  const current=(await read()).state.x
  if(Math.abs(current-x)<.07)return
  const direction=current<x?'d':'a'
  await keys.down(direction)
  try{
   for(let i=0;i<80;i++){
    const v=await read()
    if(!v.inChallenge||v.state.room!==room||Math.abs(v.state.x-x)<.07||(direction==='d'?v.state.x>=x:v.state.x<=x))return
    if(air&&v.state.y===0)await keys.press('Space')
    await ticks(.082)
   }
  }finally{await keys.up(direction)}
  throw Error('Ordinary input could not reach '+x+' in room '+room)
 }
 async function action(){
  await keys.press('s')
  await ticks(.082)
 }
 async function rate(label){
  const start=await capture(label+'-attack-cycle-start')
  await ticks(.22)
  const end=await capture(label+'-attack-cycle-end')
  return (end.maul.cycle-start.maul.cycle)/(end.state.t-start.state.t)
 }
 async function combo(){
  await go(1,0,true)
  await action()
  await wait(()=>window.readAcceptanceState().maul.focus===1)
  if(!observations['left-bell-draws-maul-following-escucha']){
   await wait(()=>window.readAcceptanceState().maul.maulX<1.6)
   await capture('left-bell-draws-maul-following-escucha',true)
  }
  await go(8.93,0,true)
  await action()
  await wait(()=>window.readAcceptanceState().maul.stun>0)
 }
 async function speed(label){
  await keys.down('d')
  const start=await capture(label+'-run-start')
  try{
   await ticks(.24)
   const end=await capture(label+'-run-end',true)
   return (end.state.x-start.state.x)/(end.state.t-start.state.t)
  }finally{await keys.up('d')}
 }
 try{
  const base=await rate('before-any-latch-pull')
  let previousRate=base
  await go(8.98,0,true)
  await action()
  await wait(()=>window.readAcceptanceState().maul.maulX>8.45)
  const wrong=await capture('right-bell-alone-draws-maul-without-stun',true)
  assert(wrong.maul.stun<=0&&wrong.measure===0)
  assert(wrong.tones.some(tone=>Math.abs(tone.value-548.8)<1))
  await combo()
  const stunned=await capture('primero-then-segundo-stuns-maul',true)
  assert(stunned.maul.stun>2.8)
  assert(stunned.tones.some(tone=>Math.abs(tone.value-366.8)<1))
  await wait(()=>window.readAcceptanceState().maul.stun<=0)
  await go(5,0,true)
  await action()
  const closed=await capture('expired-combo-cannot-pull-the-latch',true)
  assert.equal(closed.measure,0)
  for(const [i,word] of ['uno','dos','tres'].entries()){
   await combo()
   await go(5,0)
   await action()
   const pulled=await capture('latch-pull-'+word,true)
   assert.equal(pulled.measure,i+1)
   assert(pulled.speech.some(cue=>cue.text===word))
   if(i<2){
    const faster=await rate('after-latch-pull-'+(i+1))
    assert(faster>previousRate+.16)
    previousRate=faster
   }
  }

  await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Huye'))
  await capture('letting-maul-catch-up-forces-recovery',true)
  const free=await speed('unburdened')
  await go(1.03,1)
  await keys.press('Space')
  await ticks(.23)
  await keys.press('Space')
  await ticks(.055)
  const double=await capture('empty-hands-allows-a-double-jump',true)
  assert(double.state.v>6.5&&double.state.y>1)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await action()
  await wait(()=>window.readAcceptanceState().state.art==='key')
  await capture('pesado-key-equipped',true)
  const carrying=await speed('carrying-pesado-key')
  assert(carrying<free*.76)
  await keys.press('Space')
  await ticks(.22)
  await keys.press('Space')
  await ticks(.06)
  const single=await capture('key-disables-a-second-jump',true)
  assert(single.state.v<3.2)
  await wait(()=>window.readAcceptanceState().state.y===0)

  await go(3.34,1)
  await action()
  const dropped=await capture('key-can-be-set-down-to-fight',true)
  assert(!dropped.state.art)
  await go(4.71,1)
  await wait(()=>{
   const v=window.readAcceptanceState()
   return v.maul.chase>v.state.x-.86&&v.maul.chase<v.state.x
  })
  const pursuer=await read()
  await action()
  const retreat=await capture('unburdened-action-knocks-maul-back',true)
  assert(retreat.maul.chase<pursuer.maul.chase-1.5)
  await go(8.8,1,true)
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.msg==='Falta la llave')}
  finally{await keys.up('d')}
  await capture('empty-handed-exit-stays-closed',true)
  for(let attempt=0;attempt<4;attempt++){
   await go(dropped.maul.key,1,true)
   if(Math.abs((await read()).state.x-dropped.maul.key)<.73)break
  }
  await action()
  await wait(()=>window.readAcceptanceState().state.art==='key')
  await capture('retrieving-the-same-key',true)
  await go(5.16,1)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await keys.press('Space')
  await go(9.14,1,true)
  const done=await capture('key-and-running-jumps-clear-chase',true)
  assert(!done.inChallenge)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
