// Synthetic tier 8 and stop two only. Enter on the real station card.
// Teaching is a diagnostic prerequisite. Once the game starts follow pixels only.
// Quit the browser, retain this synthetic profile and repeat the same level.
const {launch,visit,fixture,reload,save,state,shot,sleep}=require('./core.cjs')
const {meet}=require('./rail.cjs')
const {equip,follow}=require('./light.cjs')
const fs=require('fs'),os=require('os'),path=require('path')
async function clear(p){
 for(let i=0;i<4;i++){
 if(await p.locator('[data-stage=chest] button[aria-label=Abrir]').isVisible()){
 await p.locator('[data-stage=chest] button[aria-label=Abrir]').tap()
 await p.locator('[data-stage=chest] button').filter({hasText:'Genial'}).tap({timeout:4800})
 await sleep(p,1400)
 }else break
 }
 await p.evaluate(()=>{__quest.closeAll();__quest.hub()});await sleep(p,1250)
}
async function ledger(p){
 return p.evaluate(()=>{
 const s=__quest.save(),m=JSON.parse(localStorage['palabra.quest.mastery.v1']||'{}')
 return {clear:s.cleared,next:document.querySelector('[data-next]')?.dataset.next,claimed:s.stops,boxes:Object.values(m).filter(w=>w.box>=1).length,coins:s.coins,stars:s.stars,gear:s.gear,hits:Object.values(m).reduce((a,w)=>a+w.right,0)}
 })
}
;(async()=>{
 const path4=fs.mkdtempSync(path.join(os.tmpdir(),'proof4-')),rows=[]
 try{
 for(const [i,seed] of [1201,6089,3163,0].entries()){
 const c=await launch(0,0,path4)
 const r={seed};rows.push(r)
 try{
 const p=await visit(c.pages()[0])
 if(!i){await fixture(p,1,0);await equip(p)}
 await sleep(p,920);r.cold=await state(p)
 await clear(p);r.hub=await ledger(p)
 if(!seed){await shot(p,'lampFinal');break}
 await p.evaluate(seed=>{let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);__quest.openStation(1)},seed)
 await sleep(p,800)
 const b=p.locator('[data-game=simon]')
 if(await b.getAttribute('data-level')==='1')await b.tap()
 else{
 await b.locator('..').locator('summary').tap()
 await b.locator('..').locator('[aria-label="Nivel 1"]').tap()
 }
 await p.waitForSelector('[data-meet]')
 r.teach=await meet(p);await p.waitForSelector('[aria-label=Pista]')
 r.afterTeach=await ledger(p)
 r.game=await follow(p,'simon',1,seed,{active:true,threshold:47,name:i===0?'lampOne':''})
 console.log(seed,r.hub.next,r.game.end.screen,r.game.end.play?.slice(1,7),r.game.after.stops,r.game.after.rights)
 if(!r.game.end.stars?.simon||r.game.end.play?.[2]!==8)break
 }catch(e){r.error=e.message.slice(0,155);console.log(seed,r.error);await c.pages()[0].screenshot({path:'/tmp/p2-lamps.png'});break}
 finally{save(process.env.OUTPUT||'lamps',rows);await c.close()}
 }
 }finally{fs.rmSync(path4,{recursive:true,force:true})}
})()
