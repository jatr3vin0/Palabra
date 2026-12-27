// Start with no vocabulary. Steer only with the actual pad, including on
// the first written pair of the last road. Observe the jump before grading.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
// The word picture for cerca means nearby. A jump or a sheep pen
// needs the wooden fence, even when that word is never asked.
const props=require('../../src/quest/data/roads.json')
for(const obstacle of ['rail','pen'])assert.deepEqual(props[obstacle].slice(0,2),['art','r-fence'])
;(async()=>{
 const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch()
 try{
  for(const k of (process.env.ROADS||'0,1,19,39').split(',').map(Number))for(const [o,width,height] of [['p',393,750],['l',741,323]]){
   const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width,height}})
   p.setDefaultTimeout(15000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,write=proto.fillText
    window.targets=[]
    function remember(c,key,x,y){
     if(!c.canvas.closest('[data-path]'))return
     const pt=c.getTransform().transformPoint(new DOMPoint(x,y)),b=c.canvas.getBoundingClientRect()
     targets.push({key,x:pt.x*b.width/c.canvas.width+b.x,y:pt.y*b.height/c.canvas.height+b.y})
     if(targets.length>2)targets.shift()
    }
    proto.fillText=function(t,x,y,w){
     if(w>0&&this.textAlign==='center'&&this.textBaseline==='middle')remember(this,t,x,y)
     return write.apply(this,arguments)
    }
    proto.drawImage=function(im,...args){
     if(args.length===8&&/pictos\/s\d+\.webp/.test(im.src)){
      const [x,y,w,h,u,v,W,H]=args
      if(W*Math.hypot(this.getTransform().a,this.getTransform().b)*innerWidth/this.canvas.width>65)
       remember(this,[im.src,x/w,y/h],u+W/2,v+H/2)
     }
     return draw.call(this,im,...args)
    }
   })
   await require('./road-match.cjs')(p)
   await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8123/')
   await p.waitForFunction(()=>window.__quest)
   await p.evaluate(k=>{__quest.closeAll();__quest.save().route=k;__quest.path(k)},k)
   await p.waitForFunction(()=>targets.length===2&&document.querySelector('[data-coach] [data-en]'))
   await p.waitForTimeout(650)
   const pair=await p.evaluate(()=>{
    const bar=document.querySelector('[data-coach]'),word=bar.querySelector('[data-own]').textContent
    const tile=bar.querySelector('[role=img][style*=background]'),pic=tile&&getComputedStyle(tile)
    const match=targets.map(({key})=>pic?pic.backgroundImage.includes(key[0])&&key[1]===Math.round(-parseFloat(pic.backgroundPositionX)/parseFloat(pic.width))&&key[2]===Math.round(-parseFloat(pic.backgroundPositionY)/parseFloat(pic.height)):key===word)
    const h=__path.link.config.host,report=h.report
    window.answers=[];window.samples=[]
    const practice=h.practice
    h.practice=(...a)=>{answers.push(a);practice(...a)}
    h.report=(...a)=>{if(a[1]!==null)throw Error("Graded a first lesson");report(...a)}
    return {targets,match,word,id:h.nextWords(99).find(w=>w.es===word)?.id,en:bar.querySelector('[data-en]').textContent}
   })
   assert.equal(pair.match.filter(Boolean).length,1,JSON.stringify(pair))
   assert(pair.en)
   assert(pair.targets.every(t=>typeof t.key===(k===39||k===21||k===22||k===32||k===35||k===36||k===37?'string':'object')))
   const index=pair.match.indexOf(true),goal=pair.targets[index]
   const pad=p.locator('.pal-pad').first(),rect=await pad.boundingBox()
   if(process.env.OUT)await p.screenshot({path:path.join(process.env.OUT,'steer-'+(k+1)+'-'+o+'.png')})
   await p.evaluate(()=>{
    const watch=()=>{
     const s=__path.run.state()
     samples.push([s.heroX,s.heroY,s.heroH])
     if(s.picking&&!answers.length)requestAnimationFrame(watch)
    }
    watch()
   })
   await p.touchscreen.tap(rect.x+rect.width*(index?.75:.25),rect.y+rect.height/2)
   await p.waitForFunction(()=>answers.length)
   const seen=await p.evaluate(()=>({samples,answers}))
   assert(pair.id)
   assert.deepEqual(seen.answers,[[pair.id,true,false]])
   const hit=seen.samples.find(([x,y,h])=>Math.abs(x-goal.x)<24&&Math.abs(y-h-goal.y)<65)
   assert(hit,'the hero must physically reach the chosen sign')
   assert(seen.samples.every(([x,y,h])=>x-h*.25>rect.x+rect.width||y<rect.y),'thumb pad over the jump')
   if(k===0){
    // A single real steering gesture must take us through the house
    // and on to the second word without another tap or a replay.
    await p.waitForFunction(()=>__path.run.state().word==='rojo'&&__path.run.state().picking,null,{timeout:8000})
    assert.equal(await p.evaluate(()=>answers.length),1)
   }
   if(k===39){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    const jump=p.locator('button[aria-label="Saltar"].pal-lit')
    await jump.tap()
    await jump.waitFor({state:'hidden'})
    await jump.tap()
    await p.waitForFunction(()=>__path.run.state().word==='dar fruto'&&__path.run.state().picking,null,{timeout:9000})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===38){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    const line=p.locator('button[aria-label="Acción"].pal-lit')
    await line.waitFor({timeout:8500})
    await p.waitForTimeout(680)
    await line.tap()
    await p.waitForFunction(()=>__path.run.state().word==='la prudencia'&&__path.run.state().picking,null,{timeout:8500})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===37){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    const water=p.locator('button[aria-label="Acción"].pal-lit')
    await water.waitFor({timeout:8500})
    await p.waitForTimeout(490)
    await water.tap()
    await p.waitForFunction(()=>__path.run.state().word==='de repente'&&__path.run.state().picking,null,{timeout:8500})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===36){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    const bounce=p.locator('button[aria-label="Saltar"].pal-lit')
    await bounce.waitFor({timeout:8500})
    await p.waitForTimeout(1100)
    await bounce.tap()
    await p.waitForFunction(()=>__path.run.state().word==='cambiar'&&__path.run.state().picking,null,{timeout:8400})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===35){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    const bell=p.locator('button[aria-label="Acción"].pal-lit')
    await bell.waitFor()
    await p.waitForTimeout(400)
    await bell.tap()
    await p.waitForFunction(()=>__path.run.state().word==='la culpa'&&__path.run.state().picking,null,{timeout:8900})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===34){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    const jump=p.locator('button[aria-label="Saltar"].pal-lit')
    await jump.waitFor()
    await p.waitForTimeout(950) // let the net reach the hero
    await jump.tap()
    await p.waitForFunction(()=>__path.run.state().word==='la conclusión'&&__path.run.state().picking,null,{timeout:8900})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===33){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    const launch=p.locator('button[aria-label="Acción"].pal-lit')
    await launch.tap()
    await launch.waitFor({state:'hidden'})
    await launch.tap()
    await p.waitForFunction(()=>__path.run.state().word==='la redención'&&__path.run.state().picking,null,{timeout:8900})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===32){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.locator('button[aria-label="Saltar"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='suponer'&&__path.run.state().picking,null,{timeout:8900})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===31){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.locator('button[aria-label="Acción"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='el siervo'&&__path.run.state().picking,null,{timeout:8500})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===30){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.locator('button[aria-label="Acción"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='memoria'&&__path.run.state().picking,null,{timeout:8000})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===29){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    if(o==='l'){
     await p.locator('button[aria-label="Saltar"].pal-lit').waitFor()
     await p.waitForTimeout(2400)
     assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
    }
    await p.locator('button[aria-label="Saltar"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='el fracaso'&&__path.run.state().picking,null,{timeout:9900})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===28){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.locator('button[aria-label="Saltar"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='regla'&&__path.run.state().picking,null,{timeout:9000})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===27){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.locator('button[aria-label="Acción"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='el almuerzo'&&__path.run.state().picking,null,{timeout:8800})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===26){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.locator('button[aria-label="Saltar"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='compartir'&&__path.run.state().picking,null,{timeout:9400})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===25){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    const hand=p.locator('button[aria-label="Acción"].pal-lit')
    await hand.tap()
    await p.waitForFunction(()=>__path.run.debug().s.ladder>0)
    await hand.waitFor({state:'hidden'})
    await hand.tap()
    await p.waitForFunction(()=>__path.run.state().word==='fuerte'&&__path.run.state().picking,null,{timeout:9200})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===24){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.locator('button[aria-label="Saltar"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='la cena'&&__path.run.state().picking,null,{timeout:10000})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
    // Isolated link check after touch play. A miss at a gate puts
    // the same id back in the engine pool under its dictionary name.
    const repeat=await p.evaluate(()=>{
     const {link}=__path,h=link.config.host
     const first=h.gates(['la fiebre'])[0]
     first.answer(false)
     const back=h.gates([])[0]
     back.answer(true)
     const score=link.practiced.get(h.nextWords(99).find(w=>w.es==='la fiebre').id)
     return [first.es,back.es,score.right,score.wrong]
    })
    assert.deepEqual(repeat,['la fiebre','la fiebre',1,1])
   }
   if(k===23){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.locator('button[aria-label="Acción"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='llegó'&&__path.run.state().picking,null,{timeout:9000})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===22){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.waitForFunction(()=>__path.run.debug().s.vehicle==='plate'&&__path.run.debug().s.boat)
    await p.locator('button[aria-label="Acción"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='egoísta'&&__path.run.state().picking,null,{timeout:8500})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===21){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.locator('button[aria-label="Saltar"].pal-lit').tap()
    await p.locator('button[aria-label="Acción"].pal-lit').tap()
    await p.waitForFunction(()=>__path.run.state().word==='volvió'&&__path.run.state().picking,null,{timeout:9000})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===20){
    const hearts=await p.evaluate(()=>__path.run.state().lives)
    await p.waitForFunction(()=>__path.run.state().word==='jugar'&&__path.run.state().picking,null,{timeout:11000})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,hearts])
   }
   if(k===18){
    const call=p.locator('button[aria-label="Acción"].pal-lit')
    await call.waitFor({timeout:9000})
    await call.tap()
    await p.waitForFunction(()=>__path.run.state().word==='ropa'&&__path.run.state().picking,null,{timeout:9000})
    assert.equal(await p.evaluate(()=>answers.length),1)
   }
   if(k===17){
    const hearts=await p.evaluate(()=>__path.run.state().lives)
    await p.waitForFunction(()=>__path.run.state().word==='camisa'&&__path.run.state().picking,null,{timeout:11000})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,hearts])
   }
   if(k===4){
    // Map and dove stand on different lanes. One jump to the map should
    // suffice. Keep the delivery visible long enough to hear the cue.
    await p.waitForFunction(()=>__path.run.state().line==='Dáselo a la paloma.',null,{timeout:8000})
    await p.waitForFunction(()=>__path.run.state().word==='el viento'&&__path.run.state().picking,null,{timeout:8000})
    assert.equal(await p.evaluate(()=>answers.length),1)
   }
   if(k===5){
    const lives=await p.evaluate(()=>__path.run.state().lives)
    await p.waitForFunction(()=>__path.run.state().line==='Sube al avión.',null,{timeout:8000})
    await p.waitForFunction(()=>__path.run.state().word==='la cadena'&&__path.run.state().picking,null,{timeout:10000})
    assert.deepEqual(await p.evaluate(()=>[answers.length,__path.run.state().lives]),[1,lives])
   }
   if(k===13){
    const rope=p.locator('button[aria-label="Acción"].pal-lit')
    await rope.waitFor({timeout:10000})
    await rope.tap()
    await p.waitForFunction(()=>__path.run.state().word==='calle'&&__path.run.state().picking,null,{timeout:9000})
    assert.equal(await p.evaluate(()=>answers.length),1)
   }
   if(k===12){
    const jump=p.locator('button[aria-label="Saltar"].pal-lit')
    for(let i=0;i<4;i++){
     await jump.waitFor({timeout:5500})
     await jump.tap()
     await jump.waitFor({state:'hidden',timeout:2600})
    }
    await p.waitForFunction(()=>__path.run.state().word==='aquí'&&__path.run.state().picking,null,{timeout:6500})
    assert.equal(await p.evaluate(()=>answers.length),1)
   }
   if(k===11){
    const jump=p.locator('button[aria-label="Saltar"].pal-lit')
    await jump.waitFor({timeout:8500})
    await jump.tap()
    await p.waitForFunction(()=>__path.run.state().word==='martes'&&__path.run.state().picking,null,{timeout:7000})
    assert.equal(await p.evaluate(()=>answers.length),1)
   }
   if(k===10||k===14||k===15){
    const jump=p.locator('button[aria-label="Saltar"].pal-lit')
    for(let i=0;i<(k===15?3:2);i++){
     await jump.waitFor({timeout:8000})
     await jump.tap()
     await jump.waitFor({state:'hidden',timeout:3000})
    }
    await p.waitForFunction(next=>__path.run.state().word===next&&__path.run.state().picking,k===15?'sobre':k===14?'señala':'lunes',{timeout:7000})
    assert.equal(await p.evaluate(()=>answers.length),1)
   }
   if(k===7||k===9||k===16){
    // No hold and no hand press. Follow the one lit jump button.
    const jump=p.locator('button[aria-label="Saltar"].pal-lit')
    await jump.waitFor({timeout:9000})
    await jump.tap()
    await p.waitForFunction(next=>__path.run.state().word===next&&__path.run.state().picking,k===16?'precio':k===9?'años':'me llamo',{timeout:10000})
    assert.equal(await p.evaluate(()=>answers.length),1)
   }
   if(k===1){
    const throwBread=p.locator('button[aria-label="Acción"].pal-lit')
    await throwBread.waitFor({timeout:8000})
    await throwBread.tap()
    await p.waitForFunction(()=>__path.run.state().word==='árbol'&&__path.run.state().picking,null,{timeout:8000})
    assert.equal(await p.evaluate(()=>answers.length),1)
   }
   assert.deepEqual(errors,[])
   console.log(k+1,o,pair.word,'jump',index,hit.map(Math.round))
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
