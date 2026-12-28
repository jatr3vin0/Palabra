// node scripts/inspect/road-squeeze.cjs dist-quest /tmp/photos
// PATHS points to the roads checkout. PLAIN=1 uses unmodified files.
const fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process')
const pw=require('playwright')
const [root,out]=process.argv.slice(2)
const profiles={1320:['webkit',440,956,3],750:['webkit',375,667,2],720:['chromium',360,740,2],
  768:['webkit',768,1024,2],1280:['chromium',1280,800,1]}
const server=spawn('python3',[path.join(__dirname,'road-squeeze.py'),root],{stdio:['ignore','pipe','inherit']})
async function test(width,url){
 const [browser,w,h,dpr]=profiles[width]
 const limit=process.env.PLAIN?'0':String(width)
 const dest=path.resolve(out,String(width));fs.mkdirSync(dest,{recursive:true})
 const b=await pw[browser].launch()
 let failed=0
 try{
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:width!==1280,isMobile:width!==1280,deviceScaleFactor:dpr,
  serviceWorkers:'block',extraHTTPHeaders:{'X-Screen-Width':limit}})
 const resized=new Set(),errors=[]
 p.on('response',r=>{if(r.headers()['x-squeezed'])resized.add(new URL(r.url()).pathname)})
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  let seed=12345
  Math.random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
  window.badCuts=new Set()
  proto.drawImage=function(im,...a){
   if(im.src&&a.length===8&&(a[0]+a[2]>im.naturalWidth+1||a[1]+a[3]>im.naturalHeight+1))
     badCuts.add(new URL(im.src).pathname)
   return draw.call(this,im,...a)
  }
 })
 await p.goto(url);await p.waitForFunction(()=>window.__quest)
 const shot=async name=>{
  await p.waitForTimeout(900)
  await p.screenshot({path:dest+'/'+name+'.jpg',quality:91})
 }
 await p.evaluate(()=>{__quest.closeAll();__quest.path(0,false)})
 await p.waitForSelector('[data-meet=basics]',{timeout:16000})
 await shot('lesson')
 const left=await p.evaluate(()=>!!document.querySelector('[data-meet=basics] [role=img]')?.style.backgroundImage.startsWith('url('))
 if(!left){console.log(width,'missing introductory picture');failed++}
 await p.evaluate(()=>{__quest.closeAll();__quest.fresh(1);__quest.learn(0);__quest.hub()})
 await shot('map')
 await p.evaluate(()=>__quest.engage('world'));await shot('world')
 for(const game of ['parejas','burbujas','conecta','ladrillos','aventura']){
   await p.evaluate(game=>{
     const q=__quest;q.closeAll()
     if(game==='aventura')q.pickLevel(0,0)
     else {if(!q.games.includes(game))throw Error('unknown '+game);q.play(game)}
   },game)
   await p.waitForFunction(game=>__quest.session()?.def.id===game,game)
   await p.waitForFunction(()=>!__quest.engine.gate)
   await shot(game)
 }
 await p.evaluate(()=>{const q=__quest;q.hub();q.closeAll();q.save().stage=2;q.save().gear=Object.fromEntries(['belt','shoes','breastplate','helmet','sword','shield'].map(k=>[k,8]));q.engage('shop')})
 await shot('armory')
 const cuts=await p.evaluate(()=>[...badCuts])
 const bad=[...resized].filter(x=>/^\/(pictos|hero\/(pose|stand\/(?:arms|fist|(?:boy|girl)-[1-8])|emo|road\/signs))/.test(x))
 const detail={bad,cuts,errors,resized:[...resized]}
 fs.writeFileSync(dest+'/observed.json',JSON.stringify(detail))
 if(cuts.length||bad.length||errors.length)failed++
 console.log(width,'resized',resized.size,'sheet hits',bad.length,'out-of-bounds',cuts.length,'errors',errors.slice(0,2))
 }finally{await b.close()}
 if(!process.env.NO_PATH){
  const env={...process.env,BROWSER:browser,QUEST_URL:url,DPR:String(dpr),SEED:'1',FAIR:'match',FRESH:'1',SQUEEZE:limit,OUT:dest}
  const proc=spawn(process.execPath,[path.join(__dirname,'paths.cjs'),'0',w+'x'+h],{env,stdio:'inherit'})
  if(await new Promise(resolve=>proc.on('exit',resolve))!==0)failed++
 }
 return failed
}
;(async()=>{
 const port=await new Promise(resolve=>server.stdout.once('data',buf=>resolve(String(buf).trim())))
 const url='http://127.0.0.1:'+port+'/'
 for(const width of (process.env.WIDTHS||'1320,750,720').split(','))if(await test(+width,url))process.exitCode=1
 execFileSync('python3',[path.join(__dirname,'road-squeeze.py'),root,'--audit'],{stdio:'inherit'})
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.kill())
