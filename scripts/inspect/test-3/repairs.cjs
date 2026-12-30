// Fresh disposable profiles. Diagnostic scene entry, visible interactions within the scene.
const fs=require('fs'),pw=require('playwright'),assert=require('node:assert/strict')
const dir=__dirname+'/.work/after/'
fs.mkdirSync(dir,{recursive:true})
async function check(p,key){
 const wait=ms=>p.waitForTimeout(ms),el=s=>p.locator(s).last()
 const tap=async s=>{await el(s).tap();await wait(95)}
 const shot=async name=>{await wait(290);await p.screenshot({path:dir+key+'-'+name+'.jpg',quality:88})}
 const open=async(k,v)=>{await p.evaluate(()=>__quest.closeAll());await wait(100);await p.evaluate(([k,v])=>__quest.engage(k,v),[k,v]);await wait(300)}
 const hub=async()=>{await p.evaluate(()=>{const q=__quest;q.closeAll();q.save().basics=1;q.hub()});await wait(250)}
 const fits=async s=>{const bad=await p.locator(s).evaluateAll(items=>items.filter(a=>{
  const r=a.getBoundingClientRect(),b=a.lastElementChild.getBoundingClientRect()
  return b.bottom>r.bottom+1||b.right>r.right+1||r.width<1||r.height<1
 }).map(a=>a.dataset.option||a.dataset.animal||a.tagName))
 assert.deepEqual(bad,[],key+' '+s+JSON.stringify(bad))}
 if(process.env.SILENT)await p.addInitScript(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!this.src.includes("/voice-clips/"))return play.call(this);setTimeout(()=>{this.dispatchEvent(new Event("playing"));this.dispatchEvent(new Event("ended"))},40);return Promise.resolve()}})
 if(process.argv.includes('title'))await p.route('**/hero/**',async r=>{await new Promise(resolve=>setTimeout(resolve,1500));await r.continue().catch(()=>{})})
 if(process.argv.includes('golden'))await p.addInitScript(()=>localStorage.setItem('palabra.quest.engage.v1',JSON.stringify({v:1,words:{},goldenUntil:Date.now()+90000})))
 await p.goto(process.env.QUEST_URL,{timeout:25000})
 await p.waitForFunction(()=>window.__quest,null,{timeout:25000})
 if(process.argv.includes('title')){
  await p.waitForSelector('[data-pilgrim=girl]')
  await shot('loading')
  await tap('[data-pilgrim=girl]');await wait(2800);await shot('loaded')
  assert.equal(await el('[data-pilgrim=girl]').getAttribute('aria-pressed'),'true')
  return
 }
 if(process.argv.includes('golden')){
  const k=key===667?26:25
  // First fires captured by roads.cjs on routes 26 and 27.
  const camp={k,n:10,t:k===26?60:153,left:2}
  // The notice stands three and a half seconds. It is measured at every picture it is there: on a slow computer it had gone before the test looked once (30 Dec 2026).
  await p.evaluate(()=>{window.__gold={looks:0,bad:[]};const look=()=>{const e=document.querySelector('[data-golden]'),b=e?.previousElementSibling;if(e&&b){const r=e.getBoundingClientRect(),q=b.getBoundingClientRect();__gold.looks++;if(!(r.width>0&&r.bottom<25&&r.left>=q.right&&r.right<=innerWidth))__gold.bad.push([r.left,r.right,r.bottom,q.right].map(Math.round))}requestAnimationFrame(look)};look()})
  await p.evaluate(([camp,k])=>{const q=__quest;q.closeAll();Object.assign(q.save(),{camp,route:k,basics:1});q.path(k)},[camp,k])
  await p.waitForFunction(()=>__gold.looks>5,null,{timeout:24000})
  await p.waitForFunction(()=>!!window.__path?.run&&!__path.run.state().busy,null,{timeout:24000})
  await shot('golden')
  const gold=await p.evaluate(()=>__gold)
  assert.ok(gold.looks>5,'the notice was seen '+gold.looks+' times');assert.deepEqual(gold.bad.slice(0,3),[])
  return
 }
 await p.evaluate(()=>__quest.fresh(1));await hub()
 if(process.argv.includes('review')){
  await p.evaluate(()=>__quest.play('parejas',undefined,undefined,1))
  await p.waitForFunction(()=>!!__quest.session())
  await p.evaluate(()=>{
   const q=__quest,s=q.session()
   for(const [i,w] of q.words.filter(w=>w.emoji).slice(0,18).entries())s.practiced.set(w.id,{...w,right:1,wrong:Number(i===15),hadHelp:i===1||i===15})
   s.end(false)
  })
  await el('[data-review]').waitFor()
  await wait(700);await shot('review')
  assert.equal(await p.locator('[data-result-word] [aria-label="Práctica con ayuda"]').count(),2)
  assert.ok(await p.locator('[data-result-word]').first().locator('[aria-label=Repasar]').count())
  return
 }
 if(process.argv.includes('navigation')){
  await p.evaluate(()=>{const q=__quest;q.fresh(0);q.save().basics=1;q.hub()})
  await wait(1300);await shot('map')
  await open('league');await wait(600);await open('album')
  await wait(700);assert.equal(await p.locator('[data-told*=liga]').count(),0)
  await open('missions');await tap('[data-topic]');await shot('topic')
  await p.evaluate(()=>{const q=__quest;q.fresh(40);q.closeAll();q.setRoute(40);q.save().stops=Object.fromEntries(q.stations.map(s=>[s.id,3]))})
  await open('celeste');await wait(600);await shot('journey-end');await tap('[data-stage=city] [data-next]')
  await wait(700);assert.equal(await p.locator('[data-stage=city]').count(),0)
  await shot('beyond')
 }
 if(process.argv.includes('family')){
  await open('settings');await shot('settings');await fits('[data-option]')
  await tap('[data-option=pad]');await tap('[data-option=speed]')
  await fits('[data-option]');await tap('[data-people]');await tap('[data-player=new]')
  await shot('animals');assert.ok(await p.locator('[data-animal]').count()>=6);await fits('[data-animal]')
  await tap('[data-players] [data-close]');await tap('[data-players] [data-close]')
  await hub();await open('parent')
  const digits=async v=>{for(const x of String(v))await tap('[data-key="'+x+'"]')}
  const sum=async()=> (await el('[data-sum]').innerText()).match(/\d+/g).reduce((a,b)=>a*b,1)
  await digits('0'.repeat(String(await sum()).length));await shot('wrong')
  assert.match(await el('[role=alert]').innerText(),/≠/)
  await digits(await sum());await digits(Math.floor(Math.random()*9000)+1000)
  for(const all of [false,true]){
   await tap('button:has-text("Borrar '+(all?'todo':'progreso')+'")');await shot(all?'erase':'reset')
   assert.match(await el('dialog').innerText(),all?/y copias/:/solo el progreso/)
   assert.ok(await el('dialog button:last-child').evaluate(a=>a.getBoundingClientRect().bottom<=innerHeight))
   await tap('dialog button:has-text("Volver")')
   await p.waitForSelector('dialog',{state:'hidden'})
  }
 }
 if(process.argv.includes("road")||process.argv.includes("movement")){
  if(process.argv.includes("road")){
  await p.evaluate(()=>{const q=__quest;q.fresh(1);q.save().route=0;q.save().basics=1;q.closeAll();q.path(0,false)})
  const root=p.locator('[data-meet=recap]')
  let shown=false
  for(let j=0;j<180&&!await root.count();j++){
   if(await p.locator("[data-path]").count())break
   const stage=await p.evaluate(()=>document.querySelector('[data-meet]')?.dataset.meet)
   if(stage==='find'){
    if(!shown){
     await tap('[aria-label="Ver la imagen"]');await shot('find');shown=true
    }
    await p.evaluate(()=>{const a=document.querySelector('[data-meet=find]');if(a)[...a.querySelectorAll('[data-find]')].find(e=>e.dataset.find===a.dataset.now)?.click()})
   }else if(stage==="see")await p.evaluate(()=>document.querySelector("[data-word]")?.click())
   else if(stage==="how")await p.evaluate(()=>document.querySelector('[data-skip]')?.click())
   await wait(350)
  }
  await root.waitFor({timeout:12000})
  await wait(350);await tap('[aria-label="Ver la imagen"]');await shot('visual')
  const first=await root.getAttribute('data-now')
  await tap('[data-match]:not([data-match="'+first+'"])')
  await p.waitForSelector('[data-correction]',{timeout:9000})
  await wait(2400);assert.equal(first,await root.getAttribute('data-now'));await shot('correct')
  await tap('[data-match="'+first+'"]')
  for(let i=0;i<140&&await root.count();i++){
   await root.evaluate(a=>[...a.querySelectorAll('[data-match]')].find(x=>x.dataset.match===a.dataset.now)?.click()).catch(()=>{})
   await wait(260)
  }
  }else await p.evaluate(()=>{const q=__quest;q.fresh(0);q.save().basics=1;q.closeAll();q.path(0)})
  await p.waitForFunction(()=>!!window.__path?.run&&!__path.run.state().busy&&!__path.run.state().cards,null,{timeout:24000})
  await wait(1000)
  const pos=()=>p.evaluate(()=>{const d=__path.run.debug().s;return [d.n,d.x,d.z]})
  const from=await pos();await shot("ready")
  const pad=el('[data-path] button[aria-label="Acción"]')
  if(await pad.count())assert.ok(await pad.evaluate(b=>{
   const r=b.getBoundingClientRect()
   if(r.width<44||r.height<44||r.bottom>innerHeight)return false
   if(innerWidth<innerHeight)return true
   // The invisible top of the original control must still accept a touch.
   const node=document.elementFromPoint(r.left+r.width/2,r.top-6)
   return node&&node.closest('button')===b
  }))
  const cell='[data-path] button[aria-label=Izquierda]'
  if(!await p.locator("#option-0").count()){await tap(cell)
  // Wait for the step itself, not for a time: a slow computer has painted one single picture after 260 ms.
  await p.waitForFunction(x=>__path.run.debug().s.x<x,from[1],{timeout:9000}).catch(()=>{});await wait(120)
  console.log(key,from,await pos())
  assert.ok((await pos())[1]<from[1])
  await shot("step")}
  if(!process.argv.includes("fork"))return
  for(let i=0;i<180&&!await p.locator('#option-0').count();i++){
   const s=await p.evaluate(()=>__path.run.state())
   const name=s.press.includes('left')?'Izquierda':s.press.includes('right')?'Derecha':'Adelante'
   const target=p.locator('[data-path] button[aria-label="'+name+'"]')
   if(await target.count())await target.evaluate(a=>a.click())
   await wait(350)
  }
  await p.waitForSelector('#option-0',{timeout:4000})
  await wait(950);await shot('choice')
  assert.equal(await p.locator('button[aria-describedby^="option-"]').count(),2)
  await el(cell).press('Enter')
  await wait(1600);await shot('picked')
 }
 if(process.argv.includes('town')){
  await p.evaluate(()=>Object.assign(__quest.save(),{coins:0,gear:{},stage:0,cross:false,bag:[],route:0}))
  await open('shop')
  for(const slot of ['belt','sword','shield','shoes','helmet','breastplate']){
   await tap('[data-slot='+slot+']')
   if(slot==='belt')await shot('belt')
   assert.ok(await el('[data-forge]').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight&&e.getAttribute('aria-label')),slot)
  }
  await tap('[data-forge]');await shot('locked')
  await open('bakery')
  for(const id of await p.locator('[data-buy]').evaluateAll(bs=>bs.map(b=>b.dataset.buy))){
   await tap('[data-buy='+id+']');await p.waitForSelector('[data-buy='+id+'] [data-short]')
   if(id==='pan')await shot('pan')
  }
  await open('chest');await wait(900);await tap('[aria-label=Abrir]');await wait(1280);await shot('reward')
  await open('nochest');await hub();await open('camino');await shot('path')
  await tap('[data-units]');await shot('units')
  await open('missions');await shot('missions')
  await p.evaluate(()=>{__quest.closeAll();__quest.setRoute(3);__quest.openStation(2)})
  await shot('station')
  await p.evaluate(()=>{__quest.closeAll();__quest.setRoute(40)})
  await open('world');await wait(1600)
  await el('[data-place="1"]').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await wait(500)
  await tap('[data-place="1"]');await shot('old')
  await open('celeste');await wait(750);await shot('city')
  for(const id of ['castillo','montes','palacio']){
   await open('village',id);await wait(550);await shot(id)
   await tap('[aria-label=Escuchar]');await tap('[aria-label="Salir de la aldea"]');await wait(300)
  }
 }
 if(process.argv.includes('loss')){
  await p.evaluate(()=>{const q=__quest;q.fresh(0);q.save().basics=1;q.closeAll();q.path(0)})
  await p.waitForFunction(()=>!!window.__path?.run,null,{timeout:26000})
  // Override only the diagnostic win fixture's outcome. Render via actual settlement.
  await p.evaluate(()=>{
   const path=__path,l=path.link,result=l.result,words=l.config.host.nextWords(99)
   l.result=raw=>{
    l.practiced.clear()
    for(const w of words.slice(0,4))l.config.host.practice(w.id,false)
    __quest.save().camp={k:0,n:10,t:180,left:2}
    return result({...raw,win:false,stars:0,coins:0,deaths:3})
   }
   l.config.host.nextWords=()=>[]
   path.win()
  })
  await el('[data-attempts]').waitFor()
  await wait(1350);await shot('loss')
  assert.match(await el('[data-attempts]').innerText(),/✓\s*0\s*✕\s*4/)
  assert.ok(await p.locator('[data-result-word] [aria-label="Práctica con ayuda"]').count()>=1)
  assert.equal(await el('[data-fire-left]').getAttribute('data-fire-left'),'2')
  await tap('[aria-label="Desde el principio"]')
  await p.waitForSelector('[data-meet=recap],[data-path]')
 }
 if(process.argv.includes('games')){
  for(const id of ['conecta','parejas','simon','bandejas','piedras','comecocos','ahorcado','adivina']){
   if(process.env.GAMES&&!process.env.GAMES.split(',').includes(id))continue
   await p.evaluate(id=>{
    const q=__quest;q.closeAll()
    const words=['derecha','izquierda','salta','gira','casa','estrella'].map(s=>q.words.find(w=>w.es===s)).filter(Boolean)
    q.play(id,['bandejas','piedras'].includes(id)?words.slice(0,3):undefined,undefined,id==='ahorcado'?8:2)
   },id)
   await p.waitForFunction(()=>!!__quest.session()&&!!__quest.scene()&&document.body.dataset.screen==='play')
   await wait(id==="ahorcado"||id==="conecta"?2500:540)
   if(id==='adivina'){
    await tap('#pal-help');await el('[data-how]').waitFor()
    assert.ok(await p.locator('[data-help] button').evaluateAll(bs=>bs.every(b=>{const r=b.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1})))
    const card=el('[data-how]'),box=await card.boundingBox()
    await tap('[data-speed=practice]')
    await p.touchscreen.tap(box.x+box.width-8,box.y+box.height/2)
    assert.equal(await p.evaluate(()=>document.body.dataset.palSpeed),'practice')
   }
   await shot(id)
   await hub()
  }
 }

 if(process.argv.includes('exam')){
  for(const band of ['a1','a0','b2']){
   await p.evaluate(b=>{const q=__quest;q.fresh(2);q.closeAll();q.play('examen_'+b,q.words.slice(0,40))},band)
   await p.waitForFunction(()=>!!__quest.scene()?.solve?.()&&document.body.dataset.screen==='play')
   await wait(550)
   const result=await p.evaluate(b=>{
    const s=__quest.scene()
    let missed=0
    for(let j=0;j<18000&&!s.dbg().report&&!__quest.session().over;j++){
     const pt=s.solve(),d=s.dbg()
     if(pt){
      if((b==='a1'?d.type==='gap-fill':true)&&missed<(b==='a1'?4:1)){
       for(let y=90;y<1050&&s.solve();y+=23)if(Math.abs(y-pt.y)>92)s.down({x:pt.x,y})
       if(!s.solve())missed++
      }
      if(s.solve())s.down(pt)
     }
     s.update(.05)
    }
    return s.dbg()
   },band)
   await wait(1750);await shot(band)
   console.log(key,band,result.total,result.report)
   assert.ok(result.report)
   await hub()
  }
 }
}
;(async()=>{
 let failed=false
 for(const [kind,views] of [['webkit',[[375,560],[667,300],[430,850],[932,380]]],['chromium',[[360,590],[640,320]]]]){
  const b=await pw[kind].launch(kind==='chromium'?{executablePath:process.env.CHROME||'/usr/bin/chromium'}:{})
  try{for(const [width,height] of views){
   if(process.env.WIDTHS&&!process.env.WIDTHS.split(',').includes(String(width)))continue
   const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width,height},serviceWorkers:'block'})
   p.setDefaultTimeout(60000)
   p.on('pageerror',e=>{failed=true;console.error(e.message.slice(0,125))})
   try{await check(p,width); console.log(kind,width,'OK')}catch(e){failed=true;console.log(width,e.stack.slice(0,480));await p.screenshot({path:dir+width+'-fail.jpg'}).catch(()=>{})}
   finally{await p.context().close()}
  }}finally{await b.close()}
 }
 if(failed)process.exitCode=1
})()
