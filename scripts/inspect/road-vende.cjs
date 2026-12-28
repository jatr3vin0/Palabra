// Replay only the opening stretch of pure play. With the real voice, tap the
// painted seller, never the hand. Inspect game state only after the tap.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const url=process.env.QUEST_URL||'http://127.0.0.1:8123/'
const root=path.join(process.env.PATHS||'../roads','road-game/camino')
const fs=require('node:fs'),z=require('node:zlib')
const rows=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(root,'replays/paired/19.gz'))))
const clip=JSON.parse(fs.readFileSync(path.join(root,'journeys/controls.json')))[19]
const browser=process.env.BROWSER==='webkit'?webkit:chromium
;(async()=>{
 const b=await browser.launch()
 try{
  for(const wide of [false,true])for(const mode of (process.env.MODES||'right,wrong,gradedWrong,last,hint,quick,idle,known,slow').split(',')){
   const p=await b.newPage({serviceWorkers:mode==='slow'?'block':'allow',hasTouch:true,isMobile:true,viewport:wide?{width:741,height:323}:{width:393,height:750}})
   p.setDefaultTimeout(12000)
   const errs=[]
   p.on('pageerror',e=>errs.push(e.message))
   await p.addInitScript(()=>{
    window.painted=[]
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
    proto.drawImage=function(image,...a){
     if(this.canvas.closest('[data-path]')&&image instanceof HTMLCanvasElement&&image.width===192&&image.height===192&&a.length===4){
      const [u,v,W,H]=a,m=this.getTransform(),pt=m.transformPoint(new DOMPoint(u+W/2,v+H/2)),r=this.canvas.getBoundingClientRect()
      if(W*Math.hypot(m.a,m.b)*r.width/this.canvas.width>65){
       painted.push({url:image.toDataURL(),px:r.x+pt.x*r.width/this.canvas.width,py:r.y+pt.y*r.height/this.canvas.height})
       if(painted.length>2)painted.shift()
      }
     }
     return draw.call(this,image,...a)
    }
   })
   let release,held=false
   if(mode==='slow'){
    const ready=new Promise(ok=>release=ok)
    await p.route('**/pictos/s3000.webp*',async route=>{held=true;await ready;await route.continue()})
   }
   await require('./road-match.cjs')(p)
   // Reproduce a lesson in which the seller was the most recent word.
   await p.addInitScript(()=>{
    const ids=['vende','el vestido','estos','cuerpo','ojo','tío']
    localStorage.setItem('palabra.quest.mastery.v1',JSON.stringify(Object.fromEntries(
      ids.map((id,i)=>[id,{s:1,box:0,right:0,wrong:0,last:Date.now()-i*1000}]))))
   })
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await p.waitForFunction(()=>window.__quest)
   await p.evaluate(known=>{
    __quest.closeAll();__quest.save().route=19
    if(known){
     __quest.save().gender='girl'
     // Two right answers earn box 1. Only a due review earns box 2.
     const now=Date.now
     try{Date.now=()=>now()-7*86400000;__quest.learn(19)}finally{Date.now=now}
     __quest.learn(19)
    }
    __quest.path(19)
   },['known','last','gradedWrong'].includes(mode))
   if(mode==='slow'){
    await p.waitForTimeout(1200)
    assert.equal(await p.locator('[data-meet=recap]').count(),0)
    assert(held,'seller request is held at the network')
    assert.equal(await p.evaluate(()=>painted.length),0,'neither option appears without the seller')
    release()
   }
   await p.waitForFunction(()=>window.__path?.run.debug)
   await p.evaluate(([rows,clip])=>__path.run.debug().script(rows,clip),[rows,clip])
   await p.waitForFunction(()=>__path.run.state().picking,null,{timeout:40000})
   const before=await p.evaluate(()=>__path.run.state().task)
   if(['known','last','gradedWrong'].includes(mode)){
    await p.waitForFunction(()=>document.querySelector('[data-coach="vende|"]')&&painted.length===2)
    assert.equal(await p.locator('[data-coach] [role=img][style*=background]').count(),0)
    await p.locator('[aria-label=Pista]').tap()
   }
   await p.waitForFunction(()=>document.querySelector('[data-coach="vende|"] [role=img][style*=background]')&&painted.length===2)
   await p.evaluate(()=>{
    const h=__path.link.config.host,r=h.report
    window.answers=[];window.grades=[]
    const practice=h.practice
    h.practice=(...a)=>{answers.push(a);practice(...a)}
    h.report=(...a)=>{if(a[1]!==null){answers.push(a);grades.push(a)};r(...a)}
   })
   if(mode==='last')await p.evaluate(()=>{__path.run.debug().s.lives=1})
   if(mode==='hint')await p.locator('[aria-label=Pista]').tap()
   await p.waitForTimeout(mode==='quick'?410:mode==='idle'?6200:2050)
   assert.deepEqual(await p.evaluate(()=>answers),[])
   const spot=await p.evaluate(wrong=>{
    const st=getComputedStyle(document.querySelector('[data-coach] [role=img][style*=background]'))
    const same=a=>st.backgroundImage.includes(a.url)
    if(painted.filter(same).length!==1)return null
    return painted.find(a=>same(a)!==wrong)
   },mode==='wrong'||mode==='last'||mode==='gradedWrong')
   if(!spot)console.error(await p.evaluate(()=>[painted,document.querySelector('[data-coach] [role=img][style*=background]').style.cssText]))
   assert(spot,'one visible match')
   if(process.env.OUT&&mode==='right')await p.screenshot({path:path.join(process.env.OUT,'vende-'+(wide?'l':'p')+'.png')})
   await p.touchscreen.tap(spot.px,spot.py)
   if(mode==='quick')assert.deepEqual(await p.evaluate(()=>answers),[])
   await p.waitForFunction(()=>answers.length>0)
   if(mode==='wrong'&&process.env.OUT)await p.screenshot({path:path.join(process.env.OUT,'safe-'+(wide?'l':'p')+'.png')})
   if(mode==='last'){
    await p.waitForTimeout(400)
    assert.deepEqual(await p.evaluate(()=>[__path.run.state().picking,__path.run.debug().s.done,answers]),[true,false,[['vende',false,true]]])
    if(process.env.OUT)await p.screenshot({path:path.join(process.env.OUT,'last-'+(wide?'l':'p')+'.png')})
    await p.waitForFunction(()=>__path.run.debug().s.done)
    assert.equal(await p.evaluate(()=>__path.run.state().lives),0)
    assert.deepEqual(errs,[])
    console.log(wide?'l':'p',mode,'correction before loss')
    await p.close()
    continue
   }
   await p.waitForFunction(()=>__path.run.state().word==='el vestido'&&__path.run.state().picking)
   const r=await p.evaluate(()=>({answers,lives:__path.run.state().lives,task:__path.run.state().task,phase:__path.run.debug().s.phase}))
   console.log(wide?'l':'p',mode,JSON.stringify(r),errs)
   assert.deepEqual(errs,[])
   assert.deepEqual(r.answers,[['vende',mode!=='wrong'&&mode!=='gradedWrong',['hint','known','gradedWrong'].includes(mode)]])
   assert.deepEqual(await p.evaluate(()=>grades),['gradedWrong','known'].includes(mode)?r.answers:[])
   assert.equal(r.lives,mode==='gradedWrong'?2:3)
   assert.equal(r.task,before)
   assert.deepEqual(await p.evaluate(()=>[answers,__path.run.state().lives]),[r.answers,r.lives])
   assert.deepEqual(errs,[])
   await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
