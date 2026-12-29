// A normal resource order. A parent changes the daily limit or opens a reward.
// Compare no other page with simply reloading an idle second page.
const {launch,visit,fixture,open,sleep,save,shot,reload}=require('./core.cjs')
const {cold,snapshot}=require('./loss.cjs')
const fs=require('fs')
async function parent(p){
 await open(p,'parent')
 const [a,b]=(await p.locator('[data-sum]').innerText()).match(/\d+/g).map(Number)
 const press=async digits=>{for(const d of digits)await p.locator('[data-key="'+d+'"]').tap()}
 await press(String(a*b));await sleep(p,420)
 await press(String(require('crypto').randomInt(1000,10000)))
 const toggles=p.locator('button').filter({hasText:/^(Sí|No)/})
 await toggles.first().tap()
 await toggles.nth(1).tap()
 const btn=p.locator('button').filter({hasText:/^(—|[0-9]+ min)$/})
 await btn.first().tap()
 await sleep(p,950)
 return Promise.all([toggles.allTextContents(),btn.allTextContents()])
}
async function view(p){
 return p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1'])
 return [e.parent.limitMin,e.parent.competition,e.parent.ghosts,e.pendingChests?.length,e.chestsOpened,e.ink,Object.values(e.words).filter(w=>w.col).length,e.revealed?.length,!!document.querySelector('[data-stage=chest]')]
 })
}
async function run(i,kind,split,first){
 const path=fs.mkdtempSync('/tmp/p2-parent-')
 let c=await launch(i,i,path)
 const r={i,kind,split}
 try{
 const p=await visit(c.pages()[0]);await fixture(p,1,20);await sleep(p,800)
 if(kind!=='parent'){
 await p.addInitScript(kind=>{
 if(sessionStorage.seed)return
 sessionStorage.seed='1'
 const k='palabra.quest.engage.v1',e=JSON.parse(localStorage[k])
 e.pendingChests=[{type:'chest',kind,reason:'fixture'}];localStorage[k]=JSON.stringify(e)
 const old=Math.random;Math.random=()=>old()*.15
 },kind)
 await reload(p)
 }
 const b=split?await visit(await c.newPage()):null
 await sleep(p,800)
 r.start=await view(p)
 if(kind==='parent')r.visible=await parent(p)
 else{
 await p.locator('[data-stage=chest] button[aria-label=Abrir]').tap()
 await sleep(p,1250)
 if(await p.locator("[data-stage=chest] button[aria-label=Abrir]").isVisible()){r.repeatedOpen=true;await p.locator("[data-stage=chest] button[aria-label=Abrir]").tap();await sleep(p,1250)}
 await p.locator('[data-stage=chest] button').filter({hasText:'Genial'}).tap();await sleep(p,950)
 }
 r.paid=await view(p)
 if(first)await shot(p,'receipt-'+kind)
 if(process.env.COPY)await p.evaluate(()=>__quest.copyNow())
 if(split)await reload(b)
 await sleep(p,1000)
 r.after=await view(p)
 if(split&&process.env.COPY)await b.evaluate(()=>__quest.copyNow())
 await sleep(p,450)
 await c.close();c=await launch(i,i,path)
 const copy=await cold(c)
 r.primary=copy.primary.slice(17)
 r.backup=copy.copies.now?.slice(17)
 const t=await visit(c.pages()[0]);await sleep(t,900)
 r.cold=await view(t)
 if(first&&kind!=='parent')await shot(t,'returned-'+kind)
 return r
 }catch(err){r.error=err.message.slice(0,140);await c.pages()[0]?.screenshot({path:'/tmp/p2-family.png'}).catch(()=>{});return r}
 finally{await c.close()}
}
;(async()=>{
 const rows=[]
 for(const kind of process.env.RECHECK?['first','milestone']:process.env.PARENT?['parent']:['parent','first','camp','milestone'])for(const [i,split] of [[0,true],[1,true],[0,false],[0,true]]){
 const r=await run(i,kind,split,!rows.some(x=>x.kind===kind))
 rows.push(r);console.log(JSON.stringify(r));save(process.env.RECHECK?'queue':process.env.PARENT?'limits':'family',rows)
 if(rows.filter(x=>x.kind===kind&&x.error).length>=2)break
 }
})()
