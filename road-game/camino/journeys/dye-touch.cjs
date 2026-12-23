const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const html=fs.readFileSync('Camino.html','utf8')
 for(const viewport of [{width:360,height:668},{width:740,height:360}]){
 const p=await b.newPage({viewport,hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel=0&reto=1&rojo=1")').replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`window.tick=n=>{for(let i=0;i<n;i++){prev=performance.now()-75;readUntil=0;frame(performance.now())}
 const {x,z,y,deaths,spin,gold,waiting,feathers}=controls().s;return {feathers,gold,waiting,x,z,y,deaths,spin,thumbId,lane,active}}
 function frame(ms)`))
 const tick=n=>p.evaluate(n=>tick(n),n)
 await p.locator('#start').tap()
 await p.locator('#skipHelp').tap()
 await tick(3)
 const cdp=await p.context().newCDPSession(p)
 const send=async(type,...touchPoints)=>{await cdp.send("Input.dispatchTouchEvent",{type,touchPoints});await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))}
 const pos=async(q,id)=>{const r=await p.locator(q).boundingBox();assert(r&&r.y+r.height<=viewport.height);return {x:r.x+r.width/2,y:r.y+r.height/2,id}}
 const [left,run,right,jump,spin]=await Promise.all(['#thumb span:first-child','#thumb span:nth-child(2)','#thumb span:last-child','#jumpKey','#pad [data-key=ArrowDown]'].map((q,i)=>pos(q,i<3?1:2)))
 assert(left.x<run.x&&run.x<right.x&&right.x<jump.x&&jump.x<spin.x)
 await send('touchStart',run)
 let s=await tick(55)
 assert(s.z>94&&s.gold===0)
 await send('touchEnd')
 assert.equal((await tick(5)).z,s.z)
 if(viewport.width>500){
  // Deliberate wrong lane. Releasing and holding Run must rescue a stalled player.
  await send('touchStart',left)
  s=await tick(40)
  assert(s.waiting&&s.gold===0)
  await send('touchMove',run)
 }else await send('touchStart',run)
 for(let count=0;count<130&&s.gold<7;count++)s=await tick(1)
 assert(s.z>=117&&!s.waiting,JSON.stringify(s))
 assert.equal(s.gold,7) // Six for the sheets and one for the center feather.
 assert.equal(s.feathers,1)
 assert.equal(s.deaths,0)
 console.log(viewport,s)
 await p.close()
 }
 }finally{await b.close()}
})()
