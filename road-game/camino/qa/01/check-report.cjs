const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const p=await b.newPage({viewport:{width:390,height:744},isMobile:true,hasTouch:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const root='../../sites/el-camino-40/dist/qa1/'
 await p.route('http://test.local/qa1/**',r=>r.fulfill({path:root+r.request().url().split('/').pop().split('?')[0]}))
 await p.goto('http://test.local/qa1/index.html')
 assert.equal(await p.locator('img').count(),160)
 await p.locator('select').selectOption('word25')
 await p.locator('#word25 img').first().evaluate(e=>e.decode())
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 await p.locator('nav a').tap()
 await p.tap('#start');await p.tap('#skipHelp')
 await p.waitForTimeout(400)
 assert.match(await p.innerText('#voice'),/casa/)
 console.log('Local packaged navigation, image, game startup passed. Installed browser voices:',await p.evaluate(()=>speechSynthesis.getVoices().map(x=>x.lang)))
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
