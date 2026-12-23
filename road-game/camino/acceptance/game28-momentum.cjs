const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const mode=process.argv[2]
assert(['ride','lean','neutral','slush','ice','fast-brake','slow-brake','wind-brake'].includes(mode))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(28,{mobile:true})
 const base=path.join(__dirname,'evidence','28-momentum-'+mode+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 const at=x=>wait(x=>window.readAcceptanceState().state.x>=x,x)
 const when=t=>wait(t=>window.readAcceptanceState().state.t>=t,t)
 async function hold(key,fn){
  await keys.down(key)
  try{return await fn()}finally{await keys.up(key)}
 }
 async function capture(name,picture=false){
  const v=observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,mode,observations,errors},null,2))
  if(picture)await page.screenshot({path:base+'-'+name+'.png'})
  return v
 }
 try{
  if(['ride','lean','neutral'].includes(mode)){
   await hold('s',async()=>{
    await hold('d',()=>at(2.24))
    await when(4.16)
    const cue=await capture('flag-warns-before-gust',true)
    assert(cue.salt.upcoming===1&&cue.salt.wind===0)
    await when(5.01)
   })
   const start=await capture('gust-start-matched-position',true)
   assert(start.salt.wind===1&&start.state.x>2.16&&start.state.x<2.48&&Math.abs(start.state.vx)<.58)
   const finish=()=>when(start.state.t+.29)
   if(mode==='ride')await hold('d',finish)
   else if(mode==='lean')await hold('a',finish)
   else await finish()
   const result=await capture('matched-end-position',true)
   if(mode==='ride')assert(result.state.x>start.state.x+.29)
   if(mode==='lean')assert(result.state.x<start.state.x-.035)
   if(mode==='neutral')assert(result.state.x>start.state.x+.026)
  }else if(mode==='slush'||mode==='ice'){
   const slush=mode==='slush'
   await hold('s',async()=>{await hold('d',()=>at(slush?5.11:6.49)); await when(8.38)})
   await hold('d',()=>wait(()=>window.readAcceptanceState().state.vx>=2.22))
   const speed=await capture('matched-starting-speed-in-'+mode,true)
   assert.equal(speed.salt.onSurface,slush?'agarra':'resbala')
   await when(speed.state.t+.28)
   const result=await capture('release-across-'+mode,true)
   assert.equal(result.salt.onSurface,speed.salt.onSurface)
   assert(speed.salt.wind===0&&result.salt.wind===0)
  }else{
   await hold('s',async()=>{await hold('d',()=>at(5.05));await when(mode==='wind-brake'?9.83:8.35)})
   const fast=mode!=='slow-brake'
   await hold('d',()=>wait(fast=>window.readAcceptanceState().state.vx>=(fast?2.75:1.7),fast))
   await hold('s',async()=>{
    const start=await capture('brake-applied',true)
    await when(start.state.t+.24)
    const sample=await capture('matched-early-braking-window')
    assert.equal(sample.salt.onSurface,start.salt.onSurface)
    assert.equal(start.salt.wind,mode==='wind-brake'?1:0)
    await wait(()=>{const v=window.readAcceptanceState();return v.state.room===1||Math.abs(v.state.vx)<.28})
    const end=await capture('distance-until-cart-stops',true)
    assert(end.salt.brakeDistance>.09)
    if(mode!=='wind-brake')assert.equal(end.salt.onSurface,start.salt.onSurface)
   })
  }
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
