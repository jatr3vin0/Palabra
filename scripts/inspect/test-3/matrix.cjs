// Extra rotation sweeps. A and B viewport dimensions on a single WebKit instance.
const chrome=require.main===module
const fs=require('fs'),dir=__dirname+'/.work/'+(chrome?'android':'matrix')+'/'
fs.mkdirSync(dir,{recursive:true})
module.exports=async b=>{
 const log={events:[],errors:[]}
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:430,height:790},serviceWorkers:'block'})
 const wait=n=>p.waitForTimeout(n)
 const note=()=>fs.writeFileSync(dir+'trace.json',JSON.stringify(log))
 p.on('pageerror',e=>log.errors.push(e.message.slice(0,120)))
 await p.goto(process.env.QUEST_URL,{timeout:24000})
 await p.waitForFunction(()=>!!window.__quest,null,{timeout:15000})
 await p.evaluate(chrome=>{const q=__quest;q.fresh(chrome?3:40);if(!chrome)Object.assign(q.save(),{gender:'girl',stage:2,gear:{belt:8,shoes:8,sword:8,breastplate:8,shield:8,helmet:8}});q.hub()},chrome)
 await wait(880)
 const games=await p.evaluate(()=>__quest.games)
 for(const [i,id] of games.entries()){
  try{
   await p.evaluate(([id,low])=>{const q=__quest;q.closeAll();if(id==='aventura')q.pickLevel(low?0:7,low?0:3);else q.play(id,undefined,undefined,low?1:10)},[id,chrome])
   await wait(300)
   await p.waitForFunction(()=>__quest.ready()&&!!__quest.session(),null,{timeout:8000})
   const shot=async(k,w,h,delay)=>{
    await p.setViewportSize({width:w,height:h});await wait(delay)
    const result=await p.evaluate(()=>[__quest.session()?.def.id,document.querySelector('[data-help]')?.dataset.help,document.querySelector('[data-stage]')?.dataset.stage])
    log.events.push([id,k,...result])
    await p.screenshot({path:dir+k+'-'+id+'.jpg',quality:77,timeout:6700})
   }
   if(!chrome){await shot('a',430,790,220);await shot('z',860,370,290)}
   await shot('w',640,320,225);await shot('b',360,640,280)
   await p.evaluate(()=>document.getElementById('pal-help')?.click())
   if(chrome)await shot('h',640,320,365);else await shot('h',360,640,285)
   await p.evaluate(()=>document.querySelector('[data-help] [aria-label=Seguir]')?.click())
   await wait(120)
   await p.evaluate(()=>document.querySelector('button[aria-label=Salir]')?.click())
   await wait(130)
  }catch(e){log.errors.push([id,e.message.slice(0,124)]);await p.evaluate(()=>{__quest.closeAll();__quest.hub()});await wait(600)}
  note()
  if(i%10===4)console.log('matrix',i+1,log.errors.length)
 }
 await p.close()
}

if(chrome)(async()=>{
 const b=await require('playwright').chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
 try{await module.exports(b)}finally{await b.close()}
})()
