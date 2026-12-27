// Virtual frame clock, real browser MP3 durations and the real voice queues.
// Every line, including requests replaced before playback, goes to the timeline.
if(require.main===module){process.env.EAR='1';process.env.FRESH='1';require('./paths.cjs')}
exports.install=names=>{
 const play=HTMLMediaElement.prototype.play
 window.timeline=[]
 const tasks=new Map()
 function step(){
  const d=window.__path?.run?.debug()
  return !d||d.stage()?null:[d.s.n,d.s.phase,d.s.done].join('/')
 }
 window.rememberTask=(es,how)=>how==='task'?tasks.set(es,step()):tasks.delete(es)
 let active=null
 window.advanceVoice=()=>{
  if(active&&performance.now()>=active.end){
   const a=active;active=null
   timeline.push([a.end,'end',a.name])
   if(a.task&&a.task!==step())timeline.push([a.end,'unfinished instruction',a.name,a.task,step()])
   a.el.dispatchEvent(new Event('ended'))
  }
 }
 HTMLMediaElement.prototype.play=function(){
  const url=this.src.split('?')[0],name=names[url.split('/voice-clips/')[1]]
  if(!name)return play.call(this)
  // The game stops its frame clock at win. The result page opens on a
  // separate 900 ms timer, so its chest announcement is outside this run.
  const start=performance.now()+(window.gameEnd?Date.now()-window.gameEnd:0)
  if(active)timeline.push([start,'overlap',active.name,name])
  const a=active={el:this,name,end:Infinity}
  const requested=tasks.get(name)
  a.task=requested
  if(requested&&requested!==step())timeline.push([start,'late instruction',name,requested,step()])
  tasks.delete(name)
  timeline.push([start,'start',name])
  this.dispatchEvent(new Event('playing'))
  const meta=new Audio()
  window.loadingDuration=new Promise((ok,fail)=>{
   meta.onloadedmetadata=()=>{
    if(!Number.isFinite(meta.duration))return fail(Error('No duration '+name))
    a.end=start+1000*meta.duration
    ok()
   }
   meta.onerror=()=>fail(Error('No clip '+name))
   meta.preload='metadata';meta.src=url
  })
  return Promise.resolve()
 }
}
exports.test=async(p,k,errs)=>{
 await p.evaluate(()=>{window.eyes=false;window.fastGlass=true})
 let end
 for(let i=0;i<12000&&!end;i++){
  end=await p.evaluate(async()=>{
   if(window.loadingDuration){await window.loadingDuration;window.loadingDuration=null}
   if(window.teaching){await new Promise(ok=>setTimeout(ok,110));window.teaching=false}
   const state=__path.run.state()
   // The bar can name the next word while its picture is still hidden
   // behind a portal. Yield a real HUD poll even with identical text.
   if(state.picking&&!state.busy&&!state.portal&&!window.steered)await new Promise(ok=>setTimeout(ok,105))
   // Yield at the same interval as the film so browser events land on time.
   return go(8,33)
  })
 }
 return exports.inspect(p,k,errs,end)
}
exports.inspect=async(p,k,errs,end)=>{
 const data=await p.evaluate(()=>({beats,runs:__path.link.config.host.runs,met:window.beforePath,recent:window.introduced,own:__path.link.config.host.nextWords(99),timeline,noise,heard:window.heard_||[],words:__path.link.config.host.nextWords(99).map(w=>w.es),decisions,gates:gateOutcomes,duration:F*33,done:__path.run.debug().s.done,lives:__path.run.state().lives,unmatched:window.unmatched}))
 const {timeline,noise,heard,words,decisions,gates,duration}=data
 const events=[...timeline.map(([ms,...a])=>[ms-1000,...a]),...noise.filter(a=>!['report','speak'].includes(a[1])).map(([f,...a])=>[f*33,'sound',...a]),...[...decisions,...gates].map(([f,w,...a])=>[f*33,'decision',w,...a])]
 const starts=events.filter(a=>a[1]==='start').map(a=>[...a])
 for(const [f,kind,es] of [...heard].reverse()){
  const clip=starts.find(a=>a[0]>=f*33-40&&a[2]===es&&!a[3])
  if(clip)clip[3]=true
  events.push([f*33,clip?'request':'dropped or shortened',es,kind])
 }
 const issues=[...errs],count=new Map(),last=new Map(),ended=new Map()
 let busy=0,active=null,lastHand=-Infinity,lastStep=-Infinity,lastPop=-Infinity
 for(const row of events.sort((a,b)=>a[0]-b[0])){
  const [ms,event,name]=row
  console.log((ms/1000).toFixed(3),...row.slice(1))
  if(event==='sound'&&name==='act'){
   if(ms-lastHand<190)issues.push(['rapid hand',ms,ms-lastHand])
   lastHand=ms
  }
  if(event==='sound'&&name==='pop'){
   if(ms-lastPop<70)issues.push(['rapid pop',ms,ms-lastPop])
   lastPop=ms
  }
  if(event==='sound'&&name==='step'){
   if(ms-lastStep<110)issues.push(['rapid step',ms,ms-lastStep])
   lastStep=ms
  }
  if(event==='start'){
   if(ms-last.get(name)<20000)issues.push(['repeat',ms,name])
   count.set(name,(count.get(name)||0)+1);last.set(name,ms);active=row
  }else if(event==='end'){
   if(active)busy+=ms-active[0]
   ended.set(name,ms);active=null
  }else if(event==='decision'&&(!(ended.has(name))||ms-ended.get(name)<800||active?.[2]===name))issues.push(['too soon',ms,name])
  else if(event==='unfinished instruction'||event==='late instruction'||event==='overlap'||event==='sound'&&active&&['bad','win','wrongAnswer','heartHit','shatter'].includes(name))issues.push(row)
 }
 if(active)busy+=duration-active[0]
 if(!data.runs&&(k===28||k===30)){
  const heard=[...ended.keys()].map(s=>/letra ([LSURZ])\./.exec(s)?.[1]).join('')
  if(heard!==(k===28?'LUZ':'SUR'))issues.push(['unvoiced tiles',heard])
 }
 if(data.runs){
  const actual=[...decisions,...gates].sort((a,b)=>a[0]-b[0])
  const planned=data.runs.flat()
  if(actual.length>24||!actual.length||planned.join('|')!==actual.map(a=>a[1]).join('|'))issues.push(['schedule',actual.length,planned.length])
  for(const id of data.recent||[]){
   const w=data.own.find(w=>w.id===id),n=actual.filter(a=>a[1]===w?.es).length
   if(n<2||n>3)issues.push(['lesson',id,n])
  }
  for(const w of data.own)if(data.met&&!data.met.includes(w.id))issues.push(['unseen',w.es])
  for(const [,kind,name] of heard)if(kind!=='word'||!planned.includes(name))issues.push(['outside question',kind,name])
  const periods=[]
  let play=0,longest=0,at=0,n=0,start=0
  for(let i=0;i<data.beats.length;i++){
   const [f,mode]=data.beats[i],to=data.beats[i+1]?.[0]??duration/33
   if(mode==='play'){play+=to-f;at+=to-f}
   if(mode==='word'){
    if(at>10||!periods.length){periods.push([+(at*.033).toFixed(2),0]);start=f;at=0}
    periods.at(-1)[1]+=actual.filter(([t])=>t>=f&&t<to).length
    // The interval counter stops when signs are requested. A missing
    // sheet can still leave a silent freeze before the voice starts.
    const onset=starts.find(([ms])=>ms>=f*33-40&&ms<to*33)
    if(!onset||onset[0]-f*33>3000)issues.push(['waiting for signs',f,onset?.[0]-f*33])
    longest=Math.max(longest,(to-start)*.033)
   }
  }
  for(const [seconds,n] of periods)if(n<2||n>3||seconds<15||seconds>20)issues.push(['rhythm',seconds,n])
  console.log('RHYTHM',k+1,actual.length,(play*.033).toFixed(2),longest.toFixed(2),JSON.stringify(periods))
 }else for(const word of words)if((count.get(word)||0)<3)issues.push(['under 3',word,count.get(word)||0])
 for(const [f,es,ok] of gates)if(!ok)issues.push(['missed gate',f,es])
 for(const [f,es,,ok] of decisions)if(!ok)issues.push(['missed sign',f,es])
 if(busy>duration/2)issues.push(['speech over half'])
 if(!data.done||!data.lives||data.unmatched)issues.push(['unfinished',end,data.unmatched])
 for(const issue of issues)console.log('FAIL',...issue)
 console.log('EAR',k+1,'seconds',duration/1000,'spoken',Math.round(100*busy/duration)+'%','choices',decisions.length,'gates',gates.length,'failures',issues.length)
 if(issues.length)process.exitCode=1
}
