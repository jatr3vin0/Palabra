// Run a persistent learner. No recordings of controls or solution calls.
// A decision uses only recorded audio, drawn sprites and the visible pad.
const {chromium,webkit}=require('playwright'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../..'),env=process.env

function clock(){
 let time=1000,id=0,frames=[],polls=new Map()
 const every=window.setInterval.bind(window),clear=window.clearInterval.bind(window)
 window.setInterval=(fn,ms,...args)=>{
  if(ms!==100)return every(fn,ms,...args)
  polls.set(-(++id),{fn,next:time+ms});return -id
 }
 window.clearInterval=i=>polls.delete(i)||clear(i)
 performance.now=()=>time
 window.requestAnimationFrame=f=>{frames.push([++id,f]);return id}
 window.cancelAnimationFrame=i=>{frames=frames.filter(x=>x[0]!==i)}
 window.tick=()=>{
  time+=50
  const q=frames;frames=[]
  for(const [,f] of q)f(time)
  for(const p of polls.values())if(time>=p.next){p.next+=100;p.fn()}
 }
 // Synthetic touches do not get a browser pointer id. Move and lift
 // are sent to the captured element throughout the gesture.
 const capture=Element.prototype.setPointerCapture
 Element.prototype.setPointerCapture=function(n){if(n!==91&&n!==92)capture.call(this,n)}
 HTMLMediaElement.prototype.play=()=>Promise.resolve()
 window.noise=[];window.F=0;window.progressAt=0
}

function play({offset,skip,slips}){
 // Optional stress run. Keep the road seed independent of the errors.
 // Average one in five over many runs, allowing clusters after a good run.
 function mistake(i){
  if(!slips)return (i+offset)%5===0
  slips=(Math.imul(slips,1664525)+1013904223)>>>0
  return slips/4294967296<(window.slipRate??.2)
 }
 const memory=new Map(JSON.parse(sessionStorage.getItem('word-images')||'[]'))
 const pad=name=>document.querySelector('[aria-label="'+name+'"]')
 const lit=name=>pad(name)?.classList.contains('pal-lit')
 const events=[],stalls=[],attempts=[],trace=[]
 const keys={},heldSince={},phases=[]
 let lastAction=0,quiet=0,seen='',since=0,chosen=false,jumps=0,miss=0,prev='',lastCue=0
 function button(id,name){
  if(keys[id]?.name===name||!keys[id]&&!name)return
  const send=(el,type,x)=>el.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:+id,bubbles:true,cancelable:true,clientX:x}))
  if(keys[id]){
   send(keys[id].el,'pointerup',keys[id].x)
   delete keys[id]
  }
  const cell=name&&pad(name)
  if(!cell)return
  const el=id===91?cell.parentElement:cell,r=cell.getBoundingClientRect(),x=r.left+r.width/2
  keys[id]={name,el,x}
  send(el,'pointerdown',x)
  events.push([F,name])
 }
 function act(id,name){
  if(name!==phases[id]){
   phases[id]=name;heldSince[id]=F
   if(!name)button(id,null)
  }
  const age=F-heldSince[id]
  if(!name||age<7)return
  if(id===91)return button(id,name)
  const duration=name==='Saltar'?16:12
  if((age-7)%duration===duration-2)button(id,null)
  if((age-7)%duration===0){
   button(id,null)
   if(name==='Saltar'&&++jumps%10===skip){miss++;events.push([F,'miss']);return}
   button(id,name)
  }
 }
 window.walk=()=>{
  const start=performance.now()
  // Who hears "¡Derecha!" has heard the word "derecha" (voice.ts may lend a word the recording of its shout).
  const raw=timeline.findLast(e=>e[1]==='start')?.[2],plain=raw?.replace(/^¡([^!]+)!$/,(_,x)=>x.toLowerCase())
  const bar=document.querySelector('[data-coach]'),word=bar&&bar.dataset.coach===raw+'|'?raw:plain
  const {sprites,signs,sig}=window.visibleInk()
  const pair=signs.length===2&&signs[0].x<.5&&signs[1].x>.5&&Math.abs(signs[0].y-signs[1].y)<.02
  const cards=pair?signs:sprites
  if(!pad('Saltar')&&sprites.length===1&&sprites[0].width>.105&&Math.abs(sprites[0].x-.5)<.01&&word)memory.set(plain,sprites[0].key)
  const pic=bar?.querySelector('[role=img][style*=background]')
  if(pic&&word&&bar.dataset.coach===word+'|'){
   const style=pic.style
   memory.set(plain,sig(style.backgroundImage))
  }
  const choice=(!bar||bar.dataset.coach===word+'|')&&!pad('Saltar')&&[2,3].includes(cards.length)&&word
  const mark=choice?word+' '+cards.map(c=>c.key).join('|'):''
  if(mark!==seen){
   seen=mark;since=F;chosen=false
   button(91,null);button(92,null);phases.length=0
  }
  if(choice){
   if(!chosen&&F-since>=7){
    const key=memory.get(plain),i=cards.findIndex(v=>pair?window.knowsSign(word,v.key):v.key===key)
    if(i<0&&F-since<13)return
    const wrong=mistake(attempts.length)
    const index=i<0?0:wrong?(i+1)%cards.length:i
    const name=index===0?'Izquierda':index===cards.length-1?'Derecha':'Adelante'
    button(91,name)
    window.progressAt=F
    attempts.push([F,word,name,i<0?'unknown':wrong?'miss':'match'])
    chosen=true
   }else if(chosen&&F-since>10)button(91,null)
  }else if(pad('Saltar')){
   const dir=lit('Derecha')?'Derecha':lit('Izquierda')?'Izquierda':lit('Adelante')?'Adelante':null
   const action=lit('Saltar')?'Saltar':lit('Acción')?'Acción':null
   act(91,dir);act(92,action)
  }
  // An entire obstacle course can pass without a word. Count movement
  // of the visible progress bar, retaining the same dead-end timeout.
  const track=document.querySelector('[data-path] .from-cyan-300.to-amber-300')?.style.width
  if(track&&track!==window.walkedTo){window.walkedTo=track;window.progressAt=F}
  const cue=[track,word,bar?.dataset.coach,seen,phases[91],phases[92],document.querySelector('[data-lives]')?.dataset.lives].join('/')
  if(cue!==prev){trace.push([F,cue]);prev=cue;lastCue=F}
  if(F-lastCue===120)stalls.push([F,word])
  const progress=(noise.at(-1)?.[0]===F&&!['step','report'].includes(noise.at(-1)[1]))||timeline.at(-1)?.[0]>start-50||events.at(-1)?.[0]===F
  if(progress){quiet=Math.max(quiet,F-lastAction);lastAction=F}
 }
 window.stopWalk=()=>{
  sessionStorage.setItem('word-images',JSON.stringify([...memory]))
  return {events,stalls,attempts,jumps,miss,quiet:Math.max(quiet,F-lastAction)/20,trace}
 }
}
async function trip(){
 const [,,a='1',b='40',o='p',who='boy',kit='plain']=process.argv
 const browser=await (env.BROWSER==='webkit'?webkit:chromium).launch()
 const out=env.OUT||'.',id=[o,who,kit].join('-')
 const names={}
 for(const v of Object.values(require(root+'/public/voice-clips/manifest.json').clips))for(const [word,file] of Object.entries(v))names[file]=word
 try{
  fs.mkdirSync(out,{recursive:true})
  const resume=env.RESUME&&+a>1?JSON.parse(fs.readFileSync(path.join(env.RESUME,id+'-'+(+a-1)+'.save'))):null
  const p=await browser.newPage({storageState:resume?.storage,viewport:o==='p'?{width:393,height:750}:o==='l'?{width:741,height:323}:{width:+o.split('x')[0],height:+o.split('x')[1]},deviceScaleFactor:+(env.DPR||.4),hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'&&!/204/.test(m.text()))errors.push(m.text())})
  await p.addInitScript(clock)
  await p.addInitScript(require('./road-ear.cjs').install,names)
  for(let k=+a-1;k<+b;k++){
   errors.length=0
   const seed=1+(k+(o==='p'?0:6)+(kit==='plain'?0:2)+(who==='boy'?0:3))%25
   await require('./road-start.cjs')(p,k)
   await p.goto(env.QUEST_URL||'http://127.0.0.1:8150/')
   await p.waitForFunction(()=>window.__quest,null,{polling:50})
   if(k===+a-1&&resume)await p.evaluate(memory=>sessionStorage.setItem('word-images',memory),resume.memory)
   await p.evaluate(({k,who,kit,seed})=>{
    let value=seed
    Math.random=()=>((value=Math.imul(value,1664525)+1013904223>>>0)/4294967296)
    window.__pathSeed=seed
    const q=__quest,s=q.save()
    s.gender=who;s.route=k
    s.gear=kit==='plain'?{}:{helmet:8,breastplate:8,shield:8,sword:8,belt:8,shoes:8}
    q.closeAll();q.path(k)
   },{k,who,kit,seed})
   await p.waitForFunction(()=>!!window.__path?.run,null,{polling:50})
   await p.evaluate(require('./road-fair.cjs').install,{policy:'walk',seed})
   await p.evaluate(()=>{
    const host=__path.link.config.host,heard=host.heard
    host.heard=(name,...args)=>{noise.push([F,name]);heard(name,...args)}
   })
   if(env.IDLE)await p.evaluate(n=>{window.idle_=n},+env.IDLE) // how many steps without any progress before we call it stuck
   if(env.MAXF)await p.evaluate(n=>{window.__maxF=n},+env.MAXF)
   await p.evaluate(play,{offset:seed%5,skip:seed%10,slips:Number(env.SLIPS)||0})
   let end,cycles=0
   while(!end){
    if(env.TRACE&&cycles++%50===0)console.log(await p.evaluate(()=>[F,stopWalk().trace.slice(-2),stopWalk().attempts.slice(-1),stopWalk().events.slice(-1)]))
    end=await p.evaluate(async ([echo,env_steps])=>{
     const d=__path.run.debug()
     for(let i=0;i<(echo?2:+(env_steps));i++){
      if(window.loadingDuration){await window.loadingDuration;window.loadingDuration=null}
      F++;beforeGlass();advanceVoice();tick();await Promise.resolve();walk()
      {const s=d.s,l=window.lastSteps??=[];l.push([F,+s.x.toFixed(2),+(s.y||0).toFixed(2),+(s.v||0).toFixed(1),s.ground?1:0,s.jumps||0,s.phase,+(s.stun||0).toFixed(1),+(s.water||0).toFixed(1),s.ladder?1:0,(d.padCues?.()??[]).join('+')]);if(l.length>300)l.shift();if(F%20===0)(window.path_??=[]).push([F,s.room??Math.round(s.z),s.n,s.phase,+s.x.toFixed(1),+(s.y||0).toFixed(1),s.lives])} // his last 15 seconds, to see why he got stuck
      if(echo&&!window.checkedEcho&&document.querySelector('[aria-label=Saltar]')){
       const clip=timeline.findLast(a=>a[1]==='start')
       if(clip?.[2]===echo&&performance.now()-clip[0]>.25*1000&&d.game.task()[0]!==echo){
        window.checkedEcho=true
        return 'echo'
       }
      }
      if(d.s.done||!d.s.lives)return d.s.lives?'won':'lost'
      if(F>=+(window.__maxF||12000)||F-progressAt>(window.idle_||1000))return 'timeout'
     }
    },[env.CHECK_ECHO,env.STEPS||2])
    // FILM=20 : a picture every 20 seconds of play, to look at the whole road with one's own eyes
    if(env.FILM){const f=await p.evaluate(()=>F/20);if(f>=(p.film??+(env.FROM||3))||end){p.film=f+ +env.FILM;await p.screenshot({path:path.join(out,id+'-'+(k+1)+'-'+String(Math.round(f)).padStart(3,'0')+'.jpg'),quality:80,type:'jpeg'})}if(end)p.film=3}
    if(end==='echo'){
     await p.screenshot({path:path.join(out,id+'-echo.png')})
     await p.evaluate(es=>{
      const bar=document.querySelector('[data-coach]'),h=__path.link.config.host,say=h.speak
      if(bar?.dataset.coach!==es+'|')throw Error('Speaker shows '+bar?.dataset.coach+' during '+es)
      let heard
      h.speak=(x,...args)=>{heard=x;say(x,...args)}
      bar.click()
      h.speak=say
      if(heard!==es)throw Error('Speaker repeated '+heard+' during '+es)
     },env.CHECK_ECHO)
     end=null
    }
   }
   if(env.CHECK_ECHO&&!await p.evaluate(()=>window.checkedEcho))errors.push('Echo not reached')
   const r=await p.evaluate(()=>{
    const {run,link}=__path,words=link.config.host.nextWords(99)
    const struck=[...[...reports.filter(a=>a[2]!==null),...lessons].map(([f,id])=>[f,id]),...gateOutcomes.map(([f,es])=>[f,words.find(w=>w.es===es)?.id])]
    const asked=new Set(struck.map(row=>row[1]))
    const result=link.result({win:false,stars:0,coins:0,wordsHeard:[]}).practiced
    const audit=[]
    if(struck.length>24)audit.push('over budget '+struck.length)
    if(window.beforePath&&[...asked].some(id=>!beforePath.includes(id)))audit.push('not met before entry')
    if(result.some(w=>!asked.has(w.id))||asked.size!==result.length)audit.push('results differ from answers')
    const last=new Map([...reports.filter(a=>a[2]!==null).map(([f,id,ok])=>[f,words.find(w=>w.id===id)?.es,ok]),...gateOutcomes].sort((a,b)=>a[0]-b[0]).map(([,w,ok])=>[w,ok]))
    // Capture a diagnostic only after the last input.
    const {s,game}=run.debug(),where=[s.n,s.phase,s.x,s.y,s.z,game.goal(),s.stopReason]
    return {...stopWalk(),audit,where,lastSteps:window.lastSteps,path:window.path_,lessons,repeats,charges,gateLessons,timeline,noise,gateOutcomes,reports,seconds:F/20,lives:run.state().lives,at:run.state().task,right:words.filter(w=>last.get(w.es)).length,total:words.length,help:link.config.help}
   })
   errors.push(...r.audit)
   const memory=await p.evaluate(()=>sessionStorage.getItem('word-images'))
   fs.writeFileSync(path.join(out,id+'-'+(k+1)+'.save'),JSON.stringify({memory,storage:await p.context().storageState()}))
   fs.writeFileSync(path.join(out,id+'-'+(k+1)+'.json'),JSON.stringify({id,k,seed,end,errors,...r}))
   // questions asked, and the longest stretch of road without one (the last word belongs near the end)
   const at=r.attempts.map(a=>a[0]/20),gap=Math.max(...at.map((t,i)=>t-(at[i-1]||0)),r.seconds-(at.at(-1)||0))
   console.log(k+1,id,end,r.seconds,r.lives,r.quiet,r.right+'/'+r.total,r.stalls.length,errors.length,'q'+at.length,'gap'+gap.toFixed(0),'last'+(at.at(-1)||0).toFixed(0))
   if(errors.length||r.repeats.length||r.charges.length||end==='timeout'){
    process.exitCode=1
    await p.screenshot({path:path.join(out,id+'-'+(k+1)+'.png')})
    if(env.STOP)break
   }
  }
 }finally{await browser.close()}
}
if(require.main===module)trip().catch(e=>{console.error(e);process.exitCode=1})
module.exports={thumb:play} // family-year.cjs walks with the same thumb
