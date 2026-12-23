const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const p=await browser.newPage({viewport:{width:390,height:744},hasTouch:true,isMobile:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.setContent(fs.readFileSync('Camino.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`
 const requests=[]
 speechSynthesis.speak=u=>requests.push(u.text)
 window.progress=n=>{
 for(let j=0;j<n;j++){prev=performance.now()-260;frame(performance.now())}
 const s=game.s
 return {z:s.z,active,hearts:s.lives,money:s.coins,requests,mute,heading:el('voice').innerText}
 };function frame(ms)`))
 const ticks=n=>p.evaluate(n=>progress(n),n)
 await p.tap('#start');await p.tap('#skipHelp')
 const opening=await ticks(12)
 assert.equal(opening.z,0)
 await p.tap('#audio');const quiet=await ticks(2)
 assert(quiet.mute)
 await p.tap('#voice');assert.deepEqual((await ticks(2)).requests,quiet.requests)
 await p.tap('#audio');assert.match((await ticks(1)).requests.at(-1),/casa/)
 await p.keyboard.down('w');const live=await ticks(12);assert(live.z>0&&live.z<6)
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 assert.equal((await ticks(8)).z,live.z);await p.keyboard.up('w')
 await p.tap('#pause');let paused=await ticks(20)
 assert(!paused.active&&paused.z===live.z)
 await p.tap('#start');const back=await ticks(3)
 assert(back.active&&back.z===live.z)
 for(const [width,height] of [[744,360],[320,568],[390,744]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(60)
  const s=await ticks(3)
  assert.deepEqual([s.z,s.money,s.hearts],[live.z,live.money,live.hearts])
  for(const sel of ['#jumpKey','#thumb','#pad [data-key=ArrowDown]','#pause','#voice']){
   const r=await p.locator(sel).boundingBox()
   assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width+.5&&r.y+r.height<=height+.5,sel+' '+JSON.stringify(r))
  }
 }
 await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pageshow'))})
 assert.equal((await ticks(6)).z,live.z)
 assert.deepEqual(errors,[])
 console.log('Game 1 idle, low-frame-rate advance, mute/replay, focus, pause, rotation, visibility events passed')
 }finally{await browser.close()}
})()
