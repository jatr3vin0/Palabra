const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
await p.route('https://offline.test/**',r=>{
 const f=new URL(r.request().url()).pathname.slice(1)
 return ['START.html','demo.html','Camino.html'].includes(f)?r.fulfill({body:fs.readFileSync(f),contentType:'text/html; charset=utf-8'}):r.abort()
})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
for(const j of [0,1,2]){
 await p.goto('https://offline.test/START.html')
 const links=p.locator('article a')
 if(await links.count()!==120)throw Error('index')
 await links.nth([0,58,119][j]).tap()
 if(j<2){await p.locator('#start').tap({timeout:4000});await p.locator('#skipHelp').tap({timeout:4000})}
 await p.waitForTimeout(1000)
 console.log(p.url(),await p.locator('#voice').innerText(),errors)
 if(await p.locator('#panel').isVisible()||errors.length)throw Error('menu '+errors)
}
}finally{await b.close()}
})()
