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
 window.beats=[]
 window.sequence=[];window.repeats=[];window.gateOutcomes=[];window.lessons=[];window.gateLessons=[];window.charges=[]
 // Gates and signs send their sounds directly, outside the footsteps
 // and action events. Keep those sounds in the film and the voice check.
 const sfx=host.sfx
 host.sfx=name=>{noise.push([F,name]);return sfx(name)}
 for(const method of ['gates','recall']){
  const make=host[method]
  if(make)host[method]=(...args)=>make(...args).map(g=>({...g,answer(ok){const id=g.id||g.es
   if(sequence.slice(-3).includes(id))repeats.push([F,g.es,sequence.slice(-3)])
   sequence.push(id)
   window.gateOutcomes.push([F,g.es,ok]);if(g.fresh){gateLessons.push(F);if(!ok)checkFree(g.es)}g.answer(ok)}}))
 }
 const wallet=()=>{const {lives,shield,answerHearts}=run.debug().s;return [lives,shield,answerHearts].join('/')}
 // The virtual clock can run several seconds in one microtask. Take
 // the second sample before the next physics frame, before other rewards.
 function checkFree(id){
  const before=wallet()
  requestAnimationFrame(()=>{if(wallet()!==before)charges.push([id,before,wallet()])})
 }
 const practice=host.practice
 host.practice=(id,ok,hint)=>{
  if(!ok)checkFree(id)
  if(attempt){choices.push([F,...attempt]);attempt=null}
  sequence.push(id);lessons.push([F,id,ok,hint])
  practice(id,ok,hint)
 }
 const report=host.report
 let attempt
 host.report=(...a)=>{
  if(a[1]!==null&&attempt){choices.push([F,...attempt]);attempt=null}
  if(a[1]!==null)sequence.push(a[0])
  reports.push([F,...a]);report(...a)
 }
 // Match the actual isolated PNG on the bar to the pixels on the canvas.
 const seenTiles=new WeakMap()
 const sig=url=>{
  const data=url.match(/data:image[^")]+/)?.[0]||''
  let h=2166136261
  for(let i=0;i<data.length;i++)h=Math.imul(h^data.charCodeAt(i),16777619)
  return String(h)
 }
 const sheets=[],canvas=document.querySelector('[data-path] canvas')
 const ctx=canvas.getContext('2d'),draw=ctx.drawImage.bind(ctx)
 ctx.drawImage=function(img,...a){
  if(a.length===4&&img instanceof HTMLCanvasElement&&img.width===192&&img.height===192){
   if(!seenTiles.has(img))seenTiles.set(img,sig(img.toDataURL()))
   const [dx,dy,dw,dh]=a,b=ctx.getTransform(),point=b.transformPoint(new DOMPoint(dx+dw/2,dy+dh/2))
   sheets.push({key:seenTiles.get(img),x:point.x/canvas.width,y:point.y/canvas.height,width:Math.hypot(b.a,b.b)*dw/canvas.width})
  }
  draw(img,...a)
 }
 const written=[],drawText=ctx.fillText.bind(ctx)
 ctx.fillText=function(str,x,y,width){
  if(width>0&&ctx.textAlign==='center'&&ctx.textBaseline==='middle'){
   const pt=ctx.getTransform().transformPoint(new DOMPoint(x,y))
   written.push({key:'word/'+str,x:pt.x/canvas.width,y:pt.y/canvas.height,width:Math.min(width,ctx.measureText(str).width)*Math.abs(ctx.getTransform().a)/canvas.width})
  }
  drawText(...arguments)
 }
 let age=0,last='',chosen=false,rand=seed,gateAge=0
 const randomIndex=n=>Math.floor(((rand=Math.imul(rand,22695477)+1>>>0)/4294967296)*n)
 window.beforeGlass=()=>{sheets.length=written.length=0}
// A written sign says what the word MEANS, on one line or two. The player knows the meanings from the opening
// lesson (the card shows the Spanish word with its English); matching the letters of the bar is not knowing.
const twoSigns=()=>{
 const out=[]
 for(let i=written.length-1;i>=0;i--){
  const w=written[i],line=out.find(z=>Math.abs(z.x-w.x)<.02&&Math.abs(z.low-w.y)<.06)
  if(line){line.key='word/'+w.key.slice(5)+' '+line.key.slice(5);line.low=w.y;line.lines.push(w.y);line.y=line.lines.reduce((a,b)=>a+b,0)/line.lines.length;line.width=Math.max(line.width,w.width)}
  else if(out.length<2)out.unshift({...w,low:w.y,lines:[w.y]})
  else break
 }
 return out
}
const lesson=new Map((window.__quest?.words||[]).map(w=>[w.es,w.en.toLowerCase()]))
window.knowsSign=(word,key)=>key.startsWith('word/')&&(lesson.has(word)?lesson.get(word).includes(key.slice(5).toLowerCase()):key.slice(5)===word)
 if(policy==='walk')window.visibleInk=()=>({sig,signs:twoSigns(),sprites:sheets.filter(z=>z.width>.04&&z.x>0&&z.x<1&&z.y>0&&z.y<1).sort((a,b)=>a.x-b.x)})
 window.readGlass=(picking,portal)=>{
  const state=run.state(),phase=portal&&run.debug().portal().s.phase
  const mode=phase==='coins'?'play':phase==='enter'&&!run.debug().portal().s.calls?'transition':picking||portal?'word':state.busy||state.waiting?'transition':'play'
  if(window.beats.at(-1)?.[1]!==mode)window.beats.push([F,mode])
  if(!picking){age=0;chosen=false;window.steered=false}
  const word=window.heard_?.findLast(e=>e[1]==='word')?.[2]
  const cards=sheets.filter(z=>z.width>.04&&z.x>0&&z.x<1&&z.y>0&&z.y<1).sort((a,b)=>a.x-b.x)
  if(portal){
   if(cards.length===1&&cards[0].width>.105&&Math.abs(cards[0].x-.5)<.01&&word)memory.set(word,cards[0].key)
   const text=twoSigns(),pair=text.length===2&&text[0].x<.5&&text[1].x>.5&&Math.abs(text[0].y-text[1].y)<.02
   if(pair){cards.splice(0,cards.length,...text);const own=text.find(z=>knowsSign(word,z.key));if(own)memory.set(word,own.key)}
   else if(cards.length!==3){gateAge=0;return}
   if(++gateAge!==13)return
   const i=cards.findIndex(v=>v.key===memory.get(word))
   if(i<0&&policy==='match')window.unmatched??=[F,word,cards,memory.get(word)]
   ;(window.gatesSeen??=[]).push([F,word,i])
   const index=policy==='match'?i:policy==='right'?cards.length-1:policy==='random'?randomIndex(cards.length):0
   run.steer(pair?(index===0?-1:1):index-1)
   if(window.inspectTurn){const po=run.debug().portal();window.gatesSeen.at(-1).push(po.s.lane,run.state().picking,run.state().busy)}
   return
  }
  // A teaching picture can also arrive during the run, between forks.
  // Give the real strip time to paint, as we do at the signs.
  if(!picking&&word&&!memory.has(word)){
   const row=document.querySelector('[data-coach]'),pic=row?.querySelector('[role=img][style*=background]')
   if(pic&&row.dataset.coach===word+'|'){
    const st=pic.style
    memory.set(word,sig(st.backgroundImage))
   }else if(window.lastTeaching!==word&&window.heard_?.at(-1)?.[1]==='word'){
    window.lastTeaching=word;window.teaching=true
   }
  }
  if(!picking||chosen)return
  if(written.length>=2){
   const text=twoSigns()
   if(text.length===2&&text[0].x<.5&&text[1].x>.5&&Math.abs(text[0].y-text[1].y)<.02){
    cards.splice(0,cards.length,...text)
    const own=text.find(z=>knowsSign(word,z.key));if(own)memory.set(word,own.key);else memory.delete(word)
   }
  }
  if(cards.length<2)return
  const bar=document.querySelector('[data-coach]'),pic=bar?.querySelector('[role=img][style*=background]')
  if(pic&&!cards[0].key.startsWith("word/")&&bar.dataset.coach===word+'|'){
   const style=pic.style
   memory.set(word,sig(style.backgroundImage))
  }
  if(word!==last){last=word;age=0}
  if(++age<13)return
  const pair=cards.slice(-2),key=memory.get(word)
  let i=pair.findIndex(v=>v.key===key)
  // Even for a blind policy, the observer needs a visible reference
  // to grade the recorded side. The policy below ignores the match.
  if(i<0){
   if(age>450)window.unmatched=[F,word,bar?.dataset.coach,key,pair]
   return
  }
  if(policy==='left')i=0
  if(policy==='right')i=1
  if(policy==='random')i=randomIndex(2)
  const press=i?run.input.setRight:run.input.setLeft
  attempt=[word,i,pair[i].key===key]
  if(window.inspectPickups){
   const painted=pair.every(v=>!v.key.startsWith('word/'))
   const record=window.inspectPickups
   if(painted){
    record.objects++
    if(!window.pickupShot)window.pickupShot=canvas.toDataURL('image/jpeg',.86)
   }else record.written++
   if(!!run.debug().s.flight?.pickup!==painted||run.state().press||
      pair.some(v=>v.x-v.width/2<0||v.x+v.width/2>1||v.y<0||v.y>1)||
      pair[0].x>=.5||pair[1].x<=.5||pair[0].key===pair[1].key)record.errors.push([F,word,pair])
  }
  chosen=true;window.steered=true
  press(true);press(false)
 }
}
exports.test=async(p,k,o,policy,errs)=>{
 await p.evaluate(()=>{window.eyes=false;window.fastGlass=true;window.inspectTurn=true})
 if(process.env.PICKUPS)await p.evaluate(()=>window.inspectPickups={objects:0,written:0,errors:[]})
 const rotate=process.env.ROTATE==='1'
 const turns=[]
 let end
 for(let i=0;i<240&&!end;i++){
  // Let the live strip update once. Time spent waiting for the bar is
  // not part of the player's reaction time.
  if(await p.evaluate(()=>__path.run.state().picking&&!window.steered&&document.querySelector('[data-coach]')?.dataset.coach!==__path.run.state().word+'|'))await p.waitForTimeout(110)
  if(await p.evaluate(()=>window.teaching)){await p.waitForTimeout(110);await p.evaluate(()=>window.teaching=false)}
  const step=await p.evaluate(({rotate,turns})=>{
   const run=__path.run,d=run.debug()
   for(let j=0;j<(rotate?90:1);j++){
    go(rotate?1:90,33)
    if(window.unmatched||d.s.done||!d.playing())return {end:true}
    if(window.teaching)break
    if(!rotate)continue
    const s=run.state(),po=d.portal()
    const turn=s.picking&&window.steered&&noise.at(-1)?.[1]==='jump'?'jump':s.busy?'transition':
     po?.s.phase==='fly'&&po.s.f>.94?(s.progress>=1?'finale':'portal'):''
    if(turn&&!turns.includes(turn))return {turn,state:[s.task,s.word,s.lives,decisions.length,gateOutcomes.length]}
   }
   return {}
  },{rotate,turns})
  if(process.env.SQUEEZE&&[3,12,25,48,77,95].includes(i)){
   await p.evaluate(()=>{__path.run.debug().blind(false);frames_(1,16)})
   await p.screenshot({path:process.env.OUT+'/road-'+i+'.jpg',quality:91})
  }
  end=step.end
  if(step.turn){
   const {width,height}=p.viewportSize()
   await p.setViewportSize(width>height?{width:393,height:750}:{width:741,height:323})
   await p.waitForFunction(()=>{const c=document.querySelector('[data-path] canvas');return c&&Math.abs(c.width/c.height-innerWidth/innerHeight)<.02},null,{polling:25,timeout:3000})
   const after=await p.evaluate(turn=>{
    const run=__path.run
    if(turn==='portal'){run.pause();frames_(30,33);run.resume()}
    const s=run.state()
    return [s.task,s.word,s.lives,decisions.length,gateOutcomes.length]
   },step.turn)
   if(JSON.stringify(after)!==JSON.stringify(step.state))errs.push(['lost progress turning',step,after])
   turns.push(step.turn)
  }
 }
 const r=await p.evaluate(()=>{
  const d=__path.run.debug(),s=__path.run.state(),words=__path.link.config.host.nextWords(99)
  const graded=reports.filter(e=>e[2]!==null)
  const contacts=[...graded,...lessons].sort((a,b)=>a[0]-b[0])
  const shows=reports.filter(e=>e[2]===null)
  const missingShow=lessons.filter(([f,id])=>shows.filter(([t,w])=>t<f&&w===id).length!==1)
  const mismatch=decisions.filter(([f,w,i,ok],n)=>contacts[n]?.[0]!==f||contacts[n]?.[1]!==words.find(a=>a.es===w)?.id||contacts[n]?.[2]!==ok)
  // Gate answers go directly into the engine through linkPath. Confirm
  // the final right/wrong totals per word as well as the host reports.
  const scores=new Map()
  for(const [f,es,...result] of [...decisions,...gateOutcomes]){
   if(lessons.some(a=>a[0]===f)||gateLessons.includes(f))continue
   const pair=scores.get(es)||[0,0]
   pair[result.at(-1)?0:1]++
   scores.set(es,pair)
  }
  for(const {es,right,wrong} of __path.link.practiced.values()){
   const pair=scores.get(es)||[0,0]
   pair[0]-=right;pair[1]-=wrong
   scores.set(es,pair)
  }
  const delta=[...scores].filter(([,v])=>v[0]||v[1])
  return {delta,repeats,charges,missingShow,f:F,won:d.s.done&&s.lives>0,lives:s.lives,n:s.task,total:s.tasks,word:s.word,gateErrors:gateOutcomes.filter(e=>!e[2]),gates:gateOutcomes.filter(a=>a[2]).length,expected:__path.link.config.host.runs?.flat().length,missing:words.filter(w=>![...decisions,...gateOutcomes].some(([,es])=>es===w.es)).map(w=>w.es),decisions:decisions.length,reports:contacts.length,mismatch,wrong:gateOutcomes.filter(e=>!e[2]).length+graded.filter(e=>e[2]===false).length,unmatched:window.unmatched}
 })
 if(process.env.TRACE)console.log(await p.evaluate(()=>[reports.filter(a=>a[2]!==null&&!decisions.some(b=>b[0]===a[0])).slice(0,3),decisions,window.gateOutcomes,window.gatesSeen,window.hits,__path.run.debug().s.lastMiss,noise.filter(a=>/wrong|heart|impact/i.test(a[1])).slice(-10)]))
 if(rotate){
  console.log('ROTATE',turns.join(','))
  for(const turn of ['jump','portal','finale'])if(!turns.includes(turn))errs.push('missed rotation at '+turn)
 }
 if(process.env.PICKUPS){
  const {record,shot}=await p.evaluate(()=>({record:window.inspectPickups,shot:window.pickupShot}))
  if(shot&&process.env.OUT)require('node:fs').writeFileSync(process.env.OUT+'/'+(k+1)+o+'.jpg',Buffer.from(shot.split(',')[1],'base64'))
  if(record.errors.length||record.objects+record.written!==r.decisions||policy==='match'&&!record.objects)errs.push(record)
  console.log('Pickups',record.objects,'signs',record.written,'finale',r.gates)
 }
 const ok=!r.repeats.length&&!r.charges.length&&!r.missingShow.length&&!r.mismatch.length&&!r.delta.length&&!errs.length&&!r.unmatched&&r.reports===r.decisions&&(policy==='match'?r.won&&!r.gateErrors.length&&!r.missing.length&&(r.expected?r.decisions+r.gateErrors.length+r.gates===r.expected&&r.expected<=24:r.decisions===r.total)&&!r.wrong:r.wrong>0&&(!r.won&&r.lives<=0))
 console.log(k+1,o,process.env.SEED,policy,ok?'PASS':'FAIL',ok?[r.decisions,r.wrong,r.lives]:JSON.stringify([r,errs.slice(0,2)]))
 if(!ok){await p.screenshot({path:(process.env.OUT||'.')+'/fail-'+[k,o,policy,process.env.SEED,r.n].join('-')+'.png'});process.exitCode=1}
}
