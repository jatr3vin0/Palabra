// Cross-store diagnostic, never presented as a journey. Real bakery purchase in B.
// Cold snapshot reads fallback & both copies before the application can rewrite any of them.
const fs=require('fs')
const {launch,visit,fixture,open,url,sleep,save,shot}=require('./core.cjs')
async function snapshot(p){
 return p.evaluate(async()=>{
 const db=await new Promise((ok,fail)=>{const r=indexedDB.open('palabra-keep');r.onsuccess=()=>ok(r.result);r.onerror=fail})
 const read=f=>new Promise((ok,fail)=>{const r=f(db.transaction('copies').objectStore('copies'));r.onsuccess=()=>ok(r.result);r.onerror=fail})
 const keys=await read(o=>o.getAllKeys())
 const pack=(s,m,e)=>{
 const w=Object.values(m||{})
 return [s?.coins,s?.route,s?.stars?.simon??0,s?.gear?.belt??0,s?.bag?.join(','),s?.stops?.[1]??0,s?.exams?.length??0,s?.mstars?.sample??0,s?.streak,s?.gender,s?.skin,s?.immersion,s?.muted,s?.camp?.n,w.length,w.reduce((n,c)=>n+c.right,0),w.reduce((n,c)=>n+(c.due||0),0),e?.ink,e?.parent?.limitMin,e?.chestsOpened,e?.pendingChests?.length,e?.milesTotal]
 }
 const fields=['save','mastery','engage'].map(k=>'palabra.quest.'+k+'.v1')
 const local=fields.map(k=>JSON.parse(localStorage[k]||'null'))
 const over=await Promise.all(fields.map(async k=>JSON.parse((await read(o=>o.get('over|'+k)))||'null')))
 const copies={}
 for(const k of keys.filter(k=>k.startsWith('-|'))){
 const o=await read(x=>x.get(k))
 copies[k.endsWith('now')?'now':'day']=pack(...fields.map(n=>JSON.parse(o.keys[n]||'null')))
 }
 const primary=pack(...local.map((v,i)=>v||over[i]))
 const location=fields.map((_,i)=>local[i]?over[i]?'both':'LS':over[i]?'IDB':'-')
 const active=window.__quest?pack(__quest.save(),null,null).slice(0,14):null
 db.close();return {primary,location,active,copies}
 })
}
async function cold(c){
 await c.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>read</title>'}))
 const p=c.pages()[0];await p.goto(url)
 const result=await snapshot(p);await c.unroute(url)
 return result
}
function fill(){
 localStorage.setItem('familia.more',localStorage.getItem('familia.more')||'0')
 let n=0,miss=0
 for(let size=1048576;size>=32;size/=2)for(let i=0;i<12;i++){
 try{localStorage.setItem('qa4b'+n,'x'.repeat(size));n++}catch{miss++;break}
 }
 return {miss,size:Object.keys(localStorage).filter(k=>k.startsWith('qa4b')).reduce((n,k)=>n+localStorage[k].length,0)}
}
const fields='coins route stars belt bag stop exams mission streak gender skin immersion muted camp cards rights dueSum ink limit opened pending miles'.split(' ')
async function one(i,mode){
 const path=fs.mkdtempSync('/tmp/p2-loss-')
 let c=await launch(i,i,path)
 const r={i,mode}
 try{
 const after=mode==='after',single=mode==='solo'
 if(['native','solo','free'].includes(mode))await c.addInitScript('if(!localStorage.qa4b0&&!localStorage.qa4bDone)('+fill.toString()+')()')
 if(mode==='synthetic')await c.addInitScript(()=>{
 const old=Storage.prototype.setItem
 Storage.prototype.setItem=function(k,v){if(/quest\.(save|mastery)\.v1/.test(k))throw new DOMException('test','QuotaExceededError');return old.call(this,k,v)}
 })
 const p=await visit(c.pages()[0]);await fixture(p,1,30);await sleep(p,800)
 const b=single?p:await visit(await c.newPage());await open(b,'bakery');await sleep(p,750)
 if(after)r.capacity=await p.evaluate(fill)
 else r.capacity=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('qa4b')).reduce((n,k)=>n+localStorage[k].length,0))
 r.start=await snapshot(b)
 if(mode==='offline')await c.setOffline(true)
 await p.evaluate(async()=>{
 const q=__quest,s=q.save()
 Object.assign(s,{coins:70,route:4,stars:{simon:3},gear:{belt:2},bag:['miel'],stops:{1:3},exams:['A1'],mstars:{sample:2},streak:8,gender:'girl',skin:3,immersion:2,muted:true,camp:{k:2,n:3,t:20,left:1}})
 q.learn(3)
 await q.copyNow()
 })
 await sleep(p,1200)
 r.earned=await snapshot(p)
 if(mode==='free')await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('qa4b'))localStorage.removeItem(k);localStorage.qa4bDone=1})
 if(mode==='offline')await c.setOffline(false)
 if(single)await open(p,'bakery')
 await b.locator('[data-buy=pan]').tap()
 await sleep(b,1400)
 r.spent=await snapshot(b)
 if(mode==='native'&&!i)await shot(b,'lossPurchase')
 if(await b.locator('[data-buy=pan]').isVisible())r.offerAgain=true
 await c.close();c=await launch(i,i,path)
 r.cold=await cold(c)
 const t=await visit(c.pages()[0]);await sleep(t,850)
 r.reopened=await snapshot(t)
 return r
 }finally{await c.close()}
}
module.exports={snapshot,cold,fields,fill}
if(require.main===module)(async()=>{
 const rows=[]
 for(const mode of (process.env.MODES||'normal,native,after,free,solo,synthetic,offline').split(','))for(const i of [0,1]){
 try{
 const r=await one(i,mode);rows.push(r)
 console.log(i,mode,r.earned.location.join(','),...[r.start,r.earned,r.spent,r.cold,r.reopened].map(s=>[s.primary[0],s.primary[4],s.primary[15]].join(':')))
 }catch(e){rows.push({i,mode,error:e.message.slice(0,115)});console.log(i,mode,e.message.slice(0,120))}
 save('loss',{fields,rows})
 }
})()
