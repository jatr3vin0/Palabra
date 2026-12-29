const {chromium}=require("playwright")
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{for (const [width,height] of [[393,750],[741,323],[360,640]]){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
 p.on("pageerror",e=>console.error(e.message))
 await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8211/')
 await p.waitForFunction(()=>window.__quest)
 await p.waitForTimeout(600)
 await p.touchscreen.tap(10,10)
 for(const id of (process.env.CARDS||'docena ciento doble duplicar carro biblia').split(' ').map(k=>k.replaceAll('_',' '))){
 await p.evaluate(id=>{
 const q=__quest; q.closeAll(); q.fresh(3); Object.assign(q.save(),{gender:"boy",basics:1})
 const i=q.words.findIndex(w=>w.id===id)
 if(i<0)throw Error(id)
 q.words.unshift(...q.words.splice(i,1))
 q.engage("practice","1")
 },id)
 await p.waitForSelector('[data-word]',{timeout:6000})
 await p.waitForTimeout(450)
 console.log(id,await p.locator('[data-word]').getAttribute('data-word'))
 await p.screenshot({path:__dirname+'/local/'+process.argv[2]+width+id+'.png'})
 await p.evaluate(()=>__quest.closeAll())
 await p.waitForTimeout(120)
 }
 await p.close()
 }}finally{await b.close()}
})()
