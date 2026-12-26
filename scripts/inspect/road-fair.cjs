// Compare the image painted on the strip with both sprites actually drawn on
// the glass. Replays drive the platforming only. No answer/goal data here.
if(require.main===module){
 const {spawnSync}=require('node:child_process')
 for(const seed of (process.env.SEEDS||'1,7,23').split(','))for(const policy of (process.env.POLICIES||'match,left,right,random').split(',')){
  const q=spawnSync(process.execPath,[require.resolve('./paths.cjs'),...process.argv.slice(2)],{stdio:'inherit',env:{...process.env,SEED:seed,FAIR:policy,FRESH:'1',DPR:'.55'}})
  if(q.status!==0)process.exitCode=1
 }
}
exports.install=({policy,seed})=>{
 const run=__path.run,host=__path.link.config.host
 const choices=window.decisions=[],reports=window.reports=[],memory=new Map()
 window.gateOutcomes=[]
 // Gates and signs send their sounds directly, outside the footsteps
 // and action events. Keep those sounds in the film and the voice check.
 const sfx=host.sfx
 host.sfx=name=>{noise.push([F,name]);return sfx(name)}
 for(const method of ['gates','recall']){
  const make=host[method]
  if(make)host[method]=(...args)=>make(...args).map(g=>({...g,answer(ok){window.gateOutcomes.push([F,g.es,ok]);g.answer(ok)}}))
 }
 const report=host.report
 let attempt
 host.report=(...a)=>{
  if(a[1]!==null&&attempt){choices.push([F,...attempt]);attempt=null}
  reports.push([F,...a]);report(...a)
 }
 const sig=(url,x,y)=>[url.match(/s(\d+)\.webp/)?.[1],Math.round(x),Math.round(y)].join('/')
 const sheets=[],canvas=document.querySelector('[data-path] canvas')
 const ctx=canvas.getContext('2d'),draw=ctx.drawImage.bind(ctx)
 ctx.drawImage=function(img,...a){
  if(a.length===8&&/pictos\/s\d+\.webp/.test(img.src)){
   const [x,y,w,h,dx,dy,dw,dh]=a,b=ctx.getTransform(),point=b.transformPoint(new DOMPoint(dx+dw/2,dy+dh/2))
   sheets.push({key:sig(img.src,x/w,y/h),x:point.x/canvas.width,y:point.y/canvas.height,width:Math.hypot(b.a,b.b)*dw/canvas.width})
  }
  draw(img,...a)
 }
 const written=[],drawText=ctx.fillText.bind(ctx)
 ctx.fillText=function(str,x,y,width){
  if(width>0&&ctx.textAlign==='center'&&ctx.textBaseline==='middle'){
   const pt=ctx.getTransform().transformPoint(new DOMPoint(x,y))
   written.push({key:'word/'+str,x:pt.x/canvas.width,y:pt.y/canvas.height,width:width/canvas.width})
  }
  drawText(...arguments)
 }
 let age=0,last='',chosen=false,rand=seed,gateAge=0
 const randomIndex=n=>Math.floor(((rand=Math.imul(rand,22695477)+1>>>0)/4294967296)*n)
 window.beforeGlass=()=>{sheets.length=written.length=0}
 window.readGlass=(picking,portal)=>{
  if(!picking){age=0;chosen=false;window.steered=false}
  const word=window.heard_?.findLast(e=>e[1]==='word')?.[2]
  const cards=sheets.filter(z=>z.width>.04&&z.x>0&&z.x<1&&z.y>0&&z.y<1).sort((a,b)=>a.x-b.x)
  if(portal){
   if(cards.length===1&&cards[0].width>.105&&Math.abs(cards[0].x-.5)<.01&&word)memory.set(word,cards[0].key)
   if(cards.length!==3){gateAge=0;return}
   if(++gateAge!==13)return
   const i=cards.findIndex(v=>v.key===memory.get(word))
   if(i<0&&policy==='match')window.unmatched??=[F,word,cards,memory.get(word)]
   ;(window.gatesSeen??=[]).push([F,word,i])
   run.steer(policy==='match'?i-1:policy==='right'?1:policy==='random'?randomIndex(3)-1:-1)
   if(window.inspectTurn){const po=run.debug().portal();window.gatesSeen.at(-1).push(po.s.lane,run.state().picking,run.state().busy)}
   return
  }
  if(!picking||chosen)return
  if(written.length>=2){
   const text=written.slice(-2)
   if(text[0].x<.5&&text[1].x>.5&&Math.abs(text[0].y-text[1].y)<.02){
    cards.splice(0,cards.length,...text)
    memory.set(word,'word/'+word)
   }
  }
  if(cards.length<2)return
  const bar=document.querySelector('[data-coach]'),pic=bar?.querySelector('[role=img][style*=background]')
  if(pic&&!cards[0].key.startsWith("word/")&&bar.dataset.coach===word+'|'){
   const style=pic.style,w=parseFloat(style.width)
   memory.set(word,sig(style.backgroundImage,-parseFloat(style.backgroundPositionX)/w,-parseFloat(style.backgroundPositionY)/w))
  }
  if(word!==last){last=word;age=0}
  if(++age<13)return
  const pair=cards.slice(-2),key=memory.get(word)
  let i=pair.findIndex(v=>v.key===key)
  if(policy==='match'&&i<0){
   if(age>450)window.unmatched=[F,word,bar?.dataset.coach,key,pair]
   return
  }
  if(policy==='left')i=0
  if(policy==='right')i=1
  if(policy==='random')i=randomIndex(2)
  const press=i?run.input.setRight:run.input.setLeft
  attempt=[word,i,pair[i].key===key]
  chosen=true;window.steered=true
  press(true);press(false)
 }
}
exports.test=async(p,k,o,policy,errs)=>{
 await p.evaluate(()=>{window.eyes=false;window.fastGlass=true;window.inspectTurn=true})
 let end
 for(let i=0;i<240&&!end;i++){
  // Let the live strip update once. Time spent waiting for the bar is
  // not part of the player's reaction time.
  if(await p.evaluate(()=>__path.run.state().picking&&!window.steered&&document.querySelector('[data-coach]')?.dataset.coach!==__path.run.state().word+'|'))await p.waitForTimeout(110)
  end=await p.evaluate(()=>{go(90,33);const d=__path.run.debug();return window.unmatched||d.s.done||!d.playing()})
 }
 const r=await p.evaluate(()=>{
  const d=__path.run.debug(),s=__path.run.state(),words=__path.link.config.host.nextWords(99)
  const graded=reports.filter(e=>e[2]!==null)
  const mismatch=decisions.filter(([f,w,i,ok],n)=>graded[n]?.[0]!==f||graded[n]?.[1]!==words.find(a=>a.es===w)?.id||graded[n]?.[2]!==ok)
  return {f:F,won:d.s.done&&s.lives>0,lives:s.lives,n:s.task,total:s.tasks,word:s.word,gateErrors:gateOutcomes.filter(e=>!e[2]),missing:words.filter(w=>!decisions.some(([,es])=>es===w.es)).map(w=>w.es),decisions:decisions.length,reports:graded.length,mismatch,wrong:graded.filter(e=>e[2]===false).length,unmatched:window.unmatched}
 })
 if(process.env.TRACE)console.log(await p.evaluate(()=>[reports.filter(a=>a[2]!==null&&!decisions.some(b=>b[0]===a[0])).slice(0,3),decisions,window.gateOutcomes,window.gatesSeen,window.hits,__path.run.debug().s.lastMiss,noise.filter(a=>/wrong|heart|impact/i.test(a[1])).slice(-10)]))
 const ok=!errs.length&&!r.unmatched&&r.reports===r.decisions&&(policy==='match'?r.won&&!r.gateErrors.length&&!r.missing.length&&r.decisions===r.total&&!r.mismatch.length&&!r.wrong:r.wrong>0&&(k<2||!r.won&&r.lives<=0))
 console.log(k+1,o,process.env.SEED,policy,ok?'PASS':'FAIL',ok?[r.decisions,r.wrong,r.lives]:JSON.stringify([r,errs.slice(0,2)]))
 if(!ok){await p.screenshot({path:(process.env.OUT||'.')+'/fail-'+[k,o,policy,process.env.SEED,r.n].join('-')+'.png'});process.exitCode=1}
}
