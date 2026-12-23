const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
;(async()=>{
 const {browser,page,read,errors,build}=await openChallenge(40,{mobile:true})
 const base=path.join(__dirname,'evidence','40-baseline-'+build.slice(0,8))
 const observations={}
 async function save(name){
  observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:base+'-'+name+'.png'})
 }
 try{
  await save('original-start')
  await page.keyboard.down('d')
  try{await page.waitForFunction(()=>window.readAcceptanceState().state.x>8.45)}
  finally{await page.keyboard.up('d')}
  await page.keyboard.press('s')
  await page.waitForFunction(()=>window.readAcceptanceState().state.room===1)
  await save('original-square-key-stamp')
 }catch(e){await save('last-frame').catch(()=>{});throw e}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
