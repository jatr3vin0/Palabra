const assert=require('node:assert/strict')
const {writeFileSync}=require('node:fs')
const {openChallenge}=require('./browser.cjs')
const [opening]=require('../journeys/controls.json')

const extraObserver=`
Object.defineProperty(window,'runToBank',{value:steps=>{
 const road=controls()
 for(const [frames,axis,held] of steps){
  if(frames===0)road.jump()
  else if(frames<0)road.down()
  else for(let frame=0;frame<frames;frame++){
   road.step(1/120,axis,!!held)
   if(road.s.done||road.s.z>=120.8)return
  }
 }
}})
`

async function verify(hasShield){
 const armor=hasShield?{crossStoryComplete:true,help:{shield:1}}:undefined
 const {browser,page,read,errors,build}=await openChallenge(1,{mobile:true,armor,extraObserver})
 try{
  await page.evaluate(steps=>window.runToBank(steps),opening)
  const start=await read()
  assert(start.state.z>=120.8&&start.state.z<123)
  const cdp=await page.context().newCDPSession(page)
  async function point(selector,id){
   const b=await page.locator(selector).boundingBox()
   assert(b)
   return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const run=await point('#thumb',1)
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000})
  await touch('touchStart',[run])
  await wait(({lives,shield})=>{
   const g=window.readAcceptanceState().game
   return g.lives<lives||g.shield<shield
  },{lives:start.game.lives,shield:start.game.shield})
  const hit=await read()
  assert.equal(hit.game.lives,start.game.lives-(hasShield?0:1))
  assert.equal(hit.game.shield,start.game.shield-(hasShield?1:0))
  if(!hasShield){
   assert((await page.locator('#answerLoss').textContent()).includes('Golpe · −1 vida'))
   await page.screenshot({path:`acceptance/evidence/solid-bank-${build.slice(0,8)}.png`})
  }
  assert(!hit.objects.find(item=>item.z===124&&item.k==='bank').used)
  await wait(t=>window.readAcceptanceState().state.t>=t+.6,hit.state.t)
  const held=await read()
  assert.equal(held.game.lives,hit.game.lives)
  assert.equal(held.game.shield,hit.game.shield)
  await touch('touchEnd',[])
  const action=await point('[data-key=ArrowDown]',2)
  await touch('touchStart',[run,action])
  await wait(()=>window.readAcceptanceState().state.check===125)
  await touch('touchEnd',[])
  const cleared=await read()
  assert.equal(cleared.game.lives,hit.game.lives)
  assert(cleared.objects.find(item=>item.z===124&&item.k==='bank').used)
  assert.deepEqual(errors,[])
  return {build,begin:start.game.lives,afterImpact:hit.game.lives,remainingShield:hit.game.shield,boxCleared:true,checkpoint:cleared.state.check}
 }finally{await browser.close()}
}

;(async()=>{
 const normal=await verify(false)
 const protectedHit=await verify(true)
 writeFileSync(`acceptance/evidence/solid-bank-${normal.build.slice(0,8)}.json`,JSON.stringify({normal,protectedHit},null,2))
})().catch(error=>{console.error(error);process.exitCode=1})
