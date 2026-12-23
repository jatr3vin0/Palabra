const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {readFileSync,mkdirSync,writeFileSync}=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const html=readFileSync('Camino.html','utf8')
const hash=createHash('sha256').update(html).digest('hex')
const directory=path.join(__dirname,'evidence','wrong-answer-'+hash.slice(0,8))
mkdirSync(directory,{recursive:true})
// Arrange a real vocabulary choice as a test fixture. Taps, collision logic and
// wallet/UI updates all use the normal browser entry point for the chosen game.
const fixture=`
Object.defineProperty(window,'arrangeAnswer',{value:(word,stacked)=>{
 const s=game.s
 const wrong=point=>sideMode?['wrong','other'].includes(point[3]):point.move==='miss'
 const eligible=w=>w[3].some(wrong)&&(!word||w[0]===word)
 const room=sideMode?course.sections.findIndex(section=>section.words.some(eligible)):0
 const words=sideMode?course.sections[room].words:course.words
 const index=words.findIndex(eligible)
 const decoy=words[index][3].find(wrong)
 bonus=null;travelled.add(s)
 if(sideMode)Object.assign(s,{room,index,n:course.sections.slice(0,room).reduce((n,row)=>n+row.words.length,0)+index,x:decoy[0],y:decoy[1],checkpoint:[decoy[0],decoy[1]]})
 else Object.assign(s,{n:index,x:decoy.x,y:0,z:index*length+decoy.z-.93})
 if(stacked)s.lives=13
 return {word:game.task()[0],lives:s.lives,shield:s.shield}
}})
`
const pageContent=html.replace('function enterRoad(){','function enterRoad(){\n if(window.arrangeAnswer)return')
 .replace('else if(active&&(!assistedRoad()', 'else if(active&&!window.arrangeAnswer&&(!assistedRoad()')
 .replace(/<\/script><\/html>\s*$/,fixture+'</script></html>')
assert.notEqual(pageContent,html)

async function verify(browser,game){
 const page=await browser.newPage({viewport:{width:390,height:744},isMobile:true,hasTouch:true})
 const file=path.join(directory,String(game).padStart(2,'0'))
 const errors=[]
 const result={game,build:hash,errors}
 page.on('pageerror',error=>errors.push(error.message))
 try{
  await page.addInitScript(()=>{
   window.heartLossObserved=[]
   new MutationObserver(()=>{
    const element=document.querySelector('#answerLoss')
    if(element&&!element.hidden)window.heartLossObserved.push(element.getAttribute('aria-label'))
   }).observe(document,{subtree:true,attributes:true,attributeFilter:['hidden']})
  })
  await page.route('http://camino.test/**',route=>route.fulfill({contentType:'text/html',body:pageContent}))
  await page.goto('http://camino.test/Camino.html?nivel='+(game-1))
  if(game===1)await page.evaluate(()=>window.CaminoArmor.configure({crossStoryComplete:true,help:{shield:1}}))
  await page.locator('#start').tap()
  if(await page.locator('#skipHelp').isVisible())await page.locator('#skipHelp').tap()
  const start=await page.evaluate(game=>window.arrangeAnswer(game===1?'pez':null,game===1),game)
  result.before=start
  const button=page.locator('[data-key=ArrowDown]')
  await button.tap()
  const lifeLabel=n=>page.waitForFunction(n=>document.querySelector('#hearts').getAttribute('aria-label')===n+(n===1?' vida':' vidas'),n,{timeout:6000})
  await lifeLabel(start.lives-1)
  await page.waitForFunction(()=>window.heartLossObserved.some(label=>label?.startsWith('Respuesta incorrecta. Perdiste una vida.')))
  assert.equal(await page.locator('#answerLoss span').textContent(),'Respuesta incorrecta · −1 vida')
  result.after=await page.evaluate(()=>window.CaminoArmor.state())
  assert.equal(result.after.shield,start.shield)
  assert.equal(result.after.lives,start.lives-1)
  if(game===1){
   assert.match(await page.locator('#hearts').textContent(),/×12$/)
   await page.screenshot({path:file+'-fish.png'})
  }
  if(game===3){
   await button.tap()
   await lifeLabel(1)
   await button.tap()
   await page.getByText('Fin del intento',{exact:true}).waitFor()
   assert.equal((await page.evaluate(()=>window.CaminoArmor.state())).lives,0)
   assert(await page.evaluate(()=>window.heartLossObserved.some(label=>label?.endsWith('0 vidas.'))))
   await page.screenshot({path:file+'-last-heart.png'})
  }
  assert.deepEqual(errors,[])
  result.passed=true
 }catch(error){
  result.failure=error.message;result.passed=false;process.exitCode=1
  await page.screenshot({path:file+'-error.png'}).catch(()=>{})
 }finally{
  writeFileSync(file+'.json',JSON.stringify(result,null,2))
  console.log(game,result.passed?'passed':'OPEN',result.failure??'')
  await page.close()
 }
}

;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 let game=+(process.env.CAMINO_FIRST??1)
 const end=+(process.env.CAMINO_LAST??40)
 try{await Promise.all(Array.from({length:4},async()=>{while(game<=end)await verify(browser,game++)}))}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
