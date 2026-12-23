const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader',...(process.env.FLAT?['--disable-webgl']:[])]})
 try{
 const html=fs.readFileSync('Camino.html','utf8')
 for(const level of process.argv.slice(2).map(Number)){
 const p=await b.newPage({viewport:{width:393,height:668},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,190))})
 p.setDefaultTimeout(14000)
 await p.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel='+level+'&reto=1")').replace(/function frame\(ms *\)/,'window.check=()=>({game,bonus,active,controls});function frame(ms)'))
 await p.locator('#start').tap()
 await p.locator('#skipHelp').tap()
 await p.waitForTimeout(250)
 await p.evaluate(()=>{for(let i=0;i<4;i++)window.dispatchEvent(new Event("blur"))})
 assert(await p.evaluate(()=>check().active&&!!check().bonus))
 const shot=async name=>{await p.waitForTimeout(230);await p.screenshot({path:'/tmp/lens'+level+name+'.png'})}
 await shot('a')
 if(level===0){
 await p.evaluate(()=>{const g=check().bonus;while(g.s.z<17)g.step(1/120,0,false)})
 await shot('b')
 }
 await p.locator('#pause').tap()
 assert(await p.locator('#panel').isVisible())
 await p.locator('#start').tap()
 await p.locator('#detour').tap()
 await shot('c')
 assert.deepEqual(errors,[])
 console.log(level,'ok')
 await p.close()
 }
 }finally{await b.close()}
})()
