const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(10,{mobile:true})
 const output=path.join(__dirname,'evidence','10.03-04-motion-'+build.slice(0,8))
 const keys=page.keyboard
 const observations={}
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})
 async function capture(name){
  const view=await read()
  observations[name]=view
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  return view
 }
 async function go(x){
  const now=(await read()).state.x
  if(Math.abs(now-x)<.045)return
  const direction=now<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{const pos=window.readAcceptanceState().state.x;return direction==='d'?pos>=x:pos<=x},{x,direction})
  }finally{await keys.up(direction)}
 }
 async function compare(name,direction){
  await keys.down(direction)
  try{
   const start=await capture(name+'-start')
   await wait(t=>window.readAcceptanceState().state.t>=t,start.state.t+.23)
   const end=await capture(name+'-end')
   return {start,end}
  }finally{await keys.up(direction)}
 }
 try{
  await go(1.31)
  const single=await compare('normal-swim','d')
  await go(1.31)
  await page.locator('[data-key=Space]').tap()
  await page.waitForTimeout(100)
  await page.locator('[data-key=Space]').tap()
  const rhythm=await compare('two-tap-rhythm-swim','d')
  const time=({start,end})=>end.state.t-start.state.t
  const speed=run=>(run.end.state.x-run.start.state.x)/time(run)
  assert(speed(rhythm)>speed(single)+.75)

  await go(2.95)
  await wait(()=>window.readAcceptanceState().breath>=8.99)
  await go(4.62)
  const upstream=await compare('against-current','d')
  await page.screenshot({path:output+'-against-current.png'})
  await go(2.95)
  await wait(()=>window.readAcceptanceState().breath>=8.99)
  await go(4.62)
  const downstream=await compare('with-current','a')
  await page.screenshot({path:output+'-with-current.png'})
  const usage=run=>(run.start.breath-run.end.breath)/time(run)
  assert(Math.abs(upstream.start.breath-downstream.start.breath)<.19)
  assert(usage(upstream)>usage(downstream)*1.42)
  assert(Math.abs(speed(downstream))>speed(upstream)*1.62)
  console.log({stroke:speed(rhythm),single:speed(single),upstream:usage(upstream),downstream:usage(downstream)})
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
