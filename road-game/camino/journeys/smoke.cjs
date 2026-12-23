const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
 for(let i=1;i<=Number(process.argv[2]);i++){
  const page=await b.newPage({viewport:i%2?{width:390,height:844}:{width:844,height:390},hasTouch:true})
  let errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const html=fs.readFileSync((process.env.CAMINO_OUTPUT||'./touch-build')+'/Camino-'+i+'.html','utf8').replace(/function frame\(ms *\)/,'window.probe=()=>({game,bonus,active});function frame(ms)')
  await page.setContent(html)
  await page.locator('#start').tap({timeout:8000})
  await page.locator('#skipHelp').tap({timeout:8000})
  await page.waitForTimeout(350)
  const info=await page.evaluate(()=>[probe().bonus?.tip,probe().game.s.level])
  if(!info[0]||info[1]!==i-1||errors.length)throw Error(i+' '+info+errors)
  await page.touchscreen.tap(180,215)
  await page.waitForTimeout(110)
  await page.locator('#detour').tap({timeout:8000})
  if(!await page.evaluate(()=>!probe().bonus&&probe().active)||errors.length)throw Error(i+' return '+errors)
  console.log(i,'ok')
  await page.close()
 }
 }finally{await b.close()}
})()
