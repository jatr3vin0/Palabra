const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
try{
const page=await browser.newPage({viewport:{width:375,height:667},hasTouch:true})
page.setDefaultTimeout(15000)
page.on('pageerror',e=>console.log(e.stack?.slice(0,440)))
let errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.addInitScript(()=>{window.spoken=[];speechSynthesis.speak=u=>window.spoken.push(u.text)})
await page.route('http://localhost:5784/**',r=>r.fulfill({path:'Camino.html',contentType:'text/html'}))
for(const id of [2,4])for(let pass=0;pass<2;pass++){
 await page.goto('http://localhost:5784/?nivel='+id)
 await page.tap('#start')
 await page.waitForTimeout(450)
 console.log(id,pass,await page.evaluate(()=>[spoken,document.querySelectorAll('dialog[open]').length,Object.keys(localStorage).filter(k=>k.includes('object.v1'))]))
 await page.screenshot({path:'/tmp/smoke'+id+'-'+pass+'.png'})
 await page.waitForTimeout(950)
 await page.screenshot({path:'/tmp/choices'+id+'-'+pass+'.png'})
}
if(errors.length)throw Error(JSON.stringify(errors))
}finally{await browser.close()}})()
