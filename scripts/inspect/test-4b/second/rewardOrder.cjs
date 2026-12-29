// Identical roll band, card pool and visible chest button before/after a session.
const {launch,fixture,visit,open,shot,reload,sleep,save}=require('./core.cjs')
async function read(p){
 return p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1'])
 return [Object.values(e.words).filter(w=>w.col).length,e.setsDone.length,e.ink,e.milesTotal,Object.values(e.hist).reduce((n,v)=>n+v,0),Object.values(__quest.save().gear||{}).reduce((n,v)=>n+v,0),e.chestsOpened,e.revealed?.map(g=>g.type)]
 })
}
;(async()=>{
 const rows=[],c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0]);await fixture(p,6,0);await sleep(p,950)
 await p.addInitScript(()=>{
 if(!sessionStorage.card)return
 const {ids,band}=JSON.parse(sessionStorage.card);delete sessionStorage.card
 const k='palabra.quest.engage.v1',s='palabra.quest.save.v1',e=JSON.parse(localStorage[k]),v=JSON.parse(localStorage[s])
 Object.assign(v,{stage:1,coins:0,gear:{},bag:[],worn:[]})
 Object.assign(e,{chestsOpened:0,ink:0,words:{},goldenUntil:0,badges:[],setsDone:[],hist:{},milesTotal:0,miles:0,pendingChests:[]})
 delete e.revealed
 for(const id of ids)e.words[id]={e:1,c:0,m:0,g:[],h:'',lc:0,ret:0,r14:0,pk:1,col:Number(id!==ids.at(-1))}
 localStorage[k]=JSON.stringify(e);localStorage[s]=JSON.stringify(v)
 const rand=Math.random;Math.random=()=>window.inChest?band+rand()*.005:rand()
 })
 for(const [st,band] of [[1,.1],[2,.1],[3,.1],[7,.72],[7,.97]])for(const warm of [false,true]){
 const r={warm,st,band}
 try{
 r.total=await p.evaluate(({st,band})=>{
 const ids=__quest.words.filter(w=>w.st===st).map(w=>w.id)
 sessionStorage.card=JSON.stringify({ids,band});return ids.length
 },r)
 await reload(p);await sleep(p,700)
 if(warm){
 await p.evaluate(()=>{__quest.closeAll();__quest.play('bandejas')})
 await p.waitForFunction(()=>__quest.ready()&&__quest.session())
 await sleep(p,700);await p.locator('[aria-label=Salir]').tap()
 await p.waitForFunction(()=>document.body.dataset.screen==='hub');await sleep(p,650)
 }
 await open(p,'chest')
 await p.evaluate(()=>window.inChest=true)
 r.before=await read(p)
 await p.locator('[data-stage=chest] button[aria-label=Abrir]').tap();await sleep(p,1000)
 r.open=await read(p)
 if(st===1)await shot(p,'chest-'+(warm?'warm':'cold'))
 await p.evaluate(()=>window.inChest=false)
 await p.locator('[data-stage=chest] button').filter({hasText:'Genial'}).tap()
 await sleep(p,1100)
 await reload(p);await sleep(p,500);r.after=await read(p)
 }catch(e){r.error=e.message.slice(0,135);await p.screenshot({path:'/tmp/p2-order.png'})}
 console.log(JSON.stringify(r));rows.push(r);save('order',rows)
 if(rows.filter(x=>x.error).length>=2)break
 }
 }finally{await c.close()}
})()
