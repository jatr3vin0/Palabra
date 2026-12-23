const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')
const cleanRoutes = require('../journeys/controls.json')
const fixtures = require('./fixtures/heart-inputs.json')
const source = readFileSync(path.join(__dirname, '../Camino.html'), 'utf8')
const build = createHash('sha256').update(source).digest('hex')
const out = path.join(__dirname, 'evidence', 'hearts-' + build.slice(0, 8))
mkdirSync(out, { recursive: true })

// The clock is held during the input sequence. Every movement and collision
// goes through the normal controller, with no edits to the player or scenery.
const input = `
Object.defineProperty(window,'playHeartInputs',{value:(steps,stop)=>{
 const initial=game.s
 const before={lives:initial.lives,shield:initial.shield,revive:initial.revive,deaths:initial.deaths}
 const result=()=>({
  lives:initial.lives,shield:initial.shield,revive:initial.revive,deaths:initial.deaths,done:initial.done,
  scene:{time:controls().s.t,room:controls().s.room,x:controls().s.x,y:controls().s.y,z:controls().s.z,tip:controls().tip,msg:controls().s.msg,flash:controls().s.flash},
 })
 let actions=0
 for(const [n,axis,held] of steps){
  if(n===0)controls().jump()
  else if(n<0)controls().down()
  else for(let frame=0;frame<n;frame++){
   if(game.s.done||!bonus)break
   controls().step(1/120,axis,!!held)
   actions++
   if(stop==='shield'&&initial.shield<before.shield||stop==='heart'&&initial.deaths>before.deaths||stop==='gain'&&initial.lives>before.lives)return {before,after:result(),actions}
  }
  if(initial.done||!bonus)break
 }
 return {before,after:result(),actions}
}})
`
const target = 'else if(active&&(!assistedRoad()'
assert(source.includes(target))
const served = source.replace(target, 'else if(active&&!window.playHeartInputs&&(!assistedRoad()')
  .replace('else if(active&&bonus&&(pos.wellOpening', 'else if(active&&!window.playHeartInputs&&bonus&&(pos.wellOpening')
  .replace(/<\/script><\/html>\s*$/, input + '</script></html>')

async function runGame(browser, index) {
 const page = await browser.newPage({viewport:{width:390,height:744},isMobile:true,hasTouch:true})
 const errors = []
 const evidence = {game:index+1,build,errors}
 const file = path.join(out, String(index+1).padStart(2,'0'))
 page.on('pageerror', error => errors.push(error.message))
 try {
  await page.route('http://camino.test/**', route=>route.fulfill({contentType:'text/html',body:served}))
  await page.goto('http://camino.test/Camino.html?nivel='+index+'&reto=1')
  async function start(help) {
   if(help)await page.evaluate(help=>window.CaminoArmor.configure({crossStoryComplete:true,help}),help)
   await page.locator('#start').tap()
   if(await page.locator('#skipHelp').isVisible())await page.locator('#skipHelp').tap()
   await page.locator('#hearts').waitFor({state:'visible'})
  }
  const drive = stop => page.evaluate(({steps,stop})=>window.playHeartInputs(steps,stop),{steps:fixtures[index].parts,stop})
  const livesAt = n=>page.waitForFunction(n=>document.querySelectorAll('#hearts .fullHeart').length===n,n,{timeout:5000})
  await start()
  await livesAt(3)
  const lost=evidence.damage=await drive('heart')
  assert.equal(lost.after.lives,lost.before.lives-1)
  assert.equal(lost.after.deaths,1)
  assert.equal(lost.after.done,false)
  await livesAt(2)
  assert.equal(await page.locator('#hearts .emptyHeart').count(),1)
  assert.equal(await page.locator('#lifeChange').textContent(),'−1 vida')
  assert(await page.locator('#lifeChange').isVisible())
  const continued=evidence.recovery=await page.evaluate(()=>window.playHeartInputs([[24,0,false]],'heart'))
  assert.equal(continued.after.lives,2)
  assert(continued.after.scene.time>lost.after.scene.time)
  assert(await page.locator('#pad').isVisible())
  await page.screenshot({path:file+'-loss.png'})

  await page.reload()
  await start({lives:7,shield:1})
  await livesAt(7)
  const armored=evidence.armor=await drive('shield')
  assert.equal(armored.after.shield,0)
  assert.equal(armored.after.lives,7)
  assert.equal(armored.after.deaths,0)
  await livesAt(7)

  await page.reload()
  await start({lives:1})
  await livesAt(1)
  const fatal=evidence.gameOver=await drive('heart')
  assert.equal(fatal.after.lives,0)
  assert.equal(fatal.after.done,true)
  await page.getByText('0 vidas · Vuelve a intentarlo desde el principio.').waitFor({timeout:5000})
  await page.screenshot({path:file+'-game-over.png'})
  await start()
  await livesAt(1)
  evidence.restart=true
  if(index===18){
   await page.reload()
   await start()
   await livesAt(3)
   const gain=evidence.earned=await page.evaluate(steps=>window.playHeartInputs(steps,'gain'),cleanRoutes[index])
   assert(gain.after.lives>3)
   await livesAt(gain.after.lives)
   assert.match(await page.locator('#lifeChange').textContent(),/^\+/)
  }
  assert.deepEqual(errors,[])
  evidence.passed=true
 }catch(error){
  evidence.passed=false
  evidence.failure=error.message
  process.exitCode=1
 }finally{
  writeFileSync(file+'.json',JSON.stringify(evidence,null,2))
  console.log(index+1,evidence.passed?'passed':'OPEN',evidence.failure??'')
  await page.close()
 }
}

;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 let index=+(process.env.CAMINO_FIRST??1)-1
 const last=+(process.env.CAMINO_LAST??40)
 try{
  await Promise.all(Array.from({length:4},async()=>{
   while(index<last)await runGame(browser,index++)
  }))
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
