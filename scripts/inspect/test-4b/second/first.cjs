// Brand-new browser. Use the visible hand. Exit the first lesson and inspect the town.
// Optional MAP="x y" is the visible town on /tmp/p2-town.webp.
// No fixture entry, answer keys, hidden navigation, accelerated recordings or progress edits.
const {launch,visit,save,shot,state,sleep,reload}=require('./core.cjs')
const {touch}=require('./observe.cjs')
const {locate}=require('./light.cjs')
const sharp=require('sharp')
async function arrive(p,r){
 await p.locator('[data-pilgrim=boy]').tap();await p.locator('.pal-start .pal-next').tap()
 const hand=p.locator('[role=button]:has(.meet-hand),button:has(.meet-hand)').first()
 r.basics=[]
 for(let j=0;j<80;j++){
 await sleep(p,350)
 if(await p.locator('[data-meet=see],[data-meet=find],[data-meet=recap]').count())break
 if(await hand.isVisible()){
 const b=await hand.boundingBox()
 if(!b)continue
 const pair=[b.x+b.width/2,b.y+b.height/2];r.basics.push(pair.map(Math.round))
 await p.touchscreen.tap(...pair)
 }
 }
 await p.locator('[data-meet] [aria-label=Salir]').tap()
 await sleep(p,1800)
 r.town=await state(p)
 await sharp(await p.screenshot()).webp().toFile('/tmp/p2-town.webp')
}
async function blind(p,seed,r){
 // Read only layout, visible instructions and the corrective highlight.
 let a=seed,rand=()=>((a=Math.imul(a,1664525)+1013904223>>>0)/4294967296)
 let last=''
 r.choices=[];r.phases=[]
 for(let j=0;j<320;j++){
 await sleep(p,460)
 const m=await p.evaluate(()=>{
 const ui=document.querySelector('[data-meet]')
 const list=[...document.querySelectorAll('[data-find],[data-match]')].filter(b=>!b.disabled&&b.getBoundingClientRect().width)
 return {phase:ui?.dataset.meet,choices:list.map(b=>{const d=b.getBoundingClientRect();return [Math.round(d.x+d.width/2),Math.round(d.y+d.height/2)]}),guide:list.findIndex(b=>b.classList.contains('meet-yes'))}
 })
 if(m.phase!==last){r.phases.push(m.phase||'-');last=m.phase}
 if(!m.phase&&await p.locator('[aria-label=Pista]').isVisible())return true
 if(m.choices.length){
 const k=m.guide>=0?m.guide:Math.floor(rand()*m.choices.length)
 await p.touchscreen.tap(...m.choices[k]);r.choices.push([m.choices.length,k,m.guide>=0?1:0])
 }else if(m.phase==='see'||m.phase==='how')await p.touchscreen.tap(180,296)
 }
 return false
}
async function run(seed){
 const c=await launch(0,0,'')
 const r={seed}
 try{
 const p=await visit(c.pages()[0])
 await arrive(p,r)
 if(!process.env.MAP)return r
 r.map=process.env.MAP.split(' ').map(Number)
 await p.evaluate(()=>{
 window.mapEvents=[]
 for(const ev of ['pointerdown','pointerup','click'])document.addEventListener(ev,e=>window.mapEvents.push([ev,e.target.tagName,e.target.closest('button')?.dataset.game||'-',Math.round(e.clientY)]),true)
})
 await sleep(p,1200)
 await p.touchscreen.tap(...r.map);await sleep(p,1050)
 r.obs=await p.evaluate(()=>[mapEvents,document.querySelector('[data-meet]')?.dataset.meet,[...document.querySelectorAll('[data-game]')].map(b=>b.dataset.game)])
 if(r.obs[1]){
 await p.locator('[data-meet] [aria-label=Salir]').tap();await sleep(p,2300)
 await p.touchscreen.tap(237,493);await sleep(p,990)
 r.second=await p.evaluate(()=>[mapEvents,document.querySelector('[data-meet]')?.dataset.meet,[...document.querySelectorAll('[data-game]')].map(b=>b.dataset.game)])
 }
 await sharp(await p.screenshot()).webp().toFile('/tmp/p2-town2.webp')
 if(process.env.SECOND)await p.touchscreen.tap(...process.env.SECOND.split(' ').map(Number))
 const game=p.locator('[data-game=bandejas][data-level="1"]')
 await game.waitFor({timeout:3200})
 if(seed===3301)await shot(p,'firstStop')
 await game.tap();await sleep(p,500)
 if(!await blind(p,seed,r)){r.halt='lesson still open';return r}
 await sleep(p,1200);r.start=await state(p)
 if(seed===3301)await shot(p,'firstHint')
 await touch(p,'[aria-label=Pista]')
 r.steps=[]
 for(let j=0;j<3;j++){
 await sleep(p,740)
 const buf=await p.screenshot(),[n,x,y]=await locate(buf,'bandejas')
 if(n<45){r.halt='no reliable visible cue';break}
 await p.touchscreen.tap(x,y);await sleep(p,960)
 const s=await state(p)
 r.steps.push([n,x,y,s.play?.[2],s.play?.[5],s.play?.[6],s.rights,s.learn])
 }
 await reload(p);r.reopen=await state(p)
 }catch(e){r.error=e.message.slice(0,150);await c.pages()[0]?.screenshot({path:'/tmp/p2-firstError.png'}).catch(()=>{})}
 finally{await c.close()}
 return r
}
module.exports={blind,arrive}
if(require.main===module)(async()=>{
 const rows=[]
 for(const seed of process.env.MAP?[3301,4637,5243]:[3301]){
 const r=await run(seed);rows.push(r)
 console.log(seed,r.error||r.halt||'done',r.phases,r.steps?.length)
 save(process.env.OUTPUT||'first',rows)
 if(r.error||r.halt)break
 }
})()
