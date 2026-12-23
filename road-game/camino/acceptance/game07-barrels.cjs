const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function branch(heavy){
 const {browser,page,read,errors,build}=await openChallenge(7,{mobile:true})
 const output=path.join(__dirname,'evidence','07.04-'+(heavy?'lleno':'vacio')+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:13000})
 async function capture(name){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x){
  const initial=(await read()).state.x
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
  if(heavy){
   await go(2.09)
   await keys.press('Space')
   await go(3.59)
   await keys.press('s')
   await page.waitForTimeout(100)
   await capture('loaded-barrel-label')
  }
  await go(2.4)
  await wait(()=>window.readAcceptanceState().state.y===0)
  const start=await capture('before-roll')
  assert.equal(start.state.coins,0)
  await keys.down('d')
  try{
   await wait(t=>window.readAcceptanceState().state.t>=t,start.state.t+.34)
  }finally{await keys.up('d')}
  const roll=await capture('same-push-duration')
  await keys.down('d')
  try{
   if(heavy){
    await wait(()=>window.readAcceptanceState().state.msg==='¡Barril! +3')
    const crushed=await capture('rolling-barrel-crushes-devil')
    assert.equal(crushed.state.coins,3)
   }
   await wait(()=>window.readAcceptanceState().state.msg==='Rejilla tapada')
  }finally{await keys.up('d')}
  await capture('roll-plugs-vent')
  assert.deepEqual(errors,[])
  return roll.state.x-start.state.x
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
async function run(){
 const light=await branch(false)
 const heavy=await branch(true)
 assert(heavy<light-.2,{heavy,light})
 console.log({heavy,light})
}
run().catch(error=>{console.error(error);process.exitCode=1})
