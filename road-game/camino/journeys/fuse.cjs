const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:390,height:744},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const html=fs.readFileSync('Camino.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`window.testFuse=(op)=>{
 if(!op){
  window.calls=[];speechSynthesis.speak=v=>window.calls.push(v.text)
  el('start').click();el('skipHelp').click();enterRoad()
  bonus.s.z=39
 }
 const stage=bonus,s=stage.s
 if(op===2)stage.down()
 for(let i=0;i<(op===1?340:op===2?3:op===3?450:1);i++)stage.step(1/120,0,false)
 if(op>=2)for(const b of bursts)b.elapsed=135
 acc=-1;frame(performance.now());acc=0
 return {z:s.z,coins:s.gold,hp:s.deaths,tip:s.tip,fx:bursts.map(b=>b.kind),spoken:window.calls,fuse:s.fuse}
 };function frame(ms)`)
 await p.route('http://test.local/**',r=>r.fulfill({contentType:'text/html',body:html}))
 for(const op of [2,3]){
  await p.goto('http://test.local/?nivel=0&reto=1')
  const tick=i=>p.evaluate(i=>testFuse(i),i)
  await tick(0)
  const before=await tick(1)
  console.log(before)
  assert((await p.locator('#voice').innerText()).includes('Gira o esquiva'))
  assert(before.z<50&&before.fuse>0&&before.spoken.some(x=>x.includes('Explota')))
  await p.screenshot({path:'/tmp/fuse.png'})
  const after=await tick(op)
  console.log(after)
  assert(after.fx.includes(op===2?'counter':'blast'))
  assert.equal(after.hp,op===2?0:1)
  assert.equal(after.coins-before.coins,op===2?5:0)
  await p.screenshot({path:'/tmp/blast'+op+'.png'})
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
