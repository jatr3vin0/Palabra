// Presentation regression only. Replay the exact sentences logged by app-film in an
// isolated fixture. The fresh-player run separately checks the engine's own choices.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium,webkit}=require('playwright')
const clips=require('../../public/voice-clips/manifest.json').clips.narrator
const examples=Object.values(require('../../src/quest/data/sentences-best.json'))
const lines=new Set()
for(const dir of process.argv.slice(2)){
 const {prompts}=JSON.parse(fs.readFileSync(dir+'/film.json'))
 for(const p of prompts)if(p.type==='ask'&&p.source.startsWith('frases '))lines.add(p.word)
}
assert.ok(lines.size,'pass at least one film directory containing the train')
async function check(engine){
 const b=await engine.launch(),errors=[]
 try{
  for(const viewport of [{width:393,height:750},{width:741,height:323}]){
   const p=await b.newPage({viewport,isMobile:true,hasTouch:true})
   p.setDefaultTimeout(9000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(()=>{
    window.complete=[]
    window.finished=[]
    const play=HTMLMediaElement.prototype.play,observed=new WeakSet()
    function end(e){
     window.finished.push(e.target.currentSrc.split("/voice-clips/")[1]?.split("?")[0])
     const line=document.querySelector('[data-meet=sentence]')?.dataset.now
     if(line&&e.target.currentSrc?.includes('/voice-clips/'))complete.push([line,e.target.currentSrc.split('/voice-clips/')[1].split('?')[0]])
    }
    HTMLMediaElement.prototype.play=function(){
     if(!observed.has(this)){observed.add(this);this.addEventListener('ended',end)}
     return play.call(this)
    }
   })
   await p.goto(process.env.QUEST_URL)
   await p.waitForFunction(()=>window.__quest)
   await p.evaluate(()=>{__quest.fresh(2);__quest.hub()})
   await p.waitForTimeout(500)
   // Unlock audio with a real touch before launching the isolated train scenes.
   await p.evaluate(()=>{__quest.closeAll();__quest.engage('settings')})
   await p.locator('[data-voice-speed]').tap()
   // The speed control plays its own sample. A fixed delay could start
   // the sentence fixture over that clip on a busy renderer.
   assert.ok(clips.hola)
   await p.waitForFunction(file=>finished.includes(file),clips.hola)
   for(const line of lines){
    const sample=examples.find(s=>s.es===line)
    assert.ok(sample&&clips[line],line)
    await p.evaluate(sample=>{
     __quest.closeAll()
     // Five is the engine's minimum focus size. No answer or score is submitted.
     __quest.play('frases',Array.from({length:5},(_,i)=>({...sample,id:'fixture-'+i,emoji:'',cat:'phrase'})))
    },sample)
    const dlg=p.locator('[data-meet=sentence]')
    await dlg.waitFor()
    assert.equal(await dlg.getAttribute('data-now'),line)
    await p.waitForTimeout(300)
    assert.equal((await dlg.locator('[data-own]').allTextContents()).join(' '),line)
    assert.ok(await dlg.evaluate(el=>[...el.querySelectorAll('[data-own],[data-en],img,[role=img]')].every(x=>{
     const r=x.getBoundingClientRect()
     return r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&x.scrollWidth<=x.clientWidth+1
    })),line+' layout')
    await dlg.waitFor({state:'detached'})
    assert.deepEqual(await p.evaluate(()=>complete.splice(0)),[[line,clips[line]]],line)
    await p.evaluate(()=>__quest.hub())
    await p.waitForTimeout(220)
   }
   console.log(engine.name(),viewport.width,lines.size,'complete')
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
;(async()=>{await check(chromium);await check(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
