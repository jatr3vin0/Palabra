// Look for real collisions between the teaching cards and the row of speed choices.
// Entry uses the scene hook. Measure in CSS px, verify center hit-testing independently.
const pw=require('playwright'),fs=require('fs'),dir=__dirname+'/.work/cards/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 for(const [key,browser,width,height] of [['c','chromium',640,320],['w','webkit',667,300]]){
 const b=await pw[browser].launch(browser==='chromium'?{executablePath:'/usr/bin/chromium'}:{})
 try{
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'})
 p.setDefaultTimeout(6000)
 await p.goto(process.env.QUEST_URL,{timeout:21000})
 await p.waitForFunction(()=>!!window.__quest,null,{timeout:20000})
 const games=await p.evaluate(()=>{const q=__quest;q.fresh(3);q.hub();return q.games})
 const log=[]
 for(const id of games){
  const r={id,key};log.push(r)
  try{
   const state=await p.evaluate(async id=>{
    const q=__quest;q.closeAll()
    if(id==='aventura')q.pickLevel(0,0);else q.play(id,undefined,undefined,1)
    const turn=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()))
    for(let i=0;i<70&&!document.querySelector('#pal-help');i++)await turn()
    document.querySelector('#pal-help')?.click()
    for(let i=0;i<80&&!document.querySelector('[data-help="'+id+'"]');i++)await turn()
    await turn();await turn()
    const panel=document.querySelector('[data-help="'+id+'"]')
    if(!panel)return {error:'no panel'}
    const hare=panel.querySelector('[data-speed=learn]').getBoundingClientRect(),words=[]
    for(const el of panel.querySelectorAll('[data-how]')){
     const a=el.getBoundingClientRect(),x=a.x+a.width/2,y=a.y+a.height/2
     const hit=el.contains(document.elementFromPoint(x,y))
     const overlap=Math.min(a.bottom,hare.bottom)>Math.max(a.top,hare.top)?Math.max(0,Math.min(a.right,hare.right)-Math.max(a.left,hare.left)):0
     words.push([el.dataset.how,Math.round(overlap),hit,Math.round(a.left)])
    }
    return {words,dialog:!!document.querySelector('[data-meet=sentence]')}
   },id)
   Object.assign(r,state)
   if(id==='adivina'||id==='frases'||r.words?.some(w=>w[1]>=5||!w[2])){
    await p.waitForTimeout(680)
    await p.screenshot({path:dir+key+'-'+id+'.jpg',quality:84})
    r.again=await p.evaluate(()=>{
     const all=[...document.querySelectorAll('[data-help] [data-how]')],a=all.at(-1)?.getBoundingClientRect(),b=document.querySelector('[data-help] [data-speed=learn]')?.getBoundingClientRect()
     if(!a||!b)return null
     return [Math.round(a.right-b.left),all.at(-1).contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)),!!document.querySelector('[data-meet=sentence]')]
    })
   }
   await p.evaluate(async()=>{
    document.querySelector('[data-help] [aria-label=Seguir]')?.click()
    await new Promise(r=>requestAnimationFrame(()=>r()))
    document.querySelector('button[aria-label=Salir]')?.click()
    await new Promise(r=>requestAnimationFrame(()=>r()))
   })
  }catch(e){r.error=e.message.split('\n')[0];await p.evaluate(()=>{__quest.closeAll();__quest.hub()})}
  fs.writeFileSync(dir+key+'.json',JSON.stringify(log))
  if(log.length%10===5)console.log(key,log.length,log.filter(r=>r.error).length)
 }
 }finally{await b.close()}
 }
})()
