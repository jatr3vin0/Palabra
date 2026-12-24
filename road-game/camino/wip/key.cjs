const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
try{
const page=await browser.newPage({viewport:{width:393,height:668},hasTouch:true})
page.on('pageerror',e=>console.log(e.message))
await page.setContent(fs.readFileSync('Camino.html','utf8').replace('new URLSearchParams(location.search)','new URLSearchParams("nivel=2&reto=1")').replaceAll('requestAnimationFrame(frame)','void 0').replace('function frame(ms','window.state=()=>controls().s;window.tick=()=>frame(prev+60);function frame(ms'))
await page.tap('#start')
await page.evaluate(()=>tick())
const client=await page.context().newCDPSession(page)
async function walk(x){
 const r=await page.locator('[data-key=ArrowRight]').boundingBox()
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
 const pos=await page.evaluate(x=>{for(let i=0;i<190&&state().x<x-.1;i++)tick();return state().x},x)
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 assert(Math.abs(pos-x)<.35,[pos,x])
}
const action=()=>page.tap('[data-key=ArrowDown]')
await walk(2);await action();await action()
await page.evaluate(()=>{for(let i=0;i<27;i++)tick()})
await walk(8);await action();await walk(10);await action();await walk(12);await action();await action()
await page.evaluate(()=>tick())
console.log(await page.evaluate(()=>[state().carry,state().guardDelay]))
await page.screenshot({path:'/tmp/key.png'})
await walk(20.6);await action()
assert(await page.evaluate(()=>state().door))
console.log('door open')
}finally{await browser.close()}
})()
