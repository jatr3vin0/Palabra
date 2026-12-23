const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(7,{mobile:true})
 const output=path.join(__dirname,'evidence','07.04-06-09-10-beams-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.08)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{
    const pos=window.readAcceptanceState().state.x
    return direction==='d'?pos>=x:pos<=x
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 async function rightInto(room){
  await keys.down('d')
  try{await wait(room=>window.readAcceptanceState().state.room===room,room)}
  finally{await keys.up('d')}
 }
 async function act(){
  await keys.press('s')
  await page.waitForTimeout(65)
 }
 async function runFor(direction,amount){
  const t=(await read()).state.t
  await keys.down(direction)
  try{await wait(t=>window.readAcceptanceState().state.t>=t,t+amount)}
  finally{await keys.up(direction)}
 }
 try{
  await keys.press('Space')
  await wait(()=>window.readAcceptanceState().state.y>1.3)
  const plain=await capture('ordinary-jump-below-coin-beam',true)
  assert(plain.state.y<1.8)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await go(2.21)
  await keys.press('Space')
  await go(2.95)
  await wait(()=>window.readAcceptanceState().state.v>9)
  await capture('barrel-rebound',true)
  await go(3.48)
  await wait(()=>window.readAcceptanceState().state.msg==='S')
  await capture('rebound-reaches-first-letter',true)
  for(const [x,label] of [[4.78,'SU'],[6.08,'SUB'],[7.35,'SUBE']]){
   await go(x)
   await wait(label=>window.readAcceptanceState().state.msg===label,label)
   await capture('coins-spell-'+label,true)
  }
  await go(8.65)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await go(5)
  await act()
  await wait(()=>window.readAcceptanceState().state.msg==='Aire')
  const ground=await capture('switch-activates-after-return',true)
  assert(ground.state.coins>=9)
  await go(2.4)
  const beforePush=await capture('empty-barrel-approach',true)
  await runFor('d',.34)
  const pushed=await capture('empty-barrel-after-push',true)
  assert(pushed.state.x>beforePush.state.x+.8)
  await rightInto(1)
  await capture('blocked-vent-opens-candle-room',true)

  await act()
  await wait(()=>window.readAcceptanceState().state.art==='candle')
  await capture('brazier-lights-the-vela',true)
  await runFor('d',.4)
  await wait(()=>!window.readAcceptanceState().state.art)
  const snuffed=await capture('running-snuffs-candle',true)
  assert(snuffed.state.msg.includes('Se apagó'))
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.msg.includes('viento te tiró'))}
  finally{await keys.up('d')}
  const blown=await capture('uncrouched-beam-wind-forces-recovery',true)
  assert(blown.state.x<1.5)
  await go(1)
  const actionPad=await page.locator('[data-key=ArrowDown]').boundingBox()
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
   {x:actionPad.x+actionPad.width/2,y:actionPad.y+actionPad.height/2,id:1},
   {x:327,y:454,id:2}
  ]})
  try{
   await wait(()=>window.readAcceptanceState().state.art==='candle')
   await capture('return-to-brazier-relights-vela',true)
   await wait(()=>window.readAcceptanceState().state.x>=4)
   const safe=await capture('crouch-stabilizes-wind-with-flame',true)
   assert.equal(safe.state.art,'candle')
   assert(safe.state.scale<1)
   await wait(()=>window.readAcceptanceState().state.room===2)
  }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  const start=await capture('reverse-escape-countdown-starts',true)
  assert(start.state.score.includes('15 s'))
  await wait(()=>window.readAcceptanceState().state.score.includes('7 s'))
  await capture('fire-and-smoke-build-before-expiration',true)
  await wait(()=>window.readAcceptanceState().state.msg.includes('¡Humo!'))
  const failure=await capture('smoke-timeout-recovers-at-escape-start',true)
  assert(failure.state.x>=8.9)
  await keys.down('s')
  try{
   for(const [index,x] of [7,5,3].entries()){
    await go(x+.83)
    await wait(()=>window.readAcceptanceState().state.y===0)
    await keys.press('Space')
    await go(x)
    await wait(n=>window.readAcceptanceState().measure===n,index+1)
    await capture('escape-letter-'+'SAL'[index],true)
   }
   await keys.down('a')
   try{await wait(()=>!window.readAcceptanceState().inChallenge)}
   finally{await keys.up('a')}
  }finally{await keys.up('s')}
  await capture('reverse-escape-finishes',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
