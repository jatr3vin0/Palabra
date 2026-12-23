const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
for(const level of [0,1,2]){
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
await p.setContent(fs.readFileSync('Camino.html','utf8').replace('new URLSearchParams(location.search)','new URLSearchParams("nivel='+level+'")').replace(/function frame\(ms *\)/,'window.check=()=>({game,bonus,active,controls});function frame(ms)'))
p.setDefaultTimeout(3000)
await p.locator('#start').tap()
for(let j=0;j<3;j++)await p.locator('#nextHelp').tap()
await p.waitForTimeout(400)
const shot=async name=>p.screenshot({path:'/tmp/'+name+'.png'})
await shot('start'+level)
if(level<2){
 const z=()=>p.evaluate(()=>check().controls().s.z)
 const pos=await z()
 await p.waitForTimeout(280)
 assert.equal(await z(),pos)
 await p.mouse.move(194,501);await p.mouse.down();await p.waitForTimeout(880);await p.mouse.up()
 const moved=await z()
 assert(moved>pos)
 await p.waitForTimeout(280);assert.equal(await z(),moved)
 if(level===1){
  await p.evaluate(()=>{const s=check().bonus.s;s.z=103;s.x=1.8;s.crumbs=0})
  await p.mouse.down();await p.waitForTimeout(1100);await p.mouse.up()
  await shot('ducks')
  await p.locator('#feed').tap()
  await p.evaluate(()=>{const g=check().bonus;for(let j=0;j<700;j++)g.step(1/120,0,false)})
  await p.locator('#feed').tap()
  assert(await p.evaluate(()=>check().bonus.objects.filter(o=>o.k==='duck').every(o=>o.used)&&!check().bonus.s.deaths))
 }
}
assert.deepEqual(errors,[])
await p.close()
console.log(level,'ok')
}
}finally{await b.close()}
})()
