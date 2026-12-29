// Synthetic entry to a real pregame lesson. Choices use no vocabulary or hidden key.
const {visit,launch,fixture,out}=require('./live.cjs'),{read,spots,rings}=require('./cue.cjs')
const fs=require('node:fs')
;(async()=>{
 const rows=[]
 for(const seed of [619,811,997]){
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 await fixture(p,0,0)
 await p.evaluate(seed=>{
 let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 __quest.closeAll();__quest.launch('bandejas')
 },seed)
 const phases=[],moves=[]
 let n=seed
 for(let i=0;i<230;i++){
 await p.waitForTimeout(450)
 const m=await p.locator('[data-meet]').first().getAttribute('data-meet',{timeout:500}).catch(()=>null)
 if(m!==phases.at(-1))phases.push(m)
 if(!m&&await p.locator('[aria-label=Pista]').isVisible())break
 if(!m)continue
 const choices=p.locator('[data-find]:visible,[data-match]:visible:enabled')
 const count=await choices.count()
 if(count){
 const j=Math.floor(((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)*count)
 const r=await choices.nth(j).boundingBox({timeout:500}).catch(()=>null)
 if(r){await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);moves.push([count,j])}
 }else if(m==='see'||m==='how'){
 await p.touchscreen.tap(180,320)
 }
 }
 const start=await read(p)
 console.log(seed,phases,moves.length,start)
 if(start.progress!==0){await p.screenshot({path:'/tmp/lc4.png'});break}
 await p.waitForTimeout(850)
 await p.locator('[aria-label=Pista]').tap()
 const steps=[]
 for(let i=0;i<3;i++){
 await p.waitForTimeout(450)
 const buf=await p.screenshot(),scores=await rings(buf)
 const j=scores.indexOf(Math.max(...scores))
 if(seed===619||Math.max(...scores)<115)await require('sharp')(buf).webp().toFile(out+'lesson'+seed+'-'+i+'.webp')
 if(Math.max(...scores)<115)break
 await p.touchscreen.tap(...spots[j]);await p.waitForTimeout(1300)
 steps.push([scores,j,await read(p)])
 }
 await p.reload();await p.waitForFunction(()=>window.__quest)
 const after=await read(p)
 console.log(seed,steps.length,after)
 rows.push({seed,phases,moves,start,steps,after})
 fs.writeFileSync(out+'lessonCue.json',JSON.stringify(rows))
 }finally{await c.close()}
 }
})()
