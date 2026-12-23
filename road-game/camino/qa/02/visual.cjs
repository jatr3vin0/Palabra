const fs=require('fs'), z=require('zlib'), {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader',...(process.env.FLAT?['--disable-webgl']:[])]})
 try{
 const p=await b.newPage({viewport:{width:390,height:744},hasTouch:true,isMobile:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const dir=process.env.DIR||'/tmp/qa2';fs.mkdirSync(dir,{recursive:true})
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
 async function runPath(rows,main){
 for(let [n,x,k] of rows){
 if(!n)controls().jump()
 else if(n<0)controls().down()
 else while(n-->0){
 if(main&&game.s.n===0&&!travelled.has(game.s)){enterRoad();await runPath(stage,false);if(bonus)throw Error('river incomplete')}
 const g=controls(),s=g.s
 if(main){
 const b=game.goal(),d=b?s.n*28+b.z-s.z:null
 if(!s.well&&b&&d<=5.2){
 const key=String(s.n+1).padStart(2,'0')+'-'+s.phase
 if(!shots.has(key+'-A')){
 await paint(key+'-A')
 seen.push({key,word:game.task()[0],art:b.art,voice:el('voice').innerText,spoken:calls.filter(a=>a[0]===s.n&&a[2].toLowerCase().includes(game.task()[0].toLowerCase()))})
 }
 if(d<1.22)await paint(key+'-B')
 }
 }else{
 for(const o of g.objects)if(!o.used&&o.z-s.z<5.4&&o.z>=s.z)await paint('river-'+String(o.z).padStart(3,'0'))
 if(s.tunnel)await paint('tunnel')
 }
 const old=s.phase,idx=s.n
 tick++;race.tick(1/120/race.s.wave);g.step(1/120,x,!!k);bankChanges();for(const b of bursts)b.born??=tick
 if(main&&s.phase!==old&&idx===s.n)after={at:tick+30,key:String(idx+1).padStart(2,'0')+'-'+old+'-C'}
 if(after&&tick===after.at){await paint(after.key);after=null}
 }
 }
 }
 await runPath(path,true)
 return {seen,calls,done:game.s.done,awarded:game.s.awarded,shots:shots.size}
 };function frame(ms)`
 const html=fs.readFileSync('Camino.html','utf8').replace("new URLSearchParams(location.search)","new URLSearchParams('nivel=1')").replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,inject)
 await p.setContent(html)
 const data=JSON.parse(z.gunzipSync(fs.readFileSync('journeys/a1-logs/2.json.gz')))
 const result=await p.evaluate(v=>check(v),data)
 fs.writeFileSync(dir+'/results.json',JSON.stringify(result,null,2))
 console.log(result.shots,result.done,result.awarded,'silent',Array.from(new Set(result.seen.filter(x=>!x.spoken.length).map(x=>x.word))))
 assert.equal(result.seen.length,54);assert.deepEqual(errors,[]);assert(result.done&&result.awarded===25)
 assert(result.seen.every(x=>x.voice.includes(x.word)&&x.spoken.length))
 }finally{await b.close()}
})()
