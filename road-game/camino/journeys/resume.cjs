const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const html=fs.readFileSync('Camino.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`window.inspectInput=(steps=1)=>{
 for(let j=0;j<steps;j++){prev=performance.now()-75;readUntil=0;frame(performance.now())}
 return [active,bonus?.s?.t,game.s.awarded,game.s.lives,game.s.coins,game.s.shield,game.s.hints,game.s.shards]
 };function frame(ms)`)
 for(let i=0;i<40;i++){
 const page=await browser.newPage({viewport:i%2?{width:740,height:360}:{width:360,height:668},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(9000)
 await page.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel='+i+'&reto=1")'))
 const tap=id=>page.locator(id).tap()
 const tick=n=>page.evaluate(n=>inspectInput(n),n)
 await tap('#start');await tap('#skipHelp')
 const start=await tick(2)
 await tap('#jumpKey')
 await tick(4)
 await tap('#pad [data-key=ArrowDown]')
 const advanced=await tick(5)
 assert(advanced[0]&&advanced[1]>start[1],JSON.stringify([i,start,advanced]))
 await tap('#pause')
 await tap('#retry')
 const reset=await tick(2)
 assert(reset[0]&&reset[1]<advanced[1]);assert.deepEqual(reset.slice(2),start.slice(2))
 await tap('#pause');await tap('#start')
 await tick(2)
 await tap('#detour')
 assert.equal((await tick(3))[1],undefined)
 await tap('#jumpKey');await tick(2);await tap('#pad [data-key=ArrowDown]')
 assert((await tick(4))[0]);assert.deepEqual(errors,[])
 console.log(i+1,'ok')
 await page.close()
 }
 } finally {await browser.close()}
})()
