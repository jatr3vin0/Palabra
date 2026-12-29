// Actual lesson. Queue a touch during intro, rotate and compare first
// presentation/grade with the matching clip's actual playing and ended events.
const {launch,visit,fixture,sleep,size,boot,save,shot,reload}=require('./core.cjs')
const {media}=require('./race.cjs')
const clips=require(require('path').resolve(process.env.BUILD||'dist-quest','voice-clips/manifest.json')).clips.narrator
async function observe(p,word){
 return p.evaluate(word=>{
 const a=document.querySelector('[data-meet]'),s=Object.values(JSON.parse(localStorage['palabra.quest.mastery.v1']||'{}'))
 return [Date.now(),a?.dataset.meet,a?.dataset.now===word,s.filter(v=>v.lesson?.includes(word)).length,s.reduce((n,v)=>n+v.right+v.wrong,0),__quest.save().coins]
 },word)
}
async function test(delay,quit,seed){
 const c=await launch(0,0,''),events=[],r={delay,quit,seed,events,requests:[],log:[]}
 let count=false
 try{
 await media(c,events)
 await c.route(/\/(voice-clips|pictos)\//,async route=>{
 const url=route.request().url()
 if(count&&!url.endsWith('.json')){
 const kind=url.includes('voice-clips')?'voice':'picture'
 r.requests.push([kind,url.split('/').pop().slice(0,12),Date.now()])
 if(delay>0)await new Promise(f=>setTimeout(f,kind==='voice'?delay:delay/2))
 if(delay===-1&&kind==='voice')return route.abort().catch(()=>{})
 }
 await route.continue().catch(()=>{})
 })
 const p=await visit(c.pages()[0]);await fixture(p,0,0)
 await p.touchscreen.tap(4,4);await sleep(p,530)
 events.length=0;count=true
 await boot(p,'bandejas',1,seed,'launch')
 const see=p.locator('[data-meet=see]')
 await see.waitFor({timeout:16000})
 const word=await see.getAttribute('data-now')
 r.clip=clips[word]?.split('/').pop().slice(0,12)
 r.start=await observe(p,word)
 await p.touchscreen.tap(178,270);await p.touchscreen.tap(180,280)
 await p.setViewportSize(size(3))
 if(quit&&await p.locator('[data-meet] [aria-label=Salir]').isVisible()){
 await p.locator('[data-meet] [aria-label=Salir]').tap()
 r.exit=await observe(p,word)
 }
 for(let i=0;i<55;i++){
 await sleep(p,260)
 const row=await observe(p,word)
 if(!i||row.slice(1).join()!=r.log.at(-1).slice(1).join())r.log.push(row)
 if(!quit&&!row[2])break
 if(quit&&row[0]-r.start[0]>Math.max(3100,delay+1500))break
 }
 count=false
 if(!quit&&delay===-1)await shot(p,'fallbackLesson')
 await p.setViewportSize(size(0));await sleep(p,1060)
 r.before=await observe(p,word)
 await reload(p);r.after=await observe(p,word)
 r.media=events.filter(x=>x[2]===r.clip)
 }catch(e){r.error=e.message.slice(0,116)}
 finally{await c.close()}
 return r
}
;(async()=>{
 const rows=[]
 for(const [delay,quit,seed] of [[0,false,117],[360,false,117],[1850,false,117],[1850,true,117],[4500,true,293],[4500,false,293],[-1,false,117]]){
 const r=await test(delay,quit,seed)
 rows.push(r);save('interrupt',rows)
 console.log(delay,quit,r.error||'',r.start?.slice(1),r.after?.slice(1),r.clip,r.media?.map(v=>v[0]))
 if(rows.filter(x=>x.error).length>=2)break
 }
})()
