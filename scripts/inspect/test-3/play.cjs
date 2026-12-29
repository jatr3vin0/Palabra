// Every game opens at level 2. Probe the game, help and replay manually for the first three station families.
const fs=require('fs'),{webkit}=require('playwright')
const dir=__dirname+'/.work/play/'
fs.mkdirSync(dir,{recursive:true})
const views={p:{width:375,height:560},l:{width:667,height:300}}
;(async()=>{
 const b=await webkit.launch(),p=await b.newPage({hasTouch:true,isMobile:true,viewport:views.p,serviceWorkers:'block'})
 p.setDefaultTimeout(3100)
 const errors=[],log=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,115)))
 const wait=ms=>p.waitForTimeout(ms)
 const shot=async(name,ms=260)=>{
  await wait(ms)
  const state=await p.evaluate(()=>[document.body.dataset.screen,document.querySelector('[data-stage]')?.dataset.stage,document.querySelector('[data-meet]')?.dataset.meet,document.querySelectorAll('[data-adventure-level]').length,Array.from(document.querySelectorAll('button'),e=>e.ariaLabel).filter(Boolean).slice(0,14)])
  log.push({name,state})
  await p.screenshot({path:dir+name+'.jpg',quality:80,timeout:6000})
  console.log(name,...state.slice(0,4))
  fs.writeFileSync(dir+'index.json',JSON.stringify({errors,log}))
 }
 const tap=async(sel)=>{const a=p.locator(sel).first();if(await a.count()){await a.tap();await wait(110);return true}return false}
 const hub=async()=>{await p.evaluate(()=>{const q=__quest;q.closeAll();q.hub()});await wait(240);await p.evaluate(()=>__quest.closeAll());await wait(110)}
 const visit=async id=>{
   await p.evaluate(id=>{const q=__quest;q.closeAll();if(id==='aventura')q.pickLevel(0,1);else q.play(id,undefined,undefined,2)},id)
   await wait(250);await p.waitForFunction(()=>__quest.ready(),null,{timeout:8500})
 }
 const close=async()=>{await p.evaluate(()=>document.querySelector('button[aria-label=Salir]')?.click());await wait(110);await p.evaluate(()=>__quest.closeAll())}
 try{
  await p.goto(process.env.QUEST_URL,{timeout:25000});await p.waitForFunction(()=>window.__quest,null,{timeout:15000})
  await p.evaluate(()=>__quest.fresh(3));await hub()
  const ids=await p.evaluate(()=>__quest.games)
  for(const o of 'pl'){
   await p.setViewportSize(views[o])
   for(const n of [0,3,15,32]){
    await p.evaluate(n=>{__quest.save().lv=Object.fromEntries(Array.from({length:n},(_,i)=>[Math.floor(i/4)+'-'+i%4,2]));__quest.launch('aventura')},n)
    await shot(o+'-first-adv-'+n,550);await p.evaluate(()=>__quest.closeAll());await wait(110)
   }
  }
  await p.setViewportSize(views.p)
  for(const id of ids){
    try{
     await visit(id)
     for(const o of 'pl'){
      await p.setViewportSize(views[o])
      await shot(o+'-'+id,o==='p'?580:320)
     }
     await close();await p.setViewportSize(views.p)
    }catch(e){errors.push([id,e.message.slice(0,100)]);await hub()}
  }
  for(const o of 'pl'){
    await p.setViewportSize(views[o])
    for(let i=0;i<3;i++){
      const key=o+'-first'+(i+1)
      try{
       await hub()
       await p.evaluate(i=>{const q=__quest;q.setRoute(i);q.openStation(i)},i)
       await shot(key+'-menu')
       const game=await p.locator('[data-game]').first().getAttribute('data-game')
       await tap('[data-game]');await shot(key+'-entry',680)
       await hub();await visit(game);await shot(key+'-game',1250)
       if(await tap('[aria-label=Escuchar]'))await shot(key+'-sound')
       if(await p.locator('[aria-label=Pista]:enabled').count()&&await tap('[aria-label=Pista]'))await shot(key+'-hint')
       await p.evaluate(win=>{const c=__quest.session();if(!c)return;if(win)c.progress=c.goal;c.finish(win)},i!==1)
       await shot(key+'-out',1850)
       for(let j=0;j<3;j++){
        if(await tap('[aria-label=Abrir]')){
         await shot(key+'-loot'+j,900)
         await tap('[data-stage=chest] button:has-text("Genial")')
        }else break
       }
       await shot(key+'-result',600)
       await p.evaluate(()=>__quest.engage('picker'));await shot(key+'-pick')
       if(await tap('[data-suggestion]'))await shot(key+'-launch')
      }catch(e){errors.push([key,e.message.slice(0,110)]);await shot(key+'-error')}
      await close()
    }
  }
 }finally{fs.writeFileSync(dir+'index.json',JSON.stringify({errors,log}));await b.close()}
})()
