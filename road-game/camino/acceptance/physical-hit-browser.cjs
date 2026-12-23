const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {readFileSync,mkdirSync,writeFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const path=require('node:path')
const input=require('./fixtures/heart-inputs.json')
const html=readFileSync('Camino.html','utf8')
const build=createHash('sha256').update(html).digest('hex')
const out=path.join(__dirname,'evidence','physical-hit-'+build.slice(0,8))
mkdirSync(out,{recursive:true})

const observer=`
let hitEvent=null
function observePhysicalHit(kind,data){
 if(kind==='heartHit')hitEvent=data
}
Object.defineProperty(window,'runPhysicalInputs',{value:steps=>{
 const road=controls()
 const state=()=>({lives:game.s.lives,shield:game.s.shield,deaths:game.s.deaths,time:road.s.t,tip:road.tip})
 function apply(action){
  const before=state()
  action()
  if(hitEvent)return {event:hitEvent,before,after:state()}
 }
 for(const [n,axis,held] of steps){
  let hit
  if(n===0)hit=apply(()=>road.jump())
  else if(n<0)hit=apply(()=>road.down())
  else for(let frame=0;frame<n&&!hit&&!game.s.done;frame++)hit=apply(()=>road.step(1/120,axis,!!held))
  if(hit)return hit
  if(game.s.done||!bonus)break
 }
 return {event:hitEvent,after:state()}
}})
`
const served=html.replace(/function emit\(kind\s*,data\s*\)\{/, '$&\n observePhysicalHit(kind,data)')
 .replace('else if(active&&(!assistedRoad()', 'else if(active&&!window.runPhysicalInputs&&(!assistedRoad()')
 .replace('else if(active&&bonus&&(pos.wellOpening','else if(active&&!window.runPhysicalInputs&&bonus&&(pos.wellOpening')
 .replace(/<\/script><\/html>\s*$/,observer+'</script></html>')

async function run(browser,index){
 const page=await browser.newPage({viewport:{width:390,height:744},isMobile:true,hasTouch:true})
 const record={game:index+1,build,errors:[]}
 page.on('pageerror',error=>record.errors.push(error.message))
 try{
  await page.route('http://camino.test/**',r=>r.fulfill({contentType:'text/html',body:served}))
  await page.goto('http://camino.test/Camino.html?nivel='+index+'&reto=1')
  await page.locator('#start').tap()
  if(await page.locator('#skipHelp').isVisible())await page.locator('#skipHelp').tap()
  const hit=record.hit=await page.evaluate(parts=>window.runPhysicalInputs(parts),input[index].parts)
  assert(hit.event,'The recorded route did not reach a physical hit')
  assert.equal(hit.after.lives,hit.before.lives-1)
  assert.equal(hit.after.deaths,hit.before.deaths+1)
  assert.equal(hit.event.lives,hit.after.lives)
  assert.equal(await page.locator('#heartLossText').textContent(),'Golpe · −1 vida')
  assert.equal(await page.locator('#hearts').getAttribute('aria-label'),hit.after.lives+(hit.after.lives===1?' vida':' vidas'))
  assert.deepEqual(record.errors,[])
  record.passed=true
 }catch(error){record.failure=error.message;process.exitCode=1}
 finally{
  console.log(index+1,record.passed?'passed':'OPEN',record.failure??'')
  writeFileSync(path.join(out,String(index+1).padStart(2,'0')+'.json'),JSON.stringify(record,null,2))
  await page.close()
 }
}

;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 let i=+(process.env.CAMINO_FIRST??1)-1
 const end=+(process.env.CAMINO_LAST??40)
 try{await Promise.all(Array.from({length:4},async()=>{while(i<end)await run(browser,i++)}))}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
