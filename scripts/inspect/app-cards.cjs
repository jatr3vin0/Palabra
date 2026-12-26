// Slow picture sheets, early and repeated taps. Only the real end of the recording releases a card.
const pw=require('playwright'),assert=require('node:assert/strict')
async function run(){
 const b=await pw[process.argv[2]||'chromium'].launch()
 try{
 for(const viewport of [{width:393,height:750},{width:741,height:323}]){
  const p=await b.newPage({viewport,hasTouch:true,isMobile:true})
  p.setDefaultTimeout(12000)
  await p.route('**/pictos/*.webp',async r=>{await new Promise(done=>setTimeout(done,950));await r.continue()})
  await p.addInitScript(()=>{
    const play=HTMLMediaElement.prototype.play
    window.heard=[]
    HTMLMediaElement.prototype.play=function(){
      if(!this.watched){
        this.watched=true
        this.addEventListener('playing',()=>{
          if(!this.currentSrc.includes('voice-clips/'))return
          const v={text:document.querySelector('[data-word]')?.dataset.word,duration:this.duration}
          heard.push(v)
          this.addEventListener('ended',()=>{v.end=document.querySelector('[data-word]')?.dataset.word},{once:true})
        })
      }
      return play.call(this)
    }
  })
  await p.goto(process.env.QUEST_URL)
  await p.waitForFunction(()=>window.__quest)
  await p.evaluate(()=>{__quest.fresh(0);__quest.hub()})
  await p.waitForTimeout(350)
  await p.evaluate(()=>{__quest.closeAll();__quest.save().basics=1;__quest.road(0)})
  const card=p.locator('[data-word]')
  await card.waitFor()
  const n=await card.getAttribute('data-word')
  await p.touchscreen.tap(viewport.width/2,viewport.height/2)
  await card.evaluate(e=>{for(let i=0;i<6;i++)e.click()})
  await p.waitForFunction(n=>document.querySelector('[data-word]')?.dataset.word!==n,n)
  const v=await p.evaluate(n=>heard.find(x=>x.text===n),n)
  assert.ok(v&&v.duration>0&&v.end===n,JSON.stringify({n,v}))
  console.log(viewport.width,n,v.duration,'OK')
  await p.close()
 }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
