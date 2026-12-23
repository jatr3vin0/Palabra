const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  const html=fs.readFileSync('demo.html','utf8')
  for(let i=0;i<40;i++){
   const page=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
   const errors=[]
   page.on('pageerror',err=>errors.push(err.message))
   const source=html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel='+i+'")').replace(/function frame\(ms *\)/,`window.checkDemo=async()=>{
     mute=true
     await el('bot').onclick()
     const start=bonus
     let ticks=0
     while(viewing&&ticks++<2000000)replayTick()
     return [start.s.done,game.s.done,game.s.lives,ticks]
    };function frame(ms)`)
   await page.setContent(source)
   const result=await page.evaluate(()=>window.checkDemo())
   if(errors.length||!result[0]||!result[1]||result[2]<1)throw Error(i+1+' '+result+' '+errors)
   console.log(i+1,result)
   await page.close()
  }
 }finally{await b.close()}
})()
