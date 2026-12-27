// Real media, real touch. Accelerate only the lead-in, never the recordings.
const {webkit,chromium}=require('playwright'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const first=JSON.parse(execFileSync('bun',['-e',`
globalThis.Image=class{}
const {BY_ES}=require('./src/quest/paths/link')
console.log(JSON.stringify(['derecha','izquierda','salta','abre','casa','rojo'].map(es=>BY_ES.get(es).id)))
`]))
;(async()=>{
 const b=await (process.env.KIT==='chrome'?chromium:webkit).launch()
 const errors=[]
 try{
  for(let k=0;k<Number(process.env.COUNT||40);k++){
   const p=await b.newPage({isMobile:true,hasTouch:true,viewport:k%2?{width:741,height:323}:{width:338,height:582}})
   p.on('pageerror',e=>errors.push(String(e)))
   await p.addInitScript(ids=>{
    localStorage.setItem('palabra.quest.mastery.v1',JSON.stringify(Object.fromEntries(ids.map((id,i)=>[id,{s:1,box:0,right:0,wrong:0,last:Date.now()-100*i}]))))
    const raf=requestAnimationFrame.bind(window)
    let time=0
    window.requestAnimationFrame=fn=>raf(ms=>{if(ms>time)time=ms;fn(time)})
    window.fast=()=>{time+=50}
    window.played=[]
    const play=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(){
     if(!this.audit){
      this.audit=true
      this.addEventListener('playing',()=>{
       if(!this.src.includes('/voice-clips/'))return
       window.clip=this
       if(window.interrupt){window.interrupt=false;this.pause()}
      })
      this.addEventListener('ended',()=>{
       if(this.src.includes('/voice-clips/'))played.push([this.src,this.currentTime,this.muted,this.volume])
      })
     }
     return play.call(this)
    }
   },first)
   await require('./road-match.cjs')(p)
   await p.goto(process.env.QUEST_URL)
   await p.waitForFunction(()=>window.__quest)
   await p.evaluate(k=>{
    __quest.closeAll();__quest.path(k)
    window.interrupt=k===0
    const pulse=()=>{if(window.__path?.run?.state().picking)return;fast();requestAnimationFrame(pulse)}
    pulse()
   },k)
   const bar=p.locator('[data-coach]')
   await bar.waitFor({timeout:35000})
   const word=(await bar.getAttribute('data-coach')).split('|')[0]
   assert.equal(word,'derecha')
   await p.waitForFunction(()=>window.clip?.src.includes('/voice-clips/'),null,{timeout:4000})
   const complete=n=>p.waitForFunction(n=>played.length>=n,n,{timeout:1900})
   if(k)await complete(1)
   else await p.waitForTimeout(1700)
   await bar.locator('span').first().tap()
   await complete(k?2:1)
   const played=await p.evaluate(()=>window.played)
   for(const [src,t,muted,volume] of played){
    assert(src.endsWith(require('../../public/voice-clips/manifest.json').clips.narrator[word]))
    assert(t>.5&&!muted&&volume>0)
   }
   console.log(k+1,word,played.length,k?'replayed':'recovered')
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
