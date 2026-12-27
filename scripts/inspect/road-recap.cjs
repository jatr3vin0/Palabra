// Play the road entry (even after skipping the shared instructions).
// Compare the cards actually matched and the audio actually played with
// every planned target. A recap should never grade a word or spend a life.
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {BROWSER='chromium',QUEST_URL,OUT,REAL}=process.env
const manifest=require('../../public/voice-clips/manifest.json')
const clips=new Map()
for(const part of Object.values(manifest.clips))for(const [es,file] of Object.entries(part)){
 if(!clips.has(es))clips.set(es,new Set())
 clips.get(es).add(file)
}
const bank=JSON.parse(execFileSync('bun',['-e',`
 globalThis.Image=class{}
 const {ALL_WORDS}=require('./src/quest/words')
 console.log(JSON.stringify(ALL_WORDS.map(w=>w.id)))
`],{maxBuffer:1e6}))
async function play(browser,k,mode){
 const wide=!!(k%2)
 const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:wide?{width:741,height:323}:{width:338,height:582}})
 const errors=[]
 p.setDefaultTimeout(16000)
 p.on('pageerror',e=>errors.push(e.message))
 try{
  await p.addInitScript(({ids,real})=>{
   localStorage.setItem('palabra.quest.mastery.v1',JSON.stringify(Object.fromEntries(ids.map(id=>[id,{s:2,box:2,right:3,wrong:0,last:Date.now()-100000}]))))
   if(!real){
    const delay=window.setTimeout.bind(window)
    window.setTimeout=(fn,ms,...a)=>delay(fn,ms===350&&document.querySelector('[data-meet=recap]')?20:ms,...a)
   }
   window.recapClips=[]
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){
    const es=document.querySelector('[data-meet=recap]')?.dataset.now
    if(!es||!this.src.includes('/voice-clips/'))return play.call(this)
    const file=this.src.split('/voice-clips/')[1].split('?')[0]
    if(real){
     this.addEventListener('ended',()=>recapClips.push([es,file,this.currentTime,this.muted,this.volume]),{once:true})
     return play.call(this)
    }
    recapClips.push([es,file])
    setTimeout(()=>{this.dispatchEvent(new Event('playing'));this.dispatchEvent(new Event('ended'))},20)
    return Promise.resolve()
   }
  },{ids:mode==='new'?[]:bank.slice(0,mode==='mixed'?500:bank.length),real:!!REAL})
  await p.exposeFunction('snap',label=>p.screenshot({path:OUT+'/'+mode+k+label+'.png'}))
  await p.exposeFunction('turn',()=>p.setViewportSize({width:741,height:323}))
  await p.goto(QUEST_URL)
  await p.waitForFunction(()=>window.__quest)
  await p.evaluate(([k,mode])=>{__quest.closeAll();__quest.save().route=k;__quest.save().basics=mode==='new'?0:1;__quest.path(k,false)},[k,mode])
  await p.waitForSelector('[data-skip],[data-meet=recap],[data-path]')
  if(await p.locator('[data-skip]').count())await p.locator('[data-skip]').tap()
  const list=await p.evaluate(async({photo,rotate})=>{
   const sleep=()=>new Promise(r=>setTimeout(r,35))
   const words=[]
   let timer=Date.now(),saved
   while(!window.__path?.run){
    if(Date.now()-timer>16000)throw Error('stuck '+JSON.stringify([words,document.querySelector('[data-meet]')?.dataset]))
    await sleep()
    const root=document.querySelector('[data-meet=recap]')
    const es=root?.dataset.now
    if(!es||words.at(-1)===es)continue
    if(!words.length)saved=(__quest.copyNow(),localStorage.getItem('palabra.quest.mastery.v1'))
    const choices=[...root.querySelectorAll('[data-match]')]
    if(!choices.every(el=>{const r=el.getBoundingClientRect();return r.y>=0&&r.bottom<=innerHeight+1&&r.x>=0&&r.right<=innerWidth+1}))throw Error('clipped '+es)
    const target=choices.find(b=>b.dataset.match===es)
    if(!target||target.disabled||!root.querySelector('[data-replay]').innerText.includes(es))throw Error('missing '+es)
    if(!words.length&&photo)await window.snap('start')
    if(!words.length&&rotate){
     const wrong=choices.find(b=>b!==target)
     if(wrong){wrong.click();await sleep();if(root.dataset.now!==es)throw Error('advanced on wrong tap')}
     await window.turn()
     if(photo)await window.snap('turned')
     if(root.dataset.now!==es)throw Error('lost turn')
    }
    words.push(es);target.click();target.click();timer=Date.now()
   }
   return {words,scheduled:__path.link.config.host.runs.flat(),clips:recapClips,practiced:__path.link.practiced.size,unchanged:saved===(__quest.copyNow(),localStorage.getItem('palabra.quest.mastery.v1'))}
  },{photo:!!OUT&&k<2,rotate:k===0&&!REAL})
  assert(list.words.length>=2,JSON.stringify(list))
  assert.equal(list.words.length,new Set(list.words).size)
  assert.deepEqual(new Set(list.words),new Set(list.scheduled))
  assert.equal(list.practiced,0)
  assert(list.unchanged,'changed mastery')
  for(const es of list.words)assert(list.clips.some(([w,file,s,m,v])=>w===es&&clips.get(es)?.has(file)&&(!REAL||s>0&&!m&&v>0)),es+' '+JSON.stringify(list.clips))
  assert.deepEqual(errors,[])
  return list.words.length
 }finally{await p.close()}
}
;(async()=>{
 const b=await require('playwright')[BROWSER].launch()
 let runs=0,words=0,failed=0
 try{
  for(const mode of (process.env.MODES||'new,mixed,known').split(','))for(let k=0;k<Number(process.env.COUNT||40);k++){
   try{words+=await play(b,k,mode);runs++}
   catch(e){console.error(k+1,mode,e.message.slice(0,340));if(++failed>=3)return}
  }
 }finally{await b.close();console.log({BROWSER,runs,words,failed});if(failed)process.exitCode=1}
})()
