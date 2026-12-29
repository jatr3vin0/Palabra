// Fresh input probes. Never used in the blind run. Clip identities and DOM names stand in for memory.
const fs=require('fs'),pw=require('playwright'),clips=require('../../../public/voice-clips/manifest.json').clips
const files=Object.fromEntries(Object.values(clips).flatMap(v=>Object.entries(v).map(([es,path])=>[path,es])))
const dir=__dirname+'/.work/people/'
fs.mkdirSync(dir,{recursive:true})
const people={five:['webkit',375,560,'girl'],six:['chromium',360,640,'boy'],eight:['webkit',741,323,'girl'],teen:['webkit',860,370,'boy'],adult:['webkit',430,790,'girl']}
async function probe(name){
 const [kit,width,height,hero]=people[name.replace('again','')]
 const b=await pw[kit].launch(kit==='chromium'?{executablePath:'/usr/bin/chromium'}:{})
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const log={name,kit,width,height,hero,shots:[],actions:[]},sleep=t=>p.waitForTimeout(t)
 p.setDefaultTimeout(2800)
 await p.addInitScript(files=>{
  window.heard=[]
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(){
   const es=files[this.src.split('/voice-clips/')[1]?.split('?')[0]]
   if(es&&!this.listening){
     this.listening=true
     for(const act of ['playing','ended','error'])this.addEventListener(act,()=>{
       const word=files[this.src.split('/voice-clips/')[1]?.split('?')[0]]
       if(word)heard.push([act,word,Math.round(performance.now())])
     })
   }
   return play.call(this)
  }
 },files)
 const snap=async(label,delay=140)=>{
  await sleep(delay)
  const id=name+'-'+String(log.shots.length).padStart(2,'0')+'-'+label
  await p.screenshot({path:dir+id+'.jpg',quality:79,timeout:9000})
  log.shots.push(id)
 }
 const touch=async(sel,n=1,hold=0)=>{
  const a=p.locator(sel).first();await a.waitFor()
  const r=await a.boundingBox();if(!r)return
  const x=r.x+r.width/2,y=r.y+r.height/2
  log.actions.push([Date.now()-start,sel,n,hold])
  if(hold){await p.mouse.move(x,y);await p.mouse.down();await sleep(hold);await p.mouse.up()}
  else for(let k=0;k<n;k++)await p.touchscreen.tap(x,y)
 }
 const start=Date.now()
 try{
 if(name==='five')await p.route('**/voice-clips/**/*.mp3*',r=>r.abort())
 await p.goto(process.env.QUEST_URL,{timeout:24000})
 await p.locator('[data-pilgrim]').first().waitFor({timeout:15000})
 await snap('title',850)
 if(name==='adult'){
   await touch('[data-pilgrim=boy]');await sleep(180)
   for(let i=1;i<=await p.locator('.pal-tint').count();i++)await touch('[aria-label="Color '+i+'"]')
 }
 await touch('[data-pilgrim='+hero+']');await snap('ready',360);await touch('.pal-next',name==='six'?4:1)
 let last='',stale=0,miss=false,out=false,played=false,repeat=0,seen={}
 for(let i=0;i<100;i++){
  await sleep(name==='adult'?490:210)
  const v=await p.evaluate(()=>{
   const e=[...document.querySelectorAll('[data-meet]')].at(-1)
   return [e?.dataset.meet,e?.dataset.now,e?.dataset.step,!!document.querySelector('[data-path]'),heard.filter(h=>h[0]==='ended').at(-1)?.[1]]
  })
  const [stage,word,step,road]=v
  if(road){
    await snap('road',1650)
    const left='[data-path] [aria-label=Izquierda]'
    if(await p.locator(left).count()){
     await touch(left,6);await snap('six-taps')
     await touch(left,1,900);await snap('held')
    }
    played=true;break
  }
  if(!stage){
    if(await p.locator('.pal-next').count()&&i>6){await touch('.pal-next');await sleep(500)}
    if(await p.locator('[data-journey=barrier] button').count())await touch('[data-journey=barrier] button:last-child')
    continue
  }
  const id=[stage,word,step].join('/')
  if(id===last){if(++stale>13)break;if(stale%5!==0)continue}
  else {last=id;stale=0}
  if(!seen[stage]||stage==='basics'||stage==='find'&&step==='3')await snap(stage)
  seen[stage]=true
  if(name.startsWith('teen')&&!out&&await p.locator('[aria-label=Salir]').count()){
    await touch('[aria-label=Salir]');out=true;await snap('left',640);continue
  }
  const n=name==='six'?4:1
  if(stage==='basics'){if(!await p.locator('[data-meet=basics][data-now="'+word+'"]').count())continue;await touch('[aria-label="'+word+'"]',n);continue}
  if(stage==='see'){if(name!=='adult'&&await p.locator('[data-word]').count())await touch('[data-word]',n);continue}
  if(stage==='how'){await touch(name.startsWith('teen')?'[data-skip]':'[aria-label=Jugar]');continue}
  if(stage==='find'||stage==='recap'){
   const key=stage==='find'?'data-find':'data-match'
   if(name==='adult'&&!repeat++){await touch(stage==='find'?'[data-meet=find] button':'[data-replay]')}
   if(name!=='six'&&name!=='five')await sleep(780)
   const heard=await p.evaluate(()=>window.heard.filter(h=>h[0]==='ended').at(-1)?.[1])
   let sel='['+key+'="'+word+'"]'
   if(!miss&&['adult','six','five'].includes(name)){miss=true;sel='['+key+']:not('+sel+')'}
   if(name==='five')sel='['+key+']'
   log.actions.push([stage,word,heard||null,word===heard?'clip':'fixture/guess'])
   await touch(sel,n)
   if(sel.includes('not')||name==='five'&&step==='0')await snap('feedback',260)
  }
 }
 log.played=played
 if(!played)await snap('stop')
 }catch(e){log.error=e.message.slice(0,190);await snap('error')}
 finally{
 log.media=await p.evaluate(()=>window.heard).catch(()=>[])
 fs.writeFileSync(dir+name+'.json',JSON.stringify(log))
 console.log(name,log.shots.length,log.played,log.media?.length,log.error||'')
 await b.close()
 }
}
;(async()=>{for(const name of process.argv.slice(2).length?process.argv.slice(2):Object.keys(people))await probe(name)})()
