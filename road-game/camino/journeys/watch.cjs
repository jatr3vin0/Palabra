const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
 const html=fs.readFileSync('Camino.html','utf8')
 for(let i=0;i<40;i++){
  const page=await b.newPage({viewport:i%2?{width:844,height:390}:{width:390,height:844},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel='+i+'")').replace(/function frame\(ms *\)/,'window.review=()=>{mute=true;el("watchNew").click();let n=0;const stage=bonus;while(viewing&&n++<30000){replayTick();if(n%24===0&&bonus)bonus.renderStage(ctx,w,h)}return [stage.s.done,n,viewing,active]};function frame(ms)'))
  await page.waitForFunction(()=>window.review!==undefined,null,{timeout:3000})
  const state=await page.evaluate(()=>window.review())
  if(errors.length||!state[0]||state[2]||state[3])throw Error(i+1+' '+state+' '+errors)
  console.log(i+1,state[1])
  await page.close()
 }
 }finally{await b.close()}
})()
