// Jump to the key unlock only. Use the real HUD to enter, play, exit and
// return. REVIEW=1 seeds practiced words for the personalized waves.
// Follow the highlighted pads, never the coordinates of the prize.
const {webkit,chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
const out=process.env.OUT||'/tmp/keys',view={p:{width:338,height:582},l:{width:741,height:323}}
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const b=await (process.env.KIT==='chrome'?chromium:webkit).launch()
 const errors=[]
 try{
  for(let k=Number(process.env.START||0);k<Number(process.env.COUNT||40);k++){
   const o=k%2?'l':'p',other=o==='p'?'l':'p'
   const p=await b.newPage({viewport:view[o],hasTouch:true,isMobile:true})
   p.setDefaultTimeout(9000)
   p.on('pageerror',e=>{errors.push(String(e));console.error(k+1,String(e).slice(0,160))})
   p.on('response',r=>{if(r.status()>=400)errors.push([k+1,r.status(),r.url()])})
   if(process.env.REVIEW)await require('./road-start.cjs')(p,k)
   if(!process.env.REVIEW)await require('./road-match.cjs')(p)
   await p.goto(process.env.QUEST_URL)
   await p.waitForFunction(()=>window.__quest)
   await p.evaluate(k=>{__quest.closeAll();__quest.path(k)},k)
   await p.waitForFunction(()=>window.__path?.run&&!__path.run.state().busy)
   if(process.env.REVIEW)await p.evaluate(()=>{
    const h=__path.link.config.host
    for(const w of h.nextWords(6))h.practice(w.id,true,false)
   })
   const initial=await p.evaluate(()=>{
    const d=__path.run.debug();d.s.awarded=4
    return [d.s.coins,d.s.lives,__path.link.practiced.size]
   })
   const key=p.getByRole('button',{name:'Sala secreta'}),back=p.getByRole('button',{name:'Regresar'})
   const photo=async name=>p.screenshot({path:out+'/'+(k+1)+'-'+name+'.jpg',quality:80})
   await key.tap();await back.waitFor()
   const inspect=async o=>{
    await p.waitForTimeout(230)
    await photo(o)
    const v=await p.evaluate(()=>{
     const r=__path.run,st=r.state(),pad=document.querySelector('.pal-pad').getBoundingClientRect()
     return [st.scene,Math.round(pad.top-st.heroY),pad.height,st.heroY,st.heroK,r.debug().stage().targets?.().length]
    })
    assert(v[0]==='secret'&&v[1]>=12&&v[2]>=55&&v[4]>0&&v[5]===2,JSON.stringify(v))
    return v[1]
   }
   const a=await inspect(o)
   await p.setViewportSize(view[other])
   const z=await inspect(other)
   await back.tap();await key.waitFor()
   await key.tap();await back.waitFor()
   await p.evaluate(()=>{
    const nodes=new Map()
    const capture=Element.prototype.setPointerCapture
    Element.prototype.setPointerCapture=function(n){if(n<81||n>84)capture.call(this,n)}
    window.guideRun=setInterval(()=>{
     const active=document.querySelector('[aria-label="Regresar"]')
     for(const releasing of [true,false])for(const [i,name] of ['Izquierda','Derecha','Saltar','Acción'].entries()){
      const node=active&&document.querySelector('.pal-lit[aria-label="'+name+'"]'),held=nodes.get(name)
      if(!!held===!!node||releasing!==!!held)continue
      const el=node||held,r=el.getBoundingClientRect()
      el.dispatchEvent(new PointerEvent(node?'pointerdown':'pointerup',{bubbles:true,pointerId:81+i,pointerType:'touch',clientX:r.left+r.width/2,clientY:r.top+r.height/2}))
      if(node)nodes.set(name,node);else nodes.delete(name)
     }
    },35)
   })
   try{
    if(process.env.REVIEW){
     await p.waitForFunction(()=>__path.run.debug().s.bonusCoins>=3)
     await photo('memory')
    }
    await p.waitForFunction(()=>__path.run.debug().s.trailStep===6,null,{timeout:25000})
    await photo('chest')
    await p.waitForFunction(()=>!__path.run.state().inside&&!__path.run.state().busy)
    await p.waitForTimeout(200)
    const result=await p.evaluate(()=>{
     clearInterval(guideRun)
     const d=__path.run.debug()
     return [d.s.coins,d.s.lives,__path.link.practiced.size,__path.run.state().secret]
    })
    assert(result[0]>=initial[0]+18&&result[1]>=initial[1]&&result[2]===initial[2]&&!result[3],JSON.stringify({initial,result}))
    console.log(k+1,a,z,'cleared')
   }catch(e){
    await photo('stuck')
    console.log(await p.evaluate(()=>[__path.run.state().press,__path.run.debug().s.bonusCoins,__path.run.debug().stage()?.s]))
    throw e
   }
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
