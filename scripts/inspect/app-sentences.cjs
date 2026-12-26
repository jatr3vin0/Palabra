// Even after skipping the optional directions the train must wait through the whole spoken example.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const sizes=[{width:393,height:750},{width:741,height:323}]
async function test(engine){
 const b=await engine.launch(),errors=[]
 try{
  const p=await b.newPage({viewport:sizes[0],isMobile:true,hasTouch:true})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play
   window.calls=[]
   HTMLMediaElement.prototype.play=function(){
    if(!this.logged){
     this.logged=true
     this.addEventListener('playing',()=>{
      if(!this.currentSrc.includes('voice-clips/'))return
      const v={at:performance.now(),src:this.currentSrc.split('voice-clips/')[1].split('?')[0],duration:this.duration/this.playbackRate}
      calls.push(v)
      this.addEventListener('ended',()=>{v.end=performance.now();v.line=document.querySelector('[data-meet=sentence]')?.dataset.now},{once:true})
     })
    }
    return play.call(this)
   }
  })
  await p.goto(process.env.QUEST_URL)
  await p.waitForFunction(()=>window.__quest)
  await p.evaluate(()=>{__quest.fresh(2);__quest.hub()})
  await p.waitForTimeout(450)
  await p.evaluate(()=>{__quest.closeAll();__quest.launch('frases')})
  for(let i=0;i<16;i++){
   const m=p.locator('[data-meet]').last()
   await m.waitFor()
   const phase=await m.getAttribute('data-meet'),w=await m.getAttribute('data-now')
   if(phase==='sentence')break
   if(phase==='how'){await p.locator('[data-skip]').tap();break}
   await m.locator(phase==='find'?'[data-find="'+w+'"]':'[data-word]').tap()
   await p.waitForFunction(([ph,w])=>!document.querySelector('[data-meet="'+ph+'"][data-now="'+w+'"]'),[phase,w])
  }
  const dialog=p.locator('[data-meet=sentence]')
  const manifest=require('../../public/voice-clips/manifest.json').clips.narrator
  for(const [i,size] of sizes.entries()){
   await dialog.waitFor()
   const line=await dialog.getAttribute('data-now')
   assert.ok(manifest[line],line)
   const before=await p.evaluate(()=>[__quest.session().t,__quest.session().progress])
   assert.equal(await p.evaluate(()=>document.body.dataset.palHelp),'sentence')
   assert.equal((await dialog.locator('[data-own]').allTextContents()).join(' ').trim(),line)
   await p.setViewportSize(sizes[1-i])
   await p.touchscreen.tap(154,157)
   await p.keyboard.press('Enter')
   await p.waitForTimeout(260)
   assert.deepEqual(await p.evaluate(()=>[__quest.session().t,__quest.session().progress]),before)
   await dialog.waitFor({state:'detached'})
   const clips=await p.evaluate(src=>calls.filter(v=>v.src===src),manifest[line])
   assert.equal(clips.length,1,JSON.stringify({line,expected:manifest[line],clips,tail:await p.evaluate(()=>calls.slice(-4))}))
   assert.equal(clips[0].line,line,JSON.stringify(clips))
   assert.ok(clips[0].end-clips[0].at+130>=clips[0].duration*1000)
   assert.ok(await p.evaluate(()=>!document.body.dataset.palHelp))
   if(!i){
    for(let n=0;n<16&&!await dialog.count();n++){
     await p.evaluate(()=>{const scene=__quest.session().scene;if(scene.listening?.())scene.resume();__quest.solve()})
     await p.waitForTimeout(700)
    }
   }
   console.log(engine.name(),size.width,line)
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
;(async()=>{await test(chromium);await test(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
