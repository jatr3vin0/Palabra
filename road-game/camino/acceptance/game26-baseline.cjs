const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(26,{mobile:true})
 const output=path.join(__dirname,'evidence','26-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:16000})
 const act=()=>keys.press('s')
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 async function capture(name){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:output+'-'+name+'.png'})
 }
 async function go(x){
  const s=(await read()).state
  const axis=s.x<x?'d':'a'
  await keys.down(axis)
  try{
   await wait(({x,axis})=>axis==='d'?window.readAcceptanceState().state.x>=x:window.readAcceptanceState().state.x<=x,{x,axis})
  }finally{await keys.up(axis)}
 }
 try{
  await act()
  await wait(()=>window.readAcceptanceState().state.art==='medicine')
  await go(8.02)
  await act()
  await room(1)
  await capture('medicine-takes-stairs-and-enters-guest-hall')
  await go(2.13)
  await act()
  await room(0)
  await capture('interior-action-unlocks-return')
  await wait(()=>Math.cos(window.readAcceptanceState().state.t*2)>.15)
  await act()
  await room(1)
  await capture('first-window-lands-at-left-side-of-guest-hall')
  await act()
  await room(0)
  await go(6.0)
  await wait(()=>Math.cos(window.readAcceptanceState().state.t*2)<-.5)
  await act()
  await room(1)
  await capture('second-window-lands-in-the-same-hall-at-a-different-spot')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
