const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(24,{mobile:true})
 const output=path.join(__dirname,'evidence','24-baseline-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:16000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:output+'-'+name+'.png'})
 }
 try{
  await capture('initial-fair-shutter-and-purse')
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.score==='Calle difícil')
  await capture('optional-alley-reuses-the-fair-corridor')
  await wait(()=>window.readAcceptanceSpeech().some(cue=>cue.text.includes('¡Carro por la izquierda!')))
  await capture('alternating-cart-call-and-bell')
  await keys.down('d')
  try{
   for(let n=0;n<12;n++){
    const v=await read()
    if(v.state.room===1)break
    if(!v.state.y)await keys.press('Space')
    await wait(t=>{const v=window.readAcceptanceState();return v.state.room===1||v.state.t>=t},v.state.t+.55)
   }
  }finally{await keys.up('d')}
  await wait(()=>window.readAcceptanceState().state.room===1)
  await capture('difficult-route-awards-coins-but-reuses-main-exit')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
