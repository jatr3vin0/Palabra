const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const p=await browser.newPage({viewport:{width:390,height:744},hasTouch:true,isMobile:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.setContent(fs.readFileSync('Camino.html','utf8').replace('new URLSearchParams(location.search)',"new URLSearchParams('nivel=1')").replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`
 const requests=[]
 speechSynthesis.speak=u=>requests.push(u.text)
 window.feedTest=()=>Object.assign(bonus.s,{z:101.8,x:0,crumbs:2})
 window.progress=n=>{
 for(let j=0;j<n;j++){prev=performance.now()-260;frame(performance.now())}
 const s=game.s
 return {z:bonus?.s.z??s.z,active,hearts:s.lives,money:s.coins,requests,mute,heading:el('voice').innerText}
 };function frame(ms)`))
 const ticks=n=>p.evaluate(n=>progress(n),n)
 await p.tap('#start');await p.tap('#skipHelp')
 const opening=await ticks(12)
 assert(opening.z<.1)
 await p.tap('#audio');const quiet=await ticks(2)
 assert(quiet.mute)
 await p.tap('#voice');assert.deepEqual((await ticks(2)).requests,quiet.requests)
 await p.tap('#audio');assert.match((await ticks(1)).requests.at(-1),/banderas|balsa|corriente/)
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
  for(const sel of ['#jumpKey','#go','#pad [data-key=ArrowDown]','#pause','#voice']){
   const r=await p.locator(sel).boundingBox()
   assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width+.5&&r.y+r.height<=height+.5,sel+' '+JSON.stringify(r))
  }
 }
 await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pageshow'))})
 assert.equal((await ticks(6)).z,live.z)
 const cdp=await p.context().newCDPSession(p)
 const point=async(sel,id)=>{const r=await p.locator(sel).boundingBox();return {id,x:r.x+r.width/2,y:r.y+r.height/2}}
 const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 const forward=await point('#go',1),jump=await point('#jumpKey',2)
 await touch('touchStart',[forward])
 await touch('touchStart',[forward,jump])
 assert((await ticks(4)).z>live.z)
 await touch('touchEnd',[])
 await ticks(40)
 await p.evaluate(()=>{feedTest()})
 await p.keyboard.down('w')
 for(const index of [1,2]){
  await ticks(85)
  const pos=await ticks(3)
  assert.equal(pos.z,(await ticks(4)).z)
  assert.match(await p.innerText('#feed'),new RegExp(index+' / 2'))
  await p.tap('#feed',{timeout:2500});await ticks(1)
  assert(await p.isHidden('#feed'))
 }
 assert((await ticks(30)).z>114)
 await p.keyboard.up('w')
 assert.deepEqual(errors,[])
 console.log('Game 2 idle, low-frame-rate advance, mute/replay, focus, pause, rotation, visibility events passed')
 }finally{await browser.close()}
})()
