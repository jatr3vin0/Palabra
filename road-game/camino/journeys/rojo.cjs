const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader',...(process.env.FLAT?['--disable-webgl']:[])]})
 try{
 const html=fs.readFileSync('Camino.html','utf8')
 for(const viewport of [{width:844,height:390},{width:390,height:740}]){
 const p=await b.newPage({viewport,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.text().includes('3D rendering unavailable'))errors.push(m.text())})
 await p.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel=0&reto=1&rojo=1")').replace(/function frame\(ms *\)/,'window.laneAxis=laneAxis;window.check=()=>bonus;function frame(ms)'))
 await p.locator('#start').tap()
 await p.locator('#skipHelp').tap()
 const shot=async name=>{await p.waitForTimeout(220);await p.screenshot({path:'/tmp/rojo'+viewport.width+name+'.png'})}
 const run=(lane,slide,n)=>p.evaluate(([lane,slide,n])=>{
  const g=check(),s=g.s
  for(let i=0;i<n;i++)g.step(1/120,laneAxis(lane,s.x,s.vx),slide)
  return [s.waiting,s.dye,s.gold,s.deaths,s.check]
 },[lane,slide,n])
 await shot('dye')
 assert.deepEqual(await run(0,false,600),[true,1,0,0,88])
 await shot('right')
 assert.deepEqual(await run(-1,true,3000),[true,1,0,0,88])
 assert.deepEqual(await run(1,false,200),[true,1,0,0,88])
 assert.deepEqual(await run(1,true,500),[true,1,3,0,104])
 await shot('left')
 assert.deepEqual(await run(-1,true,160),[false,0,6,0,118])
 assert.deepEqual(errors,[])
 console.log('passed',viewport)
 await p.close()
 }
 }finally{await b.close()}
})()
