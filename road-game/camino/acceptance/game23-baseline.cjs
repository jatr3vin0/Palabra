const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(23,{mobile:true})
 const output=path.join(__dirname,'evidence','23-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000})
 const act=()=>keys.press('s')
 async function ticks(dt){
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,t+dt)
 }
 async function capture(name){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:output+'-'+name+'.png'})
 }
 async function go(x){
  const start=(await read()).state
  const axis=start.x<x?'d':'a'
  await keys.down(axis)
  try{
   await wait(({x,axis,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(axis==='d'?s.x>=x:s.x<=x)
   },{x,axis,room:start.room})
  }finally{await keys.up(axis)}
 }
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const msg=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 try{
  for(let n=1;n<=3;n++){
   await act()
   await ticks(.12)
   await capture('load-bread-without-moving-'+n)
  }
  await room(1)
  await act()
  await wait(()=>window.readAcceptanceState().state.art==='ball')
  await go(5.11)
  await keys.press('Space')
  await act()
  await msg('¡Gol alto!')
  await capture('jump-shot-opens-ladder')
  await go(8.14)
  await room(2)
  await go(3.89)
  await act()
  await wait(()=>window.readAcceptanceState().state.art==='water')
  await capture('water-can-be-picked-before-bread')
  await keys.down('s')
  await go(7.96)
  await keys.up('s')
  await msg('agua · sin cadena')
  await capture('out-of-order-water-still-delivered')
  await go(1.01)
  await act()
  await keys.press('Space')
  await ticks(.09)
  await keys.press('Space')
  await msg('¡Derrame!')
  await capture('two-taps-create-a-spill')
  await act()
  await msg('Suelo limpio')
  await capture('cleared-spill-without-collecting-flour')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
