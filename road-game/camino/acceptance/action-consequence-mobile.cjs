const assert=require('node:assert/strict')
const {readFileSync,mkdirSync,writeFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {chromium}=require('playwright')
const html=readFileSync('Camino.html','utf8')
const build=createHash('sha256').update(html).digest('hex')
const dir='acceptance/evidence/action-touch-'+build.slice(0,8)
mkdirSync(dir,{recursive:true})

const fixture=`
Object.defineProperty(window,'stageMissedJump',{value:(index,art)=>{
 bonus=null
 travelled.add(game.s)
 const points=course.words[index][3].filter(point=>point.move!=='miss')
 const phase=points.findIndex(point=>point.art===art&&point.move==='jump')
 const goal=points[phase]
 Object.assign(game.s,{n:index,phase,x:goal.x,z:index*length+goal.z-.62,y:0,v:0,vx:0,hit:0,slow:0})
 return {x:goal.x,lives:game.s.lives,shield:game.s.shield,phase}
}})
Object.defineProperty(window,'jumpState',{value:()=>({z:game.s.z,phase:game.s.phase,n:game.s.n,lives:game.s.lives,shield:game.s.shield})})
`
const served=html.replace('function enterRoad(){','function enterRoad(){\n if(window.stageMissedJump)return')
 .replace(/<\/script><\/html>\s*$/,fixture+'</script></html>')
assert.notEqual(served,html)

async function test(browser,[game,index,art],shield){
 const page=await browser.newPage({viewport:{width:390,height:744},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 try{
  await page.addInitScript(()=>{
   window.losses=[]
   new MutationObserver(()=>{
    const notice=document.querySelector('#answerLoss')
    if(notice&&!notice.hidden)window.losses.push(notice.getAttribute('aria-label'))
   }).observe(document,{subtree:true,attributes:true,attributeFilter:['hidden']})
  })
  await page.route('http://camino.test/**',route=>route.fulfill({contentType:'text/html',body:served}))
  await page.goto('http://camino.test/Camino.html?nivel='+ (game-1))
  if(shield)await page.evaluate(()=>window.CaminoArmor.configure({crossStoryComplete:true,help:{shield:1}}))
  await page.locator('#start').tap()
  if(await page.locator('#skipHelp').isVisible())await page.locator('#skipHelp').tap()
  const before=await page.evaluate(([index,art])=>window.stageMissedJump(index,art),[index,art])
  const cdp=await page.context().newCDPSession(page)
  const hitbox=await page.locator('#thumb').boundingBox()
  const run=hitbox&&{x:hitbox.x+hitbox.width/2,y:hitbox.y+hitbox.height/2,id:1}
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  if(run)await touch('touchStart',[run])
  await page.waitForFunction(({lives,shield})=>{
   const state=window.jumpState()
   return shield?state.shield===0:state.lives===lives-1
  },before)
  if(!shield)await page.waitForFunction(()=>window.losses.some(x=>x?.startsWith('Golpe. Perdiste una vida.')))
  await page.waitForTimeout(350)
  const impact=await page.evaluate(()=>window.jumpState())
  assert.equal(impact.lives,before.lives-(shield?0:1))
  assert.equal(impact.phase,before.phase)
  if(run)await touch('touchEnd',[])
  await page.locator('#jumpKey').tap()
  if(run)await touch('touchStart',[run])
  await page.waitForFunction(({n,phase})=>{
   const current=window.jumpState()
   return current.n>n||current.phase>phase
  },impact)
  if(run)await touch('touchEnd',[])
  const recovered=await page.evaluate(()=>window.jumpState())
  assert.equal(recovered.lives,impact.lives)
  assert.deepEqual(errors,[])
  return {game,index,art,shield,before,impact,recovered,build}
 }finally{await page.close()}
}

;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
  for(const target of [[2,2,'rail'],[12,22,'crate'],[27,6,'crate'],[39,5,'stone']]){
   const hit=await test(browser,target,false)
   const armored=await test(browser,target,true)
   writeFileSync(dir+'/'+target[0]+'.json',JSON.stringify({hit,armored},null,2))
   console.log(target[0],'missed jump, one heart, shield, and successful retry passed')
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
