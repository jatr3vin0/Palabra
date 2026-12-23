const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(14,{mobile:true})
 const output=path.join(__dirname,'evidence','14.01-06-10-anchors-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:16000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ticks(amount){
  const start=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,start+amount)
 }
 async function go(x,room){
  const current=(await read()).state.x
  if(Math.abs(current-x)<.065)return
  const direction=current<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function grip(fn){
  await keys.down('s')
  try{await fn()}finally{await keys.up('s')}
 }
 try{
   await grip(()=>go(7.98,0))
   await ticks(1.06)
   await keys.press('Space')
   await go(9.6,0)
   await wait(()=>window.readAcceptanceState().state.room===1)

   await go(2.32,1)
   const loose=await capture('unheld-current-before-drift')
   await ticks(.32)
   const pushed=await capture('current-pushes-pilgrim-left',true)
   assert(loose.state.x-pushed.state.x>.47)
   await go(2.21,1)
   await grip(async()=>{
    const start=await capture('grab-raiz-to-brace')
    await ticks(.37)
    const held=await capture('root-stops-current-motion',true)
    assert(Math.abs(held.state.x-start.state.x)<.08)
   })
   const unheld=await capture('release-raiz')
   await ticks(.28)
   const moved=await capture('released-root-restores-drift',true)
   assert(moved.state.x<unheld.state.x-.42)

   async function readyForFallingAcorn(){
    await go(4.05,1)
    await ticks(.34)
    await wait(()=>{
     const h=4-window.readAcceptanceState().state.a*2%5
     return h<=1.75&&h>=1.53
    })
    await go(4.47,1)
   }
   await grip(async()=>{
    await readyForFallingAcorn()
    await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Bellota! Caíste'))
   })
   const acornHit=await capture('missing-acorn-rebounds-to-lower-level',true)
   assert(acornHit.state.x<3.3&&acornHit.state.y<-.45)
   await grip(readyForFallingAcorn)
   const pad=await page.locator('[data-key=ArrowDown]').boundingBox()
   const touch=await page.context().newCDPSession(page)
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pad.x+pad.width/2,y:pad.y+pad.height/2,id:1}]})
   try{await wait(()=>window.readAcceptanceState().state.art==='acorn')}
   finally{await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   const caught=await capture('timed-touch-action-catches-acorn',true)
   assert(caught.state.coins>=acornHit.state.coins+3)
   await grip(()=>go(6.92,1))
   await keys.press('s')
   await wait(()=>window.readAcceptanceState().state.room===2)
   await capture('thrown-acorn-opens-next-section',true)

   await grip(async()=>{
    await wait(()=>window.readAcceptanceState().state.y>=2.95)
    await capture('climbing-reduces-fuerza',true)
    await wait(()=>window.readAcceptanceState().state.msg.startsWith('Sin fuerza'))
   })
   await capture('grip-depletion-causes-a-drop',true)
   await grip(()=>wait(()=>window.readAcceptanceState().state.y>=1.14))
   const beforeRest=await capture('reach-rest-ledge-with-partial-grip',true)
   await wait(()=>window.readAcceptanceState().state.score==='Fuerza 3.0')
   const rested=await capture('resting-on-ledge-refills-fuerza',true)
   assert(Math.abs(rested.state.y-beforeRest.state.y)<.17)
   await grip(()=>wait(()=>window.readAcceptanceState().state.y>=1.76))
   await wait(()=>{
    const s=window.readAcceptanceState().state
    return !s.held&&Math.sin(s.t*4)>.79&&Math.cos(s.t*4)>.25
   })
   const gustStart=await capture('snore-gust-start')
   await ticks(.12)
   const gustEnd=await capture('ronca-pushes-sideways-without-steering',true)
   assert(gustStart.state.x-gustEnd.state.x>.12)
   assert(gustEnd.buffers.some(buffer=>Math.abs(buffer.duration-.31)<.002))
   await wait(()=>Math.sin(window.readAcceptanceState().state.t*4)>.88)
   await keys.press('Space')
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Ronca'))
   const short=await capture('ronca-and-viento-left-mean-short-anchor',true)
   await keys.press('Space')
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Muy pronto'))
   await capture('early-release-loses-distance',true)
   await wait(()=>Math.sin(window.readAcceptanceState().state.t*4)<.12)
   await keys.press('Space')
   await wait(()=>window.readAcceptanceState().state.tip.includes('balanceo'))
   const long=await capture('quiet-right-viento-anchor',true)
   assert(short.sleeper.anchor===4&&long.sleeper.anchor===5)
   await wait(()=>window.readAcceptanceState().state.x>5.39)
   const release=await capture('suelta-on-outward-swing',true)
   assert(release.state.y>1.5)
   await keys.press('Space')
   await keys.down('d')
   try{await wait(()=>!window.readAcceptanceState().inChallenge)}
   finally{await keys.up('d')}
   await capture('timed-swing-reaches-landing',true)
   assert.deepEqual(errors,[])
 }catch(error){
   await capture('last-frame',true).catch(()=>{})
   throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
