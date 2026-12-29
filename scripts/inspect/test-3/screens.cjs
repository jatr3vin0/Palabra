// Direct fixture launches. Browser inputs after launch use the visible control.
const fs=require('fs'),pw=require('playwright')
const dir=__dirname+'/.work/screens'
fs.mkdirSync(dir,{recursive:true})
const profiles={
 S:['webkit',375,560,667,300,'boy'],
 A:['webkit',430,790,860,370,'girl'],
 B:['chromium',360,640,640,320,'boy']
}
async function sweep(key){
 const [engine,w,h,x,y,who]=profiles[key],b=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROME||'/usr/bin/chromium'}:{})
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:w,height:h},serviceWorkers:'block'})
 p.setDefaultTimeout(2200)
 let log=[],problems=[],o='p',events=[]
 const only=process.env.ONLY
 if(only&&fs.existsSync(dir+'/'+key+'.json')){
   const saved=JSON.parse(fs.readFileSync(dir+'/'+key+'.json'))
   log=saved.log.filter(r=>!r.id.endsWith('-parent'));events=saved.events;problems=saved.problems.filter(r=>r[1]!==only)
 }
 p.on('pageerror',e=>problems.push(e.message.slice(0,120)))
 const wait=ms=>p.waitForTimeout(ms)
 const size=async a=>{o=a;await p.setViewportSize(a==='p'?{width:w,height:h}:{width:x,height:y});await wait(240)}
 const shot=async(name,delay=135)=>{
  await wait(delay)
  const id=key+o+'-'+name
  const stats=await p.evaluate(()=>{
   const all=[...document.querySelectorAll('button,[role=button],summary,[data-path] .pal-pad > [role=img]')]
   const sizes=[],small=[],blocked=[],unlabeled=[],crop=[]
   for(const el of all){
    const r=el.getBoundingClientRect(),a=r.left+r.width/2,b=r.top+r.height/2
    if(r.width<2||r.height<2||a<0||a>innerWidth||b<0||b>innerHeight)continue
    const front=document.elementFromPoint(a,b)
    if(!el.contains(front)){blocked.push(all.indexOf(el));continue}
    let label=el.getAttribute('aria-label')||el.dataset.option||el.dataset.game||'#'+all.indexOf(el)
    const side=Math.round(Math.min(r.width,r.height))
    if(side<44)small.push([label,side])
    if(!el.getAttribute('aria-label')&&!el.innerText?.trim()&&!el.querySelector('img[alt]:not([alt=""])'))unlabeled.push(label)
    if(r.left < -1||r.top < -1||r.right>innerWidth+1||r.bottom>innerHeight+1)crop.push(label)
    sizes.push(side)
   }
   return {width:innerWidth,height:innerHeight,screen:document.body.dataset.screen,stage:document.querySelector('[data-stage]')?.dataset.stage,page:document.querySelector('[data-journey]')?.dataset.journey,station:document.querySelector('[data-station-id]')?.dataset.stationId,game:[...document.querySelectorAll('[data-game]')].map(e=>e.dataset.game),tested:sizes.length,small,unlabeled,crop,behind:blocked.length}
  })
  log.push({id,...stats})
  await p.screenshot({path:dir+'/'+id+'.jpg',quality:77,timeout:10000})
 }
 const tap=async(sel,optional=false)=>{
  const el=p.locator(sel).first()
  events.push([log.at(-1)?.id,sel]);if(!await el.count()){if(!optional)problems.push([o,log.at(-1)?.id,sel,'absent']);return false}
  try{
   if(sel.includes('¡Vamos!')){
    const z=await el.boundingBox()
    await p.touchscreen.tap(z.x+z.width/2,z.y+z.height/2)
   }else if(key==='S')await el.tap({timeout:1600})
   else{
    await el.scrollIntoViewIfNeeded({timeout:950})
    const z=await el.boundingBox()
    await p.touchscreen.tap(z.x+z.width/2,z.y+z.height/2)
   }
   await wait(80);return true}
  catch{problems.push([o,log.at(-1)?.id,sel,'tap timeout']);return false}
 }
 const hub=async(full=true)=>{
  await p.evaluate(([who,full])=>{
   const q=__quest,s=q.save()
   q.closeAll()
   Object.assign(s,{gender:who,bag:[],basics:1,stage:full?2:0,cross:full,route:full?40:0,coins:full?999999:0,
   stops:full?Object.fromEntries(q.stations.map(x=>[x.id,3])):{},
   gear:full?Object.fromEntries(['belt','shoes','shield','sword','helmet','breastplate'].map(k=>[k,8])):{}})
   q.hub()
  },[who,full]);await wait(190)
  await p.evaluate(()=>__quest.closeAll());await wait(120)
 }
 const open=async(k,v,name=k,ms=230)=>{
   await p.evaluate(()=>__quest.closeAll());await wait(70)
   await p.evaluate(([k,v])=>__quest.engage(k,v??undefined),[k,v]);await shot(name,ms)
 }
 const digits=async value=>{
   for(const d of String(value)){const el=p.locator('[data-key="'+d+'"]');if(!await el.count())return;await el.tap({timeout:1600})}
 }
 const block=async(label,fn)=>{if(only&&only!==label)return;try{await fn()}catch(e){problems.push([o,label,e.name])}
   fs.writeFileSync(dir+'/'+key+'.json',JSON.stringify({log,problems,events}));console.log(key,o,label,log.length,problems.length)}
 try{
 if(key==='B')await p.addInitScript(()=>{localStorage['palabra.quest.engage.v1']=JSON.stringify({v:1,words:{},ink:20})})
 await p.goto(process.env.QUEST_URL,{timeout:25000})
 await p.waitForFunction(()=>window.__quest,null,{timeout:25000})
 for(const a of 'pl'){
  await size(a)
  await block('beginner',async()=>{
   await hub(false);await shot('hub')
   await open('barrier')
   await open('settings')
   for(const s of ['effects','music','pad','speed'])await tap('[data-option='+s+']')
   await shot('options')
   for(const line of ['Nada','Poco','Algo','Mucho'])await tap('[data-journey=settings] button:has-text("'+line+'")')
   await shot('immersion')
   await tap('[data-journey=settings] [data-close]')
   await open('settings',null,'reopen')
   await tap('[data-people]');await shot('players')
   await tap('[data-player=new]');await shot('animals')
   await tap('[data-players] [data-close]');await tap('[data-players] [data-close]')
   await open('shop',null,'empty')
   for(const s of ['belt','sword','shield','shoes','helmet','breastplate']){
     if(await tap('[data-slot='+s+']'))await shot('try-'+s)
   }
   await tap('[data-forge]');await shot('locked')
   await open('bakery',null,'broke');await tap('[data-buy=pan]');await shot('declined')
   await tap('[data-packed]');await open('album',null,'emptybook')
  })
  await block('stations',async()=>{
    if(key==='A'&&a==='p'){
      const ids=await p.evaluate(()=>__quest.words.map(w=>w.id))
      await p.addInitScript(ids=>{
        const words=Object.fromEntries(ids.map(id=>[id,{col:1,g:[],h:'111',e:3,c:3,m:0,pk:5,ret:1,r14:1,lc:Date.now()}]))
        localStorage['palabra.quest.engage.v1']=JSON.stringify({v:1,words,ink:10})
      },ids)
      await p.reload({timeout:30000})
      await p.waitForFunction(()=>window.__quest,null,{timeout:18000})
      await p.evaluate(()=>{__quest.fresh(40);__quest.copyNow()})
      await p.reload({timeout:30000})
      await p.waitForFunction(()=>window.__quest,null,{timeout:18000})
    }
    await hub()
    for(let i=0;i<41;i++){
     await p.evaluate(i=>{const q=__quest;q.setRoute(i);q.openStation(i)},i)
     await p.waitForFunction(i=>document.querySelector('[data-station-id]')?.dataset.stationId===String(__quest.stations[i].id),i)
     await shot('stop'+String(i+1).padStart(2,'0'),90)
     if(i<3||i===40){
      await tap('[data-station-id] [aria-label=Escuchar]')
      await tap('[data-station-id] button:has-text("Volver")')
      await p.evaluate(i=>__quest.openStation(i),i)
      await shot('return'+(i+1))
     }
    }
    await tap('[data-station-id] button:has-text("Volver")')
    if(key==='A'){
      const games=log.filter(r=>r.id.startsWith(key+o+'-stop')).map(r=>r.game)
      await p.evaluate(gs=>{
        const q=__quest,s=q.save();s.cleared={}
        gs.forEach((games,i)=>games.forEach(g=>{for(let n=1;n<=10;n++)s.cleared[q.stations[i].id+'|'+g+'|'+n]=3}))
        q.setRoute(40);q.openStation(40)
      },games)
      await shot('replay-all');await tap('[data-station-id] button:has-text("Volver")')
    }
    await shot('endhub',600)
    await open('world')
    await tap('[data-place="1"]');await shot('oldplace')
    await tap('[aria-label="¡Vamos!"]');await shot('oldtown',950)
  })
  await block('progress',async()=>{
   await hub()
   await open('camino');await tap('[data-units]');await shot('units')
   await tap('[data-journey=progress] [data-close]');await tap('[data-practice]');await shot('practice')
   await open('missions')
   if(key==='S'){
    for(let page=0;page<5;page++){
     for(const el of await p.locator('[data-mission]').all()){
       await el.tap();await wait(50)
       if(await p.locator('[data-topic]').count())await p.locator('[data-topic]').last().tap()
     }
     await shot('missions'+page);await tap('[data-mission-next]',true)
    }
   }
   for(let i=0;i<3;i++)if(await tap('[data-mode="'+i+'"]',true))await shot('mode'+i)
   await tap('[data-mission-next]',true);await shot('more')
   await tap('[data-mission-prev]',true)
   await open('league');if(await tap('[data-standing]',true))await shot('ranking')
   await open('album')
   if(await tap('[data-more-cards]',true))await shot('collection')
   if(await tap('[data-craft]',true))await shot('craft')
   if(await tap('[data-collected]',true))await shot('collectionlisten')
   await tap('[data-album-prev]',true);await shot('albumprev')
   await open('rest');await open('letter');await open('picker')
   if(key==='B'){
     await hub()
     await open('rest',null,'restclear',3300)
     await open('letter',null,'letterclear',3200)
     await open('picker',null,'pickerclear',3200)
   }
  })
  await block('rewards',async()=>{
   await hub()
   await open('shop');await tap('[data-slot=helmet]');await shot('max')
   await open('forge');await open('bakery')
   for(const item of await p.locator('[data-buy]').evaluateAll(xs=>xs.map(e=>e.dataset.buy)))await tap('[data-buy='+item+']')
   await shot('food');await tap('[data-packed]')
   await open('card');await open('daily');await open('cross');await open('celeste',null,'city',950)
   await open('visitor');await hub();await open('chest')
   await tap('[aria-label=Abrir]');await shot('inside',800)
   await tap('[data-stage=chest] button:has-text("Genial")')
   await hub();await open('gate');await open('palace',null,'castle',1000)
   for(const v of ['forge','food','view','wonders','cards','exit']){
    await open('palace',v,'palace-'+v,330)
    if(key!=='S'){
     await p.evaluate(()=>{const s=__quest.scene();for(let i=0;i<210&&document.body.dataset.screen==='palace';i++)s.update(.05)})
     await shot('palace-dest-'+v,500)
    }
   }
   await hub()
   for(const id of await p.evaluate(()=>__quest.villages.map(v=>v.id))){
    await open('village',id,'village-'+id,440);await tap('[aria-label="Salir de la aldea"]')
   }
  })
  await block('parents',async()=>{
   await hub();await open('parent')
   if(await p.locator('[data-sum]').count()){
    const answer=async()=> (await p.locator('[data-sum]').innerText()).match(/\d+/g).reduce((a,b)=>a*b,1)
    await digits('0'.repeat(String(await answer()).length));await shot('sum-error')
    await digits(await answer());await shot('newpin')
   }
   if(!global.pin)global.pin=Math.floor(Math.random()*9000)+1000
   await digits(global.pin);await shot('parents')
   if(key!=='S'){
     for(let j=0;j<3;j++){
      const el=p.locator('button:has-text("Listo")').last()
      if(!await el.count())break
      await p.evaluate(i=>{
        const b=[...document.querySelectorAll('button')],k=b.findIndex(x=>x.hasAttribute('data-keep'))
        if(k>=3){const e=b[k-3+i];if(e&&!e.hasAttribute('data-keep')&&!e.textContent.includes('Borrar'))e.click()}
      },j)
     }
     await shot('parent-changes')
   }
   for(const t of ['Borrar progreso','Borrar todo']){
     if(await tap('button:has-text("'+t+'")')){
       await shot(t.endsWith('todo')?'confirm-all':'confirm-one');await tap('dialog button:has-text("Volver")')
     }
   }
   await shot('cancel')
   await p.evaluate(()=>{__quest.copyNow()})
   await tap('[data-keep=page]');await shot('copies')
   if(await tap('[data-copy] button',true)){await shot('restore');await tap('[data-keep=yes] + button')}
   await open('parent',null,'pin')
   await digits('0000');await shot('pin-error')
   await tap('[data-key="?"]');await shot('reset')
   await hub()
  })
 }
 }finally{await b.close()}
}
;(async()=>{for(const k of process.argv[2]||'SAB')await sweep(k)})()
