// Exercise the live touch pad, with no solution tape or steering assist.
const fs=require('node:fs'), assert=require('node:assert/strict')
const {OUT,QUEST_URL,BROWSER='chromium'}=process.env
const sides=[3,4,6,7,8,9,10,11,13,14,15,16,17,19,22,23,25,26,29,31,32,33,34,37,40]
async function test(p,k,o){
 await require('./road-start.cjs')(p,k)
 await p.addInitScript(()=>{
  let t=1000,q=[],id=0
  performance.now=()=>t
  requestAnimationFrame=fn=>{q.push([++id,fn]);return id}
  cancelAnimationFrame=n=>{q=q.filter(([j])=>n!==j)}
  window.advance=n=>{
   const {run}=__path,{s}=run.debug()
   for(let j=0;j<n;j++){t+=50;const a=q;q=[];for(const [,fn] of a)fn(t)}
   const {heroY,heroX,heroK,picking,press,word}=run.state()
   return {screenX:s.origin?.u*innerWidth,floor:s.origin?.v*innerHeight+.9*heroK/(.014*s.body),x:s.x,y:s.y,hint:!!s.stuck,ground:s.ground,heroX,heroY,press,picking,word,play:run.debug().playTime()}
  }
  HTMLMediaElement.prototype.play=()=>Promise.resolve()
 })
 await p.goto(QUEST_URL||'http://127.0.0.1:8150/')
 await p.waitForFunction(()=>window.__quest,null,{polling:50})
 await p.evaluate(k=>{window.__pathSeed=7;__quest.closeAll();__quest.path(k)},k)
 await p.waitForFunction(()=>window.__path?.run,null,{polling:50})
 const step=n=>p.evaluate(n=>advance(n),n)
 const photo=async label=>{if(OUT&&k===3)await p.screenshot({path:OUT+'/'+o+label+'.png'})}
 await p.evaluate(()=>{__path.link.config.host.speak=(es,how,done)=>done?.()})
 const start=await step(1)
 await p.waitForTimeout(180)
 await p.mouse.move(o==='p'?295:540,190)
 await p.mouse.down()
 const early=await step(65)
 await p.mouse.up()
 assert.equal(early.x,start.x,'resting finger moved hero')
 await photo('early')
 const late=await step(75)
 if(process.env.OBJECTIVES){
  assert.match(late.press,/left|right|up|down|hold/,'no guidance after a stall')
  if(OUT)await p.screenshot({path:OUT+'/'+(k+1)+o+'.jpg',quality:87})
 }
 await photo('late')
 const press=async name=>{
  const r=await p.locator('[aria-label="'+name+'"]').boundingBox()
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
  await p.mouse.down()
 }
 await press('Derecha')
 const walk=await step(7)
 await p.mouse.up()
 const stop=await step(2),rest=await step(16)
 await press('Izquierda')
 const back=await step(7)
 await p.mouse.up()
 await press('Derecha')
 await step(3)
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 const interrupted=await step(2)
 const end=await step(12)
 await p.mouse.up()
 assert.equal(end.x,interrupted.x,'interrupted gesture kept walking')
 if(k===3){
  // Hold left across a scheduled question, including a jump at the
  // deadline. A fresh press must be required for each successive choice.
  await step(Math.floor((17.55-end.play)*20))
  await press('Saltar')
  const leap=await step(3)
  await p.mouse.up()
  await press('Izquierda')
  const air=await step(4)
  assert(!leap.ground&&!air.picking,'interrupted jump')
  const first=await step(95)
  await photo('choice')
  console.log(o,start.x,late.x,first.heroY,first.floor,first.word)
  assert(first.picking&&first.ground&&!first.hint)
  assert.equal(await p.evaluate(()=>__path.run.debug().s.flight.start),0,'walk answered sign')
  await p.mouse.up()
  await step(2)
  await press('Derecha')
  const next=await step(112)
  assert(next.picking&&next.word!==first.word,'held choice answered twice')
  assert.equal(await p.evaluate(()=>__path.run.debug().s.flight.start),0)
  await p.mouse.up()
  await step(2)
  await press('Derecha')
  const after=await step(100)
  assert(!after.picking&&after.x===first.x,'answer walked into next area')
  await p.mouse.up()
  assert(Math.abs(first.heroY-first.floor)<2 && Math.abs(first.heroX-first.screenX)<2,'floated')
 }
 assert.equal(late.x,start.x,'automatic walk')
 assert(!early.hint&&!/left|right/.test(early.press)&&late.hint,'hint timing')
 assert(walk.x>late.x&&!walk.hint,'walk')
 assert.equal(rest.x,stop.x,'slid after release')
 assert(back.x<rest.x&&!back.hint,'reverse')
}
;(async()=>{
 const b=await require('playwright')[BROWSER].launch()
 let count=0
 try{
  for(const o of ['p','l'])for(const n of process.argv.length>2?process.argv.slice(2).map(Number):sides){
   const p=await b.newPage({viewport:o==='p'?{width:393,height:650}:{width:741,height:323},hasTouch:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   try{await test(p,n-1,o);assert.deepEqual(errors,[]);count++}
   catch(e){console.error(n,o,e.message);process.exitCode=1}
   finally{await p.close()}
  }
 }finally{await b.close();console.log(BROWSER,count,'passed')}
})()
