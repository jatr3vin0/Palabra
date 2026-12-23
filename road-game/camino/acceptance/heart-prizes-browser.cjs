const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const {readFileSync,writeFileSync,mkdirSync} = require('node:fs')
const {gunzipSync} = require('node:zlib')
const path = require('node:path')
const {chromium} = require('playwright')
const html = readFileSync('Camino.html','utf8')
const challenge = require('../journeys/controls.json')
const catalog = require('./path-heart-prizes.json')
const build = createHash('sha256').update(html).digest('hex')
const dir = path.join(__dirname,'evidence','heart-prizes-'+build.slice(0,8))
mkdirSync(dir,{recursive:true})
const input = `
const prizeEvents=[]
let prizeTrace=[],prizeIndex=0,prizeFrame=0
function observePrize(kind,data){
 if(kind==='heartPrize')prizeEvents.push({...data,lives:game.s.lives,frame:prizeFrame})
}
Object.defineProperty(window,'runPrizeTrace',{value:(steps,until)=>{
 if(steps){prizeTrace=steps;prizeIndex=0;prizeFrame=0}
 const controller=controls()
 for(;prizeIndex<prizeTrace.length;prizeIndex++){
  const row=prizeTrace[prizeIndex]
  const [frames,axis,held]=row
  if(frames===0)controller.jump()
  else if(frames<0)controller.down()
  else while(row[0]>0){
   controller.step(1/120,axis,!!held);row[0]--;prizeFrame++
   if(until&&prizeEvents.length===until){if(row[0]===0)prizeIndex++;return prizeState()}
   if(game.s.done||controls()!==controller)return prizeState()
  }
 }
 return prizeState()
}})
function prizeState(){
 return {prizes:prizeEvents.slice(),lives:game.s.lives,awarded:game.s.awarded,inChallenge:!!bonus,done:game.s.done}
}
`
assert(html.includes('else if(active&&viewing)replayTick()'))
assert(/function emit\(kind\s*,data\s*\)\{/.test(html))
const served=html.replace('else if(active&&viewing)replayTick()', 'else if(active&&viewing){ /* replay input comes from the harness */ }')
 .replace(/function emit\(kind\s*,data\s*\)\{/, '$&\n observePrize(kind,data)')
 .replace(/<\/script><\/html>\s*$/,input+'</script></html>')

async function verify(browser,index){
 const page=await browser.newPage({viewport:{width:390,height:744},isMobile:true,hasTouch:true})
 const file=path.join(dir,String(index+1).padStart(2,'0'))
 const errors=[]
 const record={game:index+1,build,errors}
 page.on('pageerror',error=>errors.push(error.message))
 try{
  await page.route('http://camino.test/**',route=>route.fulfill({contentType:'text/html',body:served}))
  await page.goto('http://camino.test/Camino.html?nivel='+index)
  await page.locator('#watchNew').tap()
  const drive=(steps,until)=>page.evaluate(({steps,until})=>window.runPrizeTrace(steps,until),{steps,until})
  async function checkBadge(state,name){
   await page.waitForFunction(lives=>document.querySelector('#hearts').getAttribute('aria-label')===lives+' vidas',state.lives)
   assert(await page.locator('.fullHeart').count()>=Math.min(state.lives,7))
   await page.screenshot({path:file+'-'+name+'.png'})
  }
  const first=await drive(challenge[index],1)
  assert.equal(first.prizes.length,1)
  await checkBadge(first,'challenge-first')
  const second=await drive(null,2)
  assert(second.prizes[1].frame>first.prizes[0].frame+30)
  await checkBadge(second,'challenge-second')
  assert.equal((await drive(null)).inChallenge,false)
  const route=JSON.parse(gunzipSync(readFileSync('replays/'+index+'.gz')))
  const pathPrize=await drive(route,3)
  await checkBadge(pathPrize,'first-path')
  const final=record.final=await drive(null)
  assert(final.done)
  const expected=catalog[index].prizes.map(({level,point,action})=>({level,point,action}))
  assert.deepEqual(final.prizes.map(({level,point,action})=>({level,point,action})),expected)
  for(let i=1;i<final.prizes.length;i+=2)assert(final.prizes[i].frame-final.prizes[i-1].frame>30)
  assert.deepEqual(errors,[])
  record.passed=true
 }catch(error){
  record.passed=false;record.error=error.message
  await page.screenshot({path:file+'-error.png'}).catch(()=>{})
  process.exitCode=1
 }finally{
  writeFileSync(file+'.json',JSON.stringify(record,null,2))
  console.log(index+1,record.passed?'passed':'OPEN',record.error??'')
  await page.close()
 }
}

;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl','--disable-background-timer-throttling']})
 try{
  const first=+(process.env.CAMINO_FIRST??1)
  const end=+(process.env.CAMINO_LAST??40)
  const selected=process.env.CAMINO_GAMES
   ?process.env.CAMINO_GAMES.split(',').map(Number)
   :Array.from({length:end-first+1},(_,i)=>first+i)
  let index=0
  await Promise.all(Array.from({length:+(process.env.CAMINO_JOBS??4)},async()=>{
   while(index<selected.length)await verify(browser,selected[index++]-1)
  }))
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
