const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const html=fs.readFileSync('Camino.html','utf8')
 for(const viewport of [{width:360,height:668},{width:740,height:360}]){
 const p=await b.newPage({viewport,hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 await p.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel=0&practica=rojo")').replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`window.tick=steps=>{for(let i=0;i<steps;i++){prev=performance.now()-75;readUntil=0;frame(performance.now())}
 const {x,z,y,n,deaths,phase,awarded}=controls().s;return {x,z,y,n,deaths,phase,awarded,thumbId,lane,active,icon:lastObject}}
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

 let s=await tick(1)
 assert(s.n===1&&s.icon==='redDye'&&s.z===28,JSON.stringify(s))
 const until=async condition=>{
  for(let i=0;i<230&&!condition(s);i++)s=await tick(2)
  assert(condition(s)&&s.active&&!s.deaths,JSON.stringify(s))
 }
 await send('touchStart',right)
 await until(q=>q.phase===1)
 assert.equal(s.icon,'redLine')
 await send('touchMove',run)
 await until(q=>q.phase===2)
 await send('touchMove',left)
 await until(q=>q.awarded===1)
 await send('touchMove',run)
 await until(q=>q.n===2&&q.z>=70.2)
 assert.equal(s.icon,'wave')
 await send('touchStart',run,jump)
 await send('touchEnd',run)
 await until(q=>q.awarded===2)
 await send('touchEnd')
 assert.deepEqual(errors,[])
 console.log(viewport,s)
 await p.close()
 }
 }finally{await b.close()}
})()
