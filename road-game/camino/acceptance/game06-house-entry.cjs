const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(6,{mobile:true})
 const output=path.join(__dirname,'evidence','06.01-05-08-entry-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:20000})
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
    const at=window.readAcceptanceState().state.x
    return direction==='d'?at>=x:at<=x
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 async function action(){
  const at=(await read()).state.t
  await page.locator('[data-key=ArrowDown]').tap()
  await wait(at=>{
   const state=window.readAcceptanceState().state
   return state.t>at+.025&&!state.action
  },at)
 }
 async function standAndMount(){
  await go(5.03)
  for(let attempt=0;attempt<10;attempt++){
   await keys.press('Space')
   try{
    await page.waitForFunction(()=>window.readAcceptanceState().state.y>1.67,null,{timeout:1050})
    return
   }catch(error){
    if((await read()).state.room!==0)throw error
   }
  }
  throw Error('Bird did not carry the pilgrim')
 }
 try{
  await capture('empty-pressure-plate',true)
  await page.waitForTimeout(450)
  await capture('empty-plate-platform-still',true)
  await go(1.67)
  await keys.press('Space')
  await go(5)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await capture('player-weight-moves-platform',true)
  await keys.press('Space')
  await page.waitForTimeout(850)
  const dropped=await capture('unweighted-bird-does-not-lift',true)
  assert.equal(dropped.state.room,0)
  await go(1)
  await go(4.45)
  await capture('crate-weights-plate',true)
  await standAndMount()
  await wait(()=>window.readAcceptanceState().state.x<4.75)
  await action()
  const lower=await capture('baja-returns-to-lower-floor',true)
  assert.equal(lower.state.room,0)
  assert.equal(lower.state.y,0)

  await standAndMount()
  await wait(()=>window.readAcceptanceState().state.x>6.42)
  await action()
  await wait(()=>window.readAcceptanceState().state.room===1)
  await capture('sube-routes-to-upper-floor',true)
  await action()
  const long=await capture('long-fuse-while-carrying',true)
  assert(long.state.art==='fire' && /Mecha [45]/.test(long.state.score))
  await go(6.4)
  const beforeMiss=await read()
  await action()
  const wasted=await capture('wrong-wall-uses-bomb',true)
  assert.equal(wasted.state.room,1)
  assert.equal(wasted.state.art,'')
  assert.equal(wasted.game.lives,beforeMiss.game.lives)
  await go(3)
  await action()
  const short=await capture('short-fuse-while-carrying')
  assert(short.state.art==='fire' && /Mecha [12]/.test(short.state.score))
  await wait(()=>window.readAcceptanceState().state.msg.includes('acabó la mecha'))
  const burst=await capture('short-fuse-expires-in-hand',true)
  assert(!burst.state.art&&burst.state.x===1)

  await go(1)
  await action()
  await go(5)
  const beforeSecret=await capture('draft-marks-secret-wall',true)
  await action()
  const secret=await capture('secret-wall-reveals-life',true)
  assert.equal(secret.game.lives,beforeSecret.game.lives+1)
  await go(1)
  await action()
  await go(5)
  await action()
  const once=await capture('secret-wall-does-not-pay-again')
  assert.equal(once.game.lives,secret.game.lives)
  await go(1)
  await action()
  await go(8)
  await action()
  await wait(()=>window.readAcceptanceState().state.room===2)

  const doors=await capture('three-key-budget',true)
  assert(doors.state.score.startsWith('3 '))
  await go(2)
  await action()
  const treasure=await capture('tesoro-spends-one-key',true)
  assert(treasure.state.score.startsWith('2 '))
  assert.equal(treasure.state.coins,doors.state.coins+5)
  await go(3.4)
  await action()
  const reserved=await capture('optional-second-door-does-not-consume-reserved-key',true)
  assert(reserved.state.score.startsWith('2 '))
  await go(8.3)
  await keys.down('d')
  await page.waitForTimeout(280)
  await keys.up('d')
  await action()
  const locked=await capture('exit-stays-locked-until-rescue',true)
  assert.equal(locked.state.room,2)
  assert(locked.state.x>=8.28&&locked.state.x<=8.35)
  assert.equal(locked.state.score.slice(0,1),'2')

  await go(5)
  const box=await page.locator('[data-key=ArrowDown]').boundingBox()
  const cdp=await page.context().newCDPSession(page)
  const hold=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
   x:box.x+box.width/2,y:box.y+box.height/2,id:1
  }]})
  const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await hold()
  await page.waitForTimeout(700)
  const interrupted=await capture('ceiling-lowers-during-partial-hold',true)
  assert(interrupted.state.score.includes('Rescate'))
  await release()
  await page.waitForTimeout(160)
  const reset=await capture('releasing-lever-resets-rescue',true)
  assert(reset.state.score.includes('0 %'))
  await hold()
  await wait(()=>window.readAcceptanceState().state.tip.includes('Abre la salida'))
  await release()
  await capture('uninterrupted-hold-frees-musician',true)
  await go(9)
  await action()
  await wait(()=>window.readAcceptanceState().state.room===3)
  const freed=await capture('reserved-key-opens-exit',true)
  assert(freed.state.score.startsWith('0 '))
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
