// Settled help, real audio play events and switches. Save no audio and no player or media identifiers.
const fs=require('fs'),{webkit}=require('playwright')
const dir=__dirname+'/.work/access/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await webkit.launch(),log=[]
 try{
 const p=await b.newPage({viewport:{width:375,height:560},serviceWorkers:'block',hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(4800)
 const wait=n=>p.waitForTimeout(n)
 await p.addInitScript(()=>{
   window.events=[]
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){
    if(!this.hasAudit){
      this.hasAudit=true
      for(const k of ['playing','ended','pause','error'])this.addEventListener(k,()=>{
        if(this.src.includes('/voice-clips/'))events.push([k,Math.round(performance.now()),Math.round(this.currentTime*1000),this.muted,this.volume,this.playbackRate])
      })
    }
    return play.call(this)
   }
 })
 await p.goto(process.env.QUEST_URL,{timeout:20000});await p.waitForFunction(()=>!!window.__quest,null,{timeout:20000})
 let o='p'
 const snapshot=async(name,delay=550)=>{
   await wait(delay)
   const stats=await p.evaluate(()=>{
     const q=__quest,m=q.music(),c=q.session()
     return {place:m.place,gain:m.level,source:m.own,seconds:m.sec,duck:m.ducked,time:c?.t,pace:document.body.dataset.palSpeed,group:document.querySelector('[data-help]')?.dataset.help,clips:events.splice(0),animated:document.getAnimations().filter(a=>a.playState==='running').length}
   })
   log.push({o,name,...stats})
   await p.screenshot({path:dir+o+'-'+name+'.jpg',quality:82})
   fs.writeFileSync(dir+'trace.json',JSON.stringify(log))
 }
 const tap=async sel=>{const l=p.locator(sel).first();if(await l.count()){const r=await l.boundingBox();if(!r)return false;await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await wait(220);return true}}
 await p.locator('[data-pilgrim]').first().tap();await wait(800)
 await p.evaluate(()=>{const q=__quest;q.fresh(2);q.hub()});await wait(750)
 for(o of 'pl'){
  await p.setViewportSize(o==='p'?{width:375,height:560}:{width:667,height:300});await wait(450)
  await p.evaluate(()=>{__quest.closeAll();__quest.engage('settings')});await snapshot('00-settings',1200)
  for(const k of ['music','effects','speed']){
   await tap('[data-option='+k+']');await snapshot('01-'+k,900)
   if(k!=='speed'){await tap('[data-option='+k+']');await snapshot('02-'+k,850)}
  }
  for(const game of ['conecta','simon','piedras']){
   try{
   await p.evaluate(id=>{__quest.closeAll();__quest.play(id)},game)
   await p.waitForFunction(()=>__quest.ready()&&!!document.querySelector('#pal-help'),null,{timeout:7800})
   await snapshot(game+'-a',1200)
   await tap('#pal-help');await snapshot(game+'-b')
   for(const item of await p.locator('[data-help] [data-how]').all()){
    const r=await item.boundingBox();if(r)await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await wait(340)
   }
   await tap('[data-help] [data-line]');await snapshot(game+'-c',600)
   for(const s of await p.locator('[data-help] [data-speed]').all())await s.tap()
   await snapshot(game+'-d');await tap('[data-help] [aria-label=Seguir]');await snapshot(game+'-e')
   await tap('[aria-label=Escuchar]');await snapshot(game+'-f',950)
   await tap('#pal-help');await snapshot(game+'-g');await tap('[data-help] [aria-label=Seguir]')
   await tap('[aria-label=Salir]');await wait(300)
   }catch(e){log.push({o,game,error:e.message.slice(0,100)})}
  }
  await p.evaluate(()=>{__quest.closeAll();__quest.hub()});await wait(380)
 }
 }finally{fs.writeFileSync(dir+'trace.json',JSON.stringify(log));await b.close()}
})()
