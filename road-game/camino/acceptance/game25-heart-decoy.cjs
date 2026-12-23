const {openChallenge}=require('./browser.cjs')
const assert=require('node:assert/strict')
const {writeFileSync}=require('node:fs')

async function tryDecoy(shield){
 const armor=shield?{crossStoryComplete:true,help:{shield:1}}:undefined
 const {browser,page,read,build,errors}=await openChallenge(25,{mobile:true,armor})
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 try{
  await wait(()=>{const phase=window.readAcceptanceState().state.a%3.4;return phase>=2.23&&phase<2.39})
  await page.keyboard.press('Space')
  await wait(()=>{const phase=window.readAcceptanceState().state.a%3.4;return phase>=2.79&&phase<3.03})
  await page.keyboard.down('d')
  try{await wait(()=>window.readAcceptanceState().state.x>=5.76)}
  finally{await page.keyboard.up('d')}
  const before=await read()
  assert.equal(before.game.lives,3)
  assert.equal(before.court.guardCount,0)
  await page.keyboard.press('s')
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Testigo falso!'))
  const after=await read()
  assert.equal(after.game.lives,shield?3:2)
  assert.equal(after.game.shield,0)
  if(!shield)assert(after.state.x<1.3)
  assert.deepEqual(errors,[])
  await page.screenshot({path:`acceptance/evidence/25-decoy-${build.slice(0,8)}-${shield?'shield':'loss'}.png`})
  return {build,before:{x:before.state.x,lives:before.game.lives,shield:before.game.shield},
   after:{x:after.state.x,lives:after.game.lives,shield:after.game.shield}}
 }finally{await browser.close()}
}

;(async()=>{
 const unprotected=await tryDecoy(false)
 const protectedHit=await tryDecoy(true)
 writeFileSync(`acceptance/evidence/25-decoy-${unprotected.build.slice(0,8)}.json`,JSON.stringify({unprotected,protectedHit},null,2))
})().catch(error=>{console.error(error);process.exitCode=1})
