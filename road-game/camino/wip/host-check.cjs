const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
try{
const page=await browser.newPage({viewport:{width:375,height:667},hasTouch:true})
page.setDefaultTimeout(15000)
page.on('pageerror',e=>console.log(e.stack?.slice(0,440)))
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.route('http://localhost:5784/**',r=>r.request().url().endsWith('.mjs')?r.fulfill({path:'road.mjs',contentType:'text/javascript'}):r.fulfill({body:'<canvas width=720 height=1000></canvas>',contentType:'text/html'}))
for(const stretch of [2,4]){
 await page.goto('http://localhost:5784/')
 await page.evaluate(async stretch=>{
 const {createRoadGame}=await import('/road.mjs')
 window.words=[]
 window.game=createRoadGame(document.querySelector('canvas'),{stretch,seed:1,difficulty:1,hero:{gender:'boy',stage:1},help:{lives:3,hints:1},host:{speak:w=>words.push(w),sfx(){},nextWords:()=>[],report(){}}},()=>{})
 game.start()
 },stretch)
 await page.waitForTimeout(1200)
 console.log(await page.evaluate(()=>[game.state(),words,document.querySelectorAll('dialog[open]').length]))
}
if(errors.length)throw Error(JSON.stringify(errors))
}finally{await browser.close()}})()
