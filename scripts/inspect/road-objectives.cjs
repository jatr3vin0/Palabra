// Focused replay of the owner's Mount Sinai screenshot. Only skip the previous
// room. Once there, use the real controls, countdown, recovery and goal.
const assert=require('node:assert/strict')
const {OUT,QUEST_URL,BROWSER='webkit'}=process.env
async function open(p,o,k){
 await require('./road-start.cjs')(p,k)
 await p.addInitScript(()=>{
  let t=1000,q=[],id=0
  performance.now=()=>t
  requestAnimationFrame=fn=>{q.push([++id,fn]);return id}
  cancelAnimationFrame=n=>q=q.filter(([j])=>n!==j)
  window.advance=n=>{
   const {run}=__path,{s,game}=run.debug()
   for(let j=0;j<n;j++){t+=40;const a=q;q=[];for(const [,fn] of a)fn(t)}
   return {x:s.x,y:s.y,race:s.race,n:s.n,op:game.goal()?.[3],lives:s.lives,press:run.state().press}
  }
  HTMLMediaElement.prototype.play=()=>Promise.resolve()
 })
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(QUEST_URL)
 await p.waitForFunction(()=>window.__quest,null,{polling:50})
 await p.evaluate(k=>{__quest.closeAll();__quest.path(k)},k)
 await p.waitForFunction(()=>window.__path?.run,null,{polling:50})
 const tick=async(n,key)=>{
  if(key){
   const name=key==='setLeft'?'Izquierda':'Derecha'
   const r=await p.locator('[aria-label="'+name+'"]').boundingBox()
   await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
   await p.mouse.down()
  }
  const result=await p.evaluate(n=>advance(n),n)
  if(key)await p.mouse.up()
  return result
 }
 const photo=async name=>{if(OUT)await p.screenshot({path:OUT+'/'+o+name+'.jpg',quality:90})}
 return {tick,photo,errors}
}
async function test(p,o){
 const {tick,photo,errors}=await open(p,o,3)
 await p.evaluate(()=>{
  __path.link.config.host.speak=(es,how,done)=>done?.()
  advance(30)
  for(let i=0;i<5;i++)__path.run.debug().game.bypass()
 })
 await tick(40)
 await p.waitForTimeout(250)
 const start=await tick(5)
 assert.equal(start.op,'wait')
 const approach=await tick(12,'setLeft')
 const ready=await tick(23)
 await p.waitForTimeout(170)
 const run=await tick(2)
 await photo('dash')
 assert(run.race>0&&run.op==='dash',JSON.stringify({start,approach,ready,run}))
 const away=await tick(40,'setLeft')
 assert(away.x<run.x-6)
 const retry=await tick(Math.ceil(away.race/.04))
 await photo('return')
 assert.equal(retry.op,'wait')
 assert.equal(retry.lives,run.lives)
 assert(run.press.includes('left')&&retry.press.includes('right'),JSON.stringify({run,retry}))
 const back=await tick(40,'setRight')
 await tick(22)
 const again=await tick(1)
 assert(again.race>0,JSON.stringify({away,back,again}))
 const next=await tick(111,'setLeft')
 assert.equal(next.n,6,JSON.stringify(next))
 assert.deepEqual(errors,[])
 console.log(o,'Sinai: approach, dash, timeout, return, plate passed')
}
// Actually touch both types of pickup. Match the live bar to the pixels
// that were drawn. Observe the hero at contact and deliberately miss once.
async function touch(p,o,k){
 const {tick,photo,errors}=await open(p,o,k)
 await p.evaluate(()=>{
  const {run,link}=__path,host=link.config.host,practice=host.practice
  window.answers=[];window.spoken=[];window.tiles=[]
  host.speak=(es,how,done)=>{spoken.push(es);done?.()}
  host.practice=(...a)=>{answers.push(a);practice(...a)}
  const canvas=document.querySelector('[data-path] canvas')
  const ctx=canvas.getContext('2d'),draw=ctx.drawImage.bind(ctx),ids=new WeakMap()
  ctx.drawImage=function(im,...a){
   if(run.state().picking&&a.length===4&&im instanceof HTMLCanvasElement&&im.width===192&&im.height===192){
    if(!ids.has(im))ids.set(im,im.toDataURL())
    const [x,y,w,h]=a,pt=ctx.getTransform().transformPoint(new DOMPoint(x+w/2,y+h/2))
    tiles.push({key:ids.get(im),x:pt.x*innerWidth/canvas.width,y:pt.y*innerHeight/canvas.height})
    if(tiles.length>2)tiles.shift()
    if(window.correction)correction.push({key:ids.get(im),opacity:ctx.globalAlpha})
   }
   draw(im,...a)
  }
  run.debug().blind(true)
  for(let j=0;j<550&&!run.state().picking;j++)advance(1)
  run.debug().blind(false)
 })
 for(const ok of [true,false]){
  await tick(23)
  await p.waitForTimeout(180)
  const pair=await p.evaluate(ok=>{
   const {run,link}=__path,s=run.state(),pic=document.querySelector('[data-coach] [role=img][style*=background]')
   const opts=tiles.map(({key,x,y})=>({x,y,match:!!pic?.style.backgroundImage.includes(key)}))
   return {opts,goal:opts.find(t=>t.match===ok),press:s.press,word:s.word,id:link.config.host.nextWords(99).find(w=>w.es===s.word)?.id,lives:s.lives}
  },ok)
  assert.equal(pair.opts.filter(t=>t.match).length,1,JSON.stringify(pair))
  assert.equal(pair.press,'')
  const {goal,word,id}=pair
  assert(id)
  await photo((k+1)+'-'+word)
  await p.touchscreen.tap(goal.x,goal.y)
  await tick(10)
  assert.equal(await p.evaluate(()=>answers.length),ok?0:1,'credited before contact')
  await tick(1)
  const hit=await p.evaluate(()=>{
   const {heroX,heroY,heroH,lives}=__path.run.state()
   return {heroX,heroY,heroH,lives,answers,spoken}
  })
  assert.deepEqual(hit.answers.at(-1),[id,ok,false],JSON.stringify(hit))
  assert.equal(hit.lives,pair.lives)
  assert(Math.abs(hit.heroX-goal.x)<3&&Math.abs(hit.heroY-hit.heroH-goal.y)<64,JSON.stringify({goal,hit}))
  if(ok){
   await tick(14)
  }else{
   assert.deepEqual(hit.spoken.slice(-2),[word,word])
   await tick(11)
   await p.evaluate(()=>window.correction=[])
   await tick(1)
   const shown=await p.evaluate(()=>{
    const pic=document.querySelector('[data-coach] [role=img][style*=background]')
    return correction.filter(t=>t.opacity>.05).map(t=>pic?.style.backgroundImage.includes(t.key))
   })
   assert.deepEqual(shown,[true],'only the correct object should remain')
   await photo((k+1)+'-correction')
  }
 }
 assert.deepEqual(errors,[])
 console.log(o,k+1,'touch, contact, practice, spoken correction passed')
}
;(async()=>{
 const b=await require('playwright')[BROWSER].launch()
 try{
  for(const [o,width,height] of [['p',338,582],['l',741,323]]){
   for(const k of [-1,0,3]){
    const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
    try{if(k<0)await test(p,o);else await touch(p,o,k)}finally{await p.close()}
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
