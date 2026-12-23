const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(7,{mobile:true})
 const output=path.join(__dirname,'evidence','07.01-03-07-08-dust-'+build.slice(0,8))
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
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.07)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{
    const pos=window.readAcceptanceState().state.x
    return direction==='d'?pos>=x:pos<=x
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 try{
  await go(.57)
  await page.locator('[data-key=ArrowDown]').tap()
  await page.waitForTimeout(130)
  const tapped=await capture('short-tap-leaves-orange-tuft',true)
  assert.equal(tapped.state.coins,0)
  const box=await page.locator('[data-key=ArrowDown]').boundingBox()
  const cdp=await page.context().newCDPSession(page)
  const longPress=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
   x:box.x+box.width/2,y:box.y+box.height/2,id:1
  }]})
  const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await longPress()
  await wait(()=>window.readAcceptanceState().state.coins===2)
  await release()
  await capture('orange-tuft-yields-root',true)
  await longPress()
  await page.waitForTimeout(700)
  await release()
  assert.equal((await capture('root-pull-cannot-duplicate')).state.coins,2)
  await go(2.32)
  await wait(()=>Math.sin(window.readAcceptanceState().state.t*2)>.75)
  await capture('whiteout-with-left-air-cue',true)
  await go(1.16)
  await wait(()=>window.readAcceptanceState().state.score==='Polvo 0%')
  await capture('following-left-floor-sign-reaches-air',true)
  await wait(()=>Math.sin(window.readAcceptanceState().state.t*2)<.5)
  await capture('whiteout-clears',true)
  await go(2.35)
  await wait(()=>Number(window.readAcceptanceState().state.score.match(/\d+/)?.[0])>=79)
  const loaded=await capture('dust-builds-toward-sneeze')
  await wait(()=>window.readAcceptanceState().state.msg==='¡Achís!')
  const sneeze=await capture('sneeze-knocks-pilgrim-back',true)
  assert(sneeze.state.x<loaded.state.x-1)
  await wait(()=>parseInt(window.readAcceptanceState().state.score.match(/\d+/)[0],10)<25)
  const atAir=await capture('sneeze-recovers-by-air')
  assert(Number(atAir.state.score.match(/\d+/)[0])<25)
  await go(2.31)
  await wait(()=>parseInt(window.readAcceptanceState().state.score.match(/\d+/)[0],10)>=30)
  await go(1.3)
  await wait(()=>window.readAcceptanceState().state.score==='Polvo 0%')
  await capture('aire-resets-dust-meter-before-sneeze',true)

  await go(2)
  await longPress()
  await wait(()=>window.readAcceptanceState().state.art==='jug')
  await release()
  await capture('blue-tuft-yields-water',true)
  await page.locator('[data-key=ArrowDown]').tap()
  await wait(()=>window.readAcceptanceState().state.msg==='¡Agua!')
  const dispersed=await capture('water-disperses-dust-devil',true)
  assert(!dispersed.state.art)
  await wait(t=>{
   const state=window.readAcceptanceState().state
   return state.t>t+5.5&&Math.sin(state.t*2)<.5
  },dispersed.state.t)
  await capture('dust-devil-returns-after-five-seconds',true)

  await go(3.1)
  const unmarked=await read()
  await keys.press('s')
  await page.waitForTimeout(100)
  assert.equal((await capture('unmarked-barrel-does-not-reveal-switch',true)).state.coins,unmarked.state.coins)
  await go(4.05)
  const beforeSweep=await read()
  await keys.press('s')
  await page.waitForTimeout(100)
  const solid=await capture('sweeping-solid-floor-reveals-nothing',true)
  assert.equal(solid.state.coins,beforeSweep.state.coins)
  await go(5)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.msg==='Aire')
  const found=await capture('barre-reveals-hidden-switch',true)
  assert.equal(found.state.coins,solid.state.coins+1)
  await wait(()=>window.readAcceptanceState().state.score==='Polvo 0%')
  await page.waitForTimeout(1750)
  const beforeRepeat=await read()
  await keys.press('s')
  await page.waitForTimeout(100)
  assert.equal((await capture('revealed-switch-vents-dust-once',true)).state.coins,beforeRepeat.state.coins)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
