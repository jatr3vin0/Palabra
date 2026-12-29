// Only pass closed, disposable /tmp/4bw-* Chromium profiles created by staleWin.cjs.
// Read once through the local origin without booting the app again.
const fs=require('node:fs'),{launch,url,out}=require('./live.cjs')
;(async()=>{
 const rows=[]
 for(const path of process.argv.slice(2)){
 if(!/^\/tmp\/4bw-[A-Za-z0-9]{6}\/?$/.test(path)||!fs.existsSync(path+'/'+'Default')||fs.lstatSync(path).isSymbolicLink())throw Error('Expected disposable staleWin profile')
 const c=await launch(0,0,path)
 try{
 await c.route(url,r=>r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><title>QA</title>'}))
 const p=c.pages()[0];await p.goto(url)
 const data=await p.evaluate(async()=>{
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('palabra-keep');r.onsuccess=()=>resolve(r.result);r.onerror=reject})
 const read=fn=>new Promise((resolve,reject)=>{const r=fn(db.transaction('copies').objectStore('copies'));r.onsuccess=()=>resolve(r.result);r.onerror=reject})
 const save='palabra.quest.save.v1',engage='palabra.quest.engage.v1'
 const compact=x=>{if(!x)return null;const v=JSON.parse(x);return [v.coins,v.bag||[],v.stars?.bandejas||0,v.plays?.bandejas||0]}
 const copies=[]
 for(const k of await read(o=>o.getAllKeys())){
 if(k.startsWith('over|'))continue
 const copy=await read(o=>o.get(k))
 copies.push([k.endsWith('|now')?'now':'history',compact(copy.keys[save]),JSON.parse(copy.keys[engage]||'{}').milesTotal])
 }
 const primary=compact(localStorage[save]||await read(o=>o.get('over|'+save)))
 db.close()
 return {filler:Object.keys(localStorage).filter(k=>k.startsWith('qa4b')).reduce((a,k)=>a+localStorage[k].length,0),primary,copies}
 })
 rows.push(data);console.log(JSON.stringify(data))
 }finally{await c.close()}
 }
 if(rows.length)fs.writeFileSync(out+'backups.json',JSON.stringify(rows))
})()
