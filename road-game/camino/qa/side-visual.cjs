const num=+process.argv[2], count=+process.argv[3]
const fs=require('fs'), z=require('zlib'), {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader',...(process.env.FLAT?['--disable-webgl']:[])]})
 try{
 const p=await b.newPage({viewport:{width:390,height:744},hasTouch:true,isMobile:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const dir=process.env.DIR||'/tmp/qa'+num;fs.mkdirSync(dir,{recursive:true})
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
 if(sideMode&&main&&n<0&&!bonus&&!game.s.done){const s=game.s,b=game.goal();if(b&&b[3]!=='wrong'&&Math.abs(b[0]-s.x)<1.5)await paint(String(s.n+1).padStart(2,'0')+'-'+s.phase+'-B')}
 if(!n)controls().jump()
 else if(n<0){
 const {phase,n:idx}=game.s
 controls().down()
 if(main&&(game.s.phase!==phase||game.s.n!==idx||game.s.done)){
  if(after)await paint(after.key)
  after={at:tick+24,key:String(idx+1).padStart(2,'0')+'-'+phase+'-C'}
 }
}
 else while(n-->0){
 if(main&&game.task()[0]===journeyGuide[course.id][0]&&!travelled.has(game.s)){enterRoad();await runPath(stage,false);if(bonus)throw Error('challenge incomplete')}
 const g=controls(),s=g.s
 if(main){
 if(s.valley&&s.arena)await paint('seal-'+s.counters+'-'+(s.arena<1.1?'warning':s.arena<2?'strike':'landing'))
 if(s.peak&&s.cart)for(const [j,x] of s.rails.entries())if(Math.abs(s.x-x)<.1||Math.abs(s.x-x+2.7)<.1)await paint('train-'+j+(x-s.x>1?'-approach':'-jump'))
 const b=game.goal(),d=!sideMode&&b?b.z+s.n*28-s.z:b?Math.hypot(b[0]+s.pushed-s.x,b[1]-s.y):null
 if(b&&(sideMode||d<5.25)){
 const key=String(s.n+1).padStart(2,'0')+'-'+s.phase
 if(!shots.has(key+'-A')){
 await paint(key+'-A')
 seen.push({key,word:game.task()[0],art:b.art||b[2],voice:el('voice').innerText,spoken:calls.filter(a=>a[0]===s.n&&a[2].toLowerCase().includes(game.task()[0].toLowerCase()))})
 }
 if(d<1.75||b[3]==='attract'&&d<3||b[3]==='toss'&&Math.abs(b[4]-s.x)<1.5||b[3]==="throw"&&d<10)await paint(key+'-B')
 }
 }else{
 if(tick%100===0)await paint('stage-'+String(tick).padStart(5,'0'))
 }
 const old=s.phase,idx=s.n
 tick++;race.tick(1/120/race.s.wave);g.step(1/120,x,!!k);bankChanges();for(const b of bursts)b.born??=tick
 if(main&&(s.phase!==old||idx!==s.n||s.done)&&after){await paint(after.key);after=null}
 if(main&&(s.phase!==old||idx!==s.n||s.done))after={at:tick+30,key:String(idx+1).padStart(2,'0')+'-'+old+'-C'}
 if(after&&tick===after.at){await paint(after.key);after=null}
 }
 }
 }
 await runPath(path,true);if(after)await paint(after.key)
 return {seen,calls,done:game.s.done,awarded:game.s.awarded,shots:shots.size}
 };function frame(ms)`
 const html=fs.readFileSync('Camino.html','utf8').replace("new URLSearchParams(location.search)","new URLSearchParams('nivel="+(num-1)+"')").replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,inject)
 await p.setContent(html)
 const data=JSON.parse(z.gunzipSync(fs.readFileSync('journeys/a1-logs/'+num+'.json.gz')))
 const result=await p.evaluate(v=>check(v),data)
 fs.writeFileSync(dir+'/results.json',JSON.stringify(result,null,2))
 console.log(result.seen.length,result.shots,result.done,result.awarded,'silent',Array.from(new Set(result.seen.filter(x=>!x.spoken.length).map(x=>x.word))))
 assert.deepEqual(errors,[]);assert(result.done&&result.awarded===count)
 assert(result.seen.every(x=>x.voice.includes(x.word)&&x.spoken.length))
 }finally{await b.close()}
})()
