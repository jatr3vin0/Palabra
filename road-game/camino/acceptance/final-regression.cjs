const {chromium}=require('playwright')
const {readFileSync,writeFileSync,mkdirSync,renameSync}=require('node:fs')
const {createHash}=require('node:crypto')
const path=require('node:path')
const assert=require('node:assert/strict')
const original=readFileSync('Camino.html','utf8')
const demo=readFileSync('demo.html','utf8')
const hash=html=>createHash('sha256').update(html).digest('hex')
const build=hash(original), demoHash=hash(demo)
const suffix=process.env.CAMINO_REGRESSION_VARIANT||''
assert(!suffix||/^[a-z0-9-]+$/.test(suffix))
const dir=path.join(__dirname,'evidence','final-'+build.slice(0,8)+(suffix?'-'+suffix:''))
mkdirSync(dir,{recursive:true})
const kit={crossStoryComplete:true,help:{lives:7,hints:8,shield:5,revive:3,enemySlow:.7,coinBonus:2}}
const observer=`
let acceptanceTerminal,acceptanceChallenge=false,acceptanceStageExit=false
let acceptanceMoves=[],acceptanceTask=null,acceptanceRecord=null
function acceptanceFrame(){
 const controller=controls(),s=controller.s
 if(active){
  if(bonus)acceptanceChallenge=true
  else if(acceptanceChallenge)acceptanceStageExit=true
  acceptanceTask=game.task()[0]
  acceptanceRecord={active,bonus:Boolean(bonus),n:game.s.n,x:s.x,y:s.y,z:s.z,v:s.v,t:s.t??s.clock,dir:s.dir,task:acceptanceTask}
  acceptanceMoves.push(acceptanceRecord)
  if(acceptanceMoves.length>900)acceptanceMoves.shift()
 }
 if(game.s.done&&!acceptanceTerminal){
  acceptanceTerminal={done:game.s.done,lives:game.s.lives,words:game.s.awarded,
   total:count,coins:game.s.coins,settled:game.s.settled,reportLog:reportLog.slice(),
   stageEntered:acceptanceChallenge,stageExited:acceptanceStageExit}
 }
 requestAnimationFrame(acceptanceFrame)
}
requestAnimationFrame(acceptanceFrame)
Object.defineProperty(window,'observeFinalRegression',{value:()=>({
 active,viewing,ending,terminal:acceptanceTerminal,record:acceptanceRecord,
 stats:game.s.stats,lives:game.s.lives,shield:game.s.shield,revive:game.s.revive,hints:game.s.hints,
 stageEntered:acceptanceChallenge,stageExited:acceptanceStageExit,
 pace:race?.s.wave,reportCount:reportLog.length,moves:acceptanceMoves.slice(),
 prompt:el('voice').innerText,panel:!panel.hidden?panel.innerText:'',
 clock:game.s.clock,t:controls().s.t??controls().s.clock,
 audioState:audio?.state
})})
`
const instrumented=new Map([['Camino.html',original],['demo.html',demo]].map(
 ([name,html])=>[name,html.replace(/<\/script><\/html>\s*$/,observer+'</script></html>')]
))
async function setup(browser,armed,errors){
 const page=await browser.newPage({viewport:{width:390,height:744},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(({armed,kit})=>{
  if(armed)window.PALABRA_ARMOR=kit
  const speech=[]
  const native=speechSynthesis.speak.bind(speechSynthesis)
  speechSynthesis.speak=utterance=>{
   speech.push({text:utterance.text,language:utterance.lang,volume:utterance.volume})
   return native(utterance)
  }
  const input=[]
  for(const type of ['pointerdown','pointerup','pointermove'])document.addEventListener(type,e=>{
   if(e.pointerType==='touch'&&e.isTrusted)input.push({type,id:e.pointerId,target:e.target.id||e.target.tagName})
  },true)
  window.readFinalChannels=()=>({speech:speech.slice(),input:input.slice()})
 },{armed,kit})
 await page.route('http://camino.test/**',route=>{
  const name=new URL(route.request().url()).pathname.slice(1)
  const body=instrumented.get(name)
  return body?route.fulfill({contentType:'text/html',body}):route.fulfill({status:404,body:''})
 })
 return page
}
async function load(page,name,index){
 await page.goto('http://camino.test/'+name+'?nivel='+index,{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>typeof window.observeFinalRegression==='function',null,{timeout:35000})
}
const read=page=>page.evaluate(()=>({...window.observeFinalRegression(),...window.readFinalChannels()}))
function write(file,data){
 const temp=file+'.tmp';writeFileSync(temp,JSON.stringify(data,null,2));renameSync(temp,file)
}
async function touchAndArmor(browser,index,file){
 const errors=[],page=await setup(browser,true,errors)
 try{
  await load(page,'Camino.html',index)
  if(await page.locator('#fullMode').isVisible())await page.locator('#fullMode').tap()
  await page.locator('#start').tap()
  if(await page.locator('#skipHelp').isVisible())await page.locator('#skipHelp').tap()
  await page.waitForFunction(()=>window.observeFinalRegression().active)
  const initial=await read(page)
  assert.deepEqual(initial.stats,kit.help)
  assert.equal(initial.lives,kit.help.lives)
  assert.equal(initial.shield,kit.help.shield)
  await page.waitForFunction(()=>window.readFinalChannels().speech.some(s=>s.language.startsWith('es')))
  const startupSpeech=(await read(page)).speech
  assert(startupSpeech.length>0,'Spanish audio should be requested before any extra tap')
  assert.equal(await page.locator('#hearts').getAttribute('aria-label'),'7 vidas')
  assert(await page.locator('#raceBar').isHidden())
  await page.locator('#voice').tap()
  const before=await read(page)
  assert(before.prompt.trim())
  const cdp=await page.context().newCDPSession(page)
  const thumb=page.locator('#thumb')
  const pilot=await thumb.isVisible()
  const right=page.locator('[data-key=ArrowRight]')
  if(!pilot)assert(await page.locator('[data-key=ArrowLeft]').isVisible())
  const hand=await (pilot?thumb:right).boundingBox()
  assert(hand.width>=44&&hand.height>=44)
  const x=hand.x+hand.width*(pilot?.51:.5)
  const y=hand.y+hand.height*.5
  const old=before.record
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
  let during
  try{
   await page.waitForFunction(({old})=>{
    const n=window.observeFinalRegression().record
    return n&&(n.z!==undefined&&old.z!==undefined&&Math.abs(n.z-old.z)>.25||Math.abs((n.x??0)-(old.x??0))>.22)
   },{old},{timeout:8000})
   during=await read(page)
  }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  await page.locator('#jumpKey').tap()
  await page.locator('[data-key=ArrowDown]').tap()
  await page.locator('canvas').first().tap({position:{x:195,y:375}})
  const played=await read(page)
  assert(played.input.some(v=>v.type==='pointerup'&&v.target==='CANVAS'))
  assert(played.input.some(v=>v.type==='pointerdown'&&v.target==='jumpKey'))
  assert(played.input.filter(v=>v.type==='pointerup').length>=3)
  assert.equal(played.audioState,'running')
  await page.locator('#pause').tap()
  await page.waitForFunction(()=>!window.observeFinalRegression().active)
  const paused=await read(page)
  assert(paused.panel.includes('Monedas ×2')&&paused.panel.includes('Escudo')&&paused.panel.includes('Rescates'))
  await page.locator('#start').tap()
  await page.waitForFunction(()=>window.observeFinalRegression().active)
  async function layout(width,height){
   await page.setViewportSize({width,height})
   await page.waitForFunction(width=>innerWidth===width,width)
   const fields=await page.evaluate(()=>{
    const visible=e=>!!e.getClientRects().length
    const rect=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]}
    return {canvas:rect(document.querySelector('canvas')),header:rect(document.querySelector('header')),
     buttons:[...document.querySelectorAll('#pad button')].filter(visible).map(e=>({rect:rect(e),background:getComputedStyle(e).backgroundColor,text:e.textContent.trim()}))}
   })
   assert.deepEqual(fields.canvas,[0,0,width,height])
   assert(fields.header[3]<height*.29)
   assert.equal(fields.buttons.length,pilot?3:4)
   for(const {rect:[x,y,w,h],background} of fields.buttons){
    assert(x>=0&&y>=0&&x+w<=width+.5&&y+h<=height+.5&&w>=44&&h>=44)
    assert(/^rgba\(/.test(background),background)
   }
   return fields
  }
  const portrait=await layout(390,744)
  if([0,1,12,21,31,39].includes(index))await page.screenshot({path:file.replace('.json','-touch.png')})
  const landscape=await layout(844,390)
  if([0,1,39].includes(index))await page.screenshot({path:file.replace('.json','-landscape.png')})
  assert.deepEqual(errors,[])
  return {passed:true,start:before.record,movement:during.record,paused:paused.panel,
   armor:initial.stats,startupSpeech,speech:played.speech,input:played.input,portrait,landscape,errors}
 }catch(error){
  await page.screenshot({path:file.replace('.json','-touch-error.png')}).catch(()=>{})
  return {passed:false,message:error.message,errors,last:await read(page).catch(()=>null)}
 }finally{await page.close()}
}
async function playback(browser,index,file){
 const errors=[],page=await setup(browser,false,errors)
 try{
  await load(page,'demo.html',index)
  await page.locator('#review summary').tap()
  await page.locator('#bot').tap()
  await page.waitForFunction(()=>window.observeFinalRegression().viewing,null,{timeout:35000})
  await page.waitForFunction(()=>{
   const v=window.observeFinalRegression()
   return v.terminal?.done||!v.viewing
  },null,{timeout:460000})
  const ready=await read(page)
  const r=ready.terminal
  assert(r?.done,'The built-in playthrough ended before the course finished')
  const correct=r.reportLog.filter(line=>line.endsWith(' · Acierto'))
  const heard=r.reportLog.filter(line=>line.endsWith(' · Escuchado'))
  assert(r.done&&r.lives>0&&r.stageEntered&&r.stageExited)
  assert.equal(r.words,r.total)
  assert(correct.length>=r.total&&heard.length>=r.total)
  assert(Number.isFinite(r.settled)&&r.settled>=0)
  assert.deepEqual(errors,[])
  if([0,1,12,21,31,39].includes(index))await page.screenshot({path:file.replace('.json','-playback.png')})
  return {passed:true,terminal:r,correct,heard,speech:ready.speech,errors}
 }catch(error){
  await page.screenshot({path:file.replace('.json','-playback-error.png')}).catch(()=>{})
  return {passed:false,message:error.message,errors,last:await read(page).catch(()=>null)}
 }finally{await page.close()}
}
;(async()=>{
 const from=+(process.env.CAMINO_FIRST||1),to=+(process.env.CAMINO_LAST||40)
 const size=+(process.env.CAMINO_JOBS||5)
 const runTouch=process.env.CAMINO_REGRESSION!=='playback'
 const runPlayback=process.env.CAMINO_REGRESSION!=='touch'
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:[
  '--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows',
  '--enable-unsafe-swiftshader',...(process.env.CAMINO_FALLBACK_RENDERER?['--disable-webgl']:[])
 ]})
 let next=from
 try{
  await Promise.all(Array.from({length:size},async()=>{
   while(next<=to){
    const game=next++,file=path.join(dir,String(game).padStart(2,'0')+'.json')
    const results={build,demoHash,game,renderer:process.env.CAMINO_FALLBACK_RENDERER?'Canvas fallback':'WebGL requested'}
    try{Object.assign(results,JSON.parse(readFileSync(file,'utf8')))}catch{}
    if(runTouch&&!results.touch?.passed){results.touch=await touchAndArmor(browser,game-1,file);write(file,results)}
    if(runPlayback&&!results.playback?.passed){results.playback=await playback(browser,game-1,file);write(file,results)}
    console.log(game,'touch',results.touch?.passed??'pending','playback',results.playback?.passed??'pending')
    if(results.touch?.passed===false||results.playback?.passed===false)process.exitCode=1
   }
  }))
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
