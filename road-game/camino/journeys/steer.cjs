const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const html=fs.readFileSync('Camino.html','utf8')
 for(const viewport of [{width:360,height:668},{width:740,height:360}]){
 const p=await b.newPage({viewport,hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel=0&reto=1")').replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`window.tick=n=>{for(let i=0;i<n;i++){prev=performance.now()-75;readUntil=0;frame(performance.now())}
 const {x,z,y,deaths,spin}=controls().s;return {x,z,y,deaths,spin,thumbId,lane,active}}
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
 let s=await tick(3);assert(s.z>.25&&s.active)
 await send('touchMove',left)
 s=await tick(13);assert(s.x< -1.4,JSON.stringify(s))
 await send('touchStart',left,jump)
 s=await tick(2);assert(s.y>.1&&s.thumbId!==-1,JSON.stringify(s))
 await send('touchEnd',jump)
 await send('touchMove',right)
 s=await tick(21);assert(s.x>1.3&&s.y===0,JSON.stringify(s))
 await send('touchMove',run);s=await tick(12);assert(Math.abs(s.x)<.2)
 await send('touchStart',run,spin)
 for(let i=0;i<240&&s.z<=23;i++)s=await tick(1);assert(s.z>23&&!s.deaths,JSON.stringify(s))
 await send('touchEnd',run)
 assert.equal((await tick(5)).z,s.z)
 await send('touchEnd')
 await send('touchStart',left)
 await send('touchCancel')
 assert.equal((await tick(3)).z,s.z)
 await p.locator('#detour').tap()
 await tick(3)
 await send('touchStart',left)
 s=await tick(16);assert(s.x< -1.45)
 await send('touchEnd')
 assert.equal((await tick(8)).z,s.z)
 assert.deepEqual(errors,[])
 console.log('Passed',viewport)
 await p.close()
 }
 }finally{await b.close()}
})()
