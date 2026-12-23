const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(25,{mobile:true})
 const output=path.join(__dirname,'evidence','25-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:16000})
 const act=()=>keys.press('s')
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
 const msg=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 try{
  await capture('initial-verdict-countdown')
  await act()
  await msg('Apelación')
  await capture('appeal-adds-time-and-brings-guard')
  await go(5.95)
  await act()
  await msg('¡Testigo falso!')
  await capture('false-witness-costs-a-life')
  for(let i=0;i<5;i++){
   const start=await read()
   if(start.state.room===1)break
   await go(2.76)
   await act()
   await go(8.6)
   const t=(await read()).state.t
   await wait(t=>{const v=window.readAcceptanceState();return v.state.room===1||v.state.t>t},t+2.2)
  }
  await wait(()=>window.readAcceptanceState().state.room===1)
  await go(3.02)
  await act()
  await wait(()=>window.readAcceptanceSpeech().some(s=>s.text==='Inocente'))
  await capture('single-action-at-book-advances-evidence-without-aim')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
