const num=+process.argv[2], count=+process.argv[3]
const fs=require('fs'), z=require('zlib'), {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader',...(process.env.FLAT?['--disable-webgl']:[])]})
 try{
 const p=await b.newPage({viewport:{width:390,height:744},hasTouch:true,isMobile:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const dir=process.env.DIR||'/tmp/history'+num;fs.mkdirSync(dir,{recursive:true})
 await p.exposeFunction('saveShot',(key,png)=>fs.writeFileSync(dir+'/'+key+'.png',Buffer.from(png.split(',')[1],'base64')))
 const inject=`window.check=async({path,stage})=>{
 const calls=[],seen=[],shots=new Set()
 speechSynthesis.speak=u=>calls.push([game.s.n,u.lang,u.text])
 el('start').click();el('skipHelp').click()
 let time=performance.now(),tick=0,after=null
 async function paint(key){
 if(shots.has(key))return
 shots.add(key)
 // Advance particle clocks for simulated frames between snapshots.
 for(const b of bursts){
  if(b.born!==undefined)b.elapsed=(tick-b.born)*1000/120
 }
 if(dissolve)dissolve=undefined
 prev=time+=80;lastPaint='';acc=-1;frame(prev);acc=0
 await window.saveShot(key,canvas.toDataURL())
 }
 enterRoad()
 if(!bonus)throw Error('missing challenge')
 const level=bonus
 for(let [n,x,k] of stage){
   if(!n)level.jump()
   else if(n<0)level.down()
   else while(n-->0&&!level.s.done){
    if(tick%120===0)await paint('stage-'+String(tick).padStart(5,'0'))
    tick++;race.tick(1/120/race.s.wave);level.step(1/120,x,!!k);bankChanges()
    for(const b of bursts)b.born??=tick
   }
 }
 return {calls,done:level.s.done&&!bonus,coins:game.s.coins,shots:shots.size,tick}
 };function frame(ms)`
 const html=fs.readFileSync('Camino.html','utf8').replace("new URLSearchParams(location.search)","new URLSearchParams('nivel="+(num-1)+"&reto=1')").replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,inject)
 await p.setContent(html)
 const data=JSON.parse(z.gunzipSync(fs.readFileSync('journeys/a1-logs/'+num+'.json.gz')))
 const result=await p.evaluate(v=>check(v),data)
 fs.writeFileSync(dir+'/results.json',JSON.stringify(result,null,2))
 console.log(num,result.done,result.shots,result.tick);assert.deepEqual(errors,[]);assert(result.done)
 }finally{await b.close()}
})()
