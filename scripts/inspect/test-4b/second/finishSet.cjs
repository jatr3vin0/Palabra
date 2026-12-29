// Three routes to the same last card, parallel preconditions, actual UI.
const {launch,fixture,visit,open,shot,reload,sleep,save}=require('./core.cjs')
async function read(p){
 return p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1'])
 return [Object.values(e.words).filter(w=>w.col).length,e.setsDone.length,e.badges.filter(k=>k.startsWith('set-')).length,e.ink,e.milesTotal,Object.values(e.hist).reduce((n,v)=>n+v,0),Object.values(__quest.save().gear||{}).reduce((n,v)=>n+v,0),e.chestsOpened]
 })
}
;(async()=>{
 const rows=[],c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0]);await fixture(p,6,0);await sleep(p,950)
 await p.addInitScript(()=>{
 if(!sessionStorage.sets)return
 const {ids,op}=JSON.parse(sessionStorage.sets);delete sessionStorage.sets
 const k='palabra.quest.engage.v1',s='palabra.quest.save.v1',e=JSON.parse(localStorage[k]),v=JSON.parse(localStorage[s])
 Object.assign(v,{stage:1,coins:0,gear:{},bag:[],worn:[]})
 Object.assign(e,{days:6,chestsOpened:0,ink:10,words:{},goldenUntil:0,badges:[],setsDone:[],hist:{},milesTotal:0,miles:0,pendingChests:[]})
 delete e.revealed
 if(op==='first')e.pendingChests=[{kind:'first',type:'chest',reason:'test'}]
 if(op==='daily'){e.lastDay='2026-06-01';e.visits=[]} // worker 4 remembers which days had their gift
 for(const id of ids)e.words[id]={e:1,c:0,m:0,g:[],h:'',lc:0,ret:0,r14:0,pk:1,col:Number(id!==ids.at(-1))}
 localStorage[k]=JSON.stringify(e);localStorage[s]=JSON.stringify(v)
 const rand=Math.random;Math.random=()=>rand()*.1
 })
 for(const st of [1,2,3])for(const op of ['craft','daily','first']){
 const r={op,st}
 try{
 r.total=await p.evaluate(({st,op})=>{
 const ids=__quest.words.filter(w=>w.st===st).map(w=>w.id)
 sessionStorage.sets=JSON.stringify({ids,op});return ids.length
 },r)
 await reload(p);await sleep(p,700);r.beforeTap=await read(p)
 if(op==='craft'){
 await open(p,'album')
 for(let j=0;j<7&&!await p.locator('[data-craft]').isVisible();j++){
 await p.locator('[data-more-cards]').tap();await sleep(p,380)
 }
 await p.locator('[data-craft]').tap()
 }else if(op==='daily'){
 await p.locator('[data-stage=daily] button').last().tap()
 }else{
 await p.locator('[data-stage=chest] button[aria-label=Abrir]').tap();await sleep(p,1300)
 await p.locator('[data-stage=chest] button').filter({hasText:'Genial'}).tap()
 }
 await sleep(p,1600);r.after=await read(p)
 if(st===1)await shot(p,'lastCard-'+op)
 await reload(p);await sleep(p,500);r.reopen=await read(p)
 }catch(e){r.error=e.message.slice(0,116);await p.screenshot({path:'/tmp/p2-lastCard-'+op+'.png'})}
 console.log(JSON.stringify(r));rows.push(r);save('lastCard',rows)
 }
 }finally{await c.close()}
})()
