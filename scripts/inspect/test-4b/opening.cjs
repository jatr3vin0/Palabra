// Fresh journey. Use the visible pointing hand and the marked road button only.
const {launch,visit,out,size}=require('./live.cjs'),fs=require('node:fs')
;(async()=>{
 const rows=[]
 for(const [i,delay] of [[0,0],[3,350],[1,1100],[2,0]]){
 const c=await launch(+(i===1),i,'')
 try{
 const p=c.pages()[0],errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,100)))
 if(delay)await c.route(/\/(voice-clips|pictos)\//,async r=>{await new Promise(f=>setTimeout(f,delay));await r.continue().catch(()=>{})})
 await visit(p)
 await p.locator('[data-pilgrim=boy]').tap()
 await p.locator('.pal-start .pal-next').tap()
 const start=Date.now(),steps=[]
 let turned=false
 for(let j=0;j<40;j++){
 await p.waitForTimeout(400)
 const cue=p.locator('[role=button]:has(.meet-hand),button:has(.meet-hand)').first()
 if(await cue.isVisible()){
 const rect=await cue.boundingBox();if(!rect)continue
 const x=rect.x+rect.width/2,y=rect.y+rect.height/2
 steps.push([Math.round(x),Math.round(y),Date.now()-start])
 await p.touchscreen.tap(x,y)
 if(i!==0)await p.touchscreen.tap(x,y)
 if(i!==0&&!turned){await p.setViewportSize(size(i===3?0:3));turned=true}
 }
 if(await p.locator('[data-meet=see],[data-meet=find],[data-meet=recap]').count())break
 }
 const inspect=()=>p.evaluate(()=>{
 const s=JSON.parse(localStorage['palabra.quest.save.v1']||'{}')
 const a=Object.values(JSON.parse(localStorage['palabra.quest.mastery.v1']||'{}'))
 return {screen:document.body.dataset.screen,phase:document.querySelector('[data-meet]')?.dataset.meet,basics:s.basics,coins:s.coins,route:s.route||0,cards:a.length,rights:a.reduce((n,c)=>n+c.right,0)}
 })
 await p.waitForTimeout(800)
 const before=await inspect()
 await p.screenshot({path:'/tmp/open4-'+i+'.png'})
 await p.reload();await p.waitForFunction(()=>window.__quest);await p.waitForTimeout(850)
 const after=await inspect()
 rows.push({i,delay,steps,before,after,errors})
 console.log(i,steps.length,before,after)
 fs.writeFileSync(out+'opening.json',JSON.stringify(rows))
 }catch(e){console.error(i,e.message.slice(0,140));await c.pages()[0].screenshot({path:'/tmp/open4-'+i+'.png'})}finally{await c.close()}
 }
})()
