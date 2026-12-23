const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(22,{mobile:true})
 const output=path.join(__dirname,'evidence','22-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:output+'-'+name+'.png'})
 }
 async function go(x){
  const axis=(await read()).state.x<x?'d':'a'
  await keys.down(axis)
  try{
   await wait(({x,axis})=>axis==='d'?window.readAcceptanceState().state.x>=x:window.readAcceptanceState().state.x<=x,{x,axis})
  }finally{await keys.up(axis)}
 }
 const press=()=>keys.press('s')
 const measure=n=>wait(n=>window.readAcceptanceState().measure===n,n)
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const msg=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 try{
  await go(3)
  await press()
  await wait(()=>window.readAcceptanceState().state.art==='rock')
  await go(4.05)
  await press()
  await msg('Usa la ligera')
  await capture('wrong-heavy-stone-leaves-first-wall-intact')
  await go(1.04)
  await press()
  await go(2.7)
  await press()
  await measure(1)
  await capture('light-stone-opens-thin-wall')
  await go(3)
  await press()
  await go(5.75)
  await press()
  await measure(2)
  await go(7.01)
  await press()
  await go(8.48)
  await keys.down('d')
  try{await msg('Deja la carga')}finally{await keys.up('d')}
  await capture('loaded-climb-refused')
  await go(7.0)
  await press()
  await go(8.85)
  await room(1)
  await capture('empty-handed-shaft-entry')
  await press()
  await msg('Antorcha recuperada')
  await capture('alternate-side-recovers-the-torch')
  await go(3.2)
  await room(2)
  await capture('walking-right-drops-directly-to-deep-route')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
