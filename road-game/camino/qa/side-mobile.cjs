const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const num=Number(process.argv[2])
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const p=await browser.newPage({viewport:{width:390,height:744},hasTouch:true,isMobile:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.setContent(fs.readFileSync('Camino.html','utf8').replace('new URLSearchParams(location.search)',"new URLSearchParams('nivel="+(num-1)+"')").replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`
 const requests=[]
 speechSynthesis.speak=u=>requests.push(u.text)

 window.progress=n=>{
 for(let j=0;j<n;j++){prev=performance.now()-260;frame(performance.now())}
 const s=bonus?.s||game.s
 return {vx:s.vx,t:s.clock??s.t,keys:keys.size,thumb:thumbId,z:s.x,y:s.y,word:bonus?.tip?.toLowerCase()||game.task()[0],active,hearts:game.s.lives,money:s.coins,requests,mute,heading:el('voice').innerText}
 };function frame(ms)`))
 const ticks=n=>p.evaluate(n=>progress(n),n)
 await p.tap('#start');await p.tap('#skipHelp')
 const opening=await ticks(12)
 assert(opening.active)
 await p.tap('#audio');const quiet=await ticks(2)
 assert(quiet.mute)
 await p.tap('#voice');assert.deepEqual((await ticks(2)).requests,quiet.requests)
 await p.tap('#audio');assert((await ticks(1)).requests.at(-1).toLowerCase().includes(opening.word))
 await p.keyboard.down('d');const live=await ticks(4);assert(live.z>opening.z)
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 Object.assign(live,await ticks(12));await p.keyboard.up('d')
 await p.tap('#pause');let paused=await ticks(20)
 assert(!paused.active&&paused.z===live.z)
 await p.tap('#start');const back=await ticks(3)
 function released(a){
  if(num===32){assert.equal(a.keys,0);assert.equal(a.thumb,-1);let v=live.vx,x=live.z;for(let t=live.t+1/120;t<=a.t+.001;t+=1/120){v*=1-1.6/120;x+=v/120}assert(Math.abs(x-a.z)<.001);return}
  if(num!==29)return assert.equal(a.z,live.z)
  assert.equal(a.keys,0);assert.equal(a.thumb,-1)
  let z=live.z;for(let t=live.t+1/120;t<=a.t+.001;t+=1/120)z=Math.max(.4,z+.52*Math.sin(t)/120)
  assert(Math.abs(z-a.z)<.001,JSON.stringify([live,a,z]))
 }
 assert(back.active);released(back)
 for(const [width,height] of [[744,360],[320,568],[390,744]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(60)
  const s=await ticks(3)
  released(s);assert.deepEqual([s.money,s.hearts],[live.money,live.hearts])
  for(const sel of ['#pad [data-key=ArrowDown]','#pause','#voice']){
   const r=await p.locator(sel).boundingBox()
   assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width+.5&&r.y+r.height<=height+.5,sel+' '+JSON.stringify(r))
  }
 }
 await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pageshow'))})
 released(await ticks(6))
 const cdp=await p.context().newCDPSession(p)
 const point=async(sel,id)=>{const r=await p.locator(sel).boundingBox();return {id,x:r.x+r.width/2,y:r.y+r.height/2}}
 const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 const forward={x:340,y:430,id:1},jump={x:65,y:390,id:2}
 await touch('touchStart',[forward])
 await p.waitForTimeout(170);await ticks(4);await touch('touchStart',[forward,jump]);await touch('touchEnd',[])
 const played=await ticks(4);assert(played.z>live.z&&played.y>0,JSON.stringify(played))
 await ticks(20)
 assert.deepEqual(errors,[])
 console.log(num,'touch and orientation passed')
 }finally{await browser.close()}
})()
