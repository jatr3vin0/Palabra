const {launch,visit,fixture,open,out,size}=require('./live.cjs')
const {ledger,check}=require('./oracle.cjs'),fs=require('node:fs')
const read=p=>p.evaluate(()=>{
 const s=__quest.save(),d=JSON.parse(localStorage['palabra.quest.save.v1'])
 return {coins:s.coins,bag:s.bag||[],saved:[d.coins,d.bag||[]],wallet:document.querySelector('[data-wallet]')?.innerText}
})
async function run(i,split,coins,order){
 const path=fs.mkdtempSync('/tmp/4b-'),e=+(i===1)
 let c=await launch(e,i,path)
 try{
 const p=await visit(c.pages()[0])
 await fixture(p,1,coins)
 const q=split?await visit(await c.newPage()):p
 await open(p,'bakery')
 if(split)await open(q,'bakery')
 const start=await read(p)
 const buy=async(t,id)=>{
  await t.locator('[data-buy='+id+']').tap()
  await t.waitForTimeout(650)
  await t.waitForFunction(()=>window.__quest)
  return read(t)
 }
 const a=await buy(p,order[0])
 if(i===0&&split&&coins===10)await p.screenshot({path:out+'first.png'})
 if(i===3)await q.setViewportSize(size(2))
 const b=await buy(q,order[1])
 if(i===0&&split&&coins===10)await q.screenshot({path:out+'second.png'})
 await c.close()
 c=await launch(e,i,path)
 const r=await visit(c.pages()[0])
 await open(r,'bakery')
 const cold=await read(r)
 const bag=order.slice(0,split&&b.wallet===undefined?1:coins/10),balance=ledger(coins,[],bag.map(()=>10))
 const errors=check({coins:balance,bag,saved:[balance,bag],wallet:String(balance)},cold)
 return {i,split,coins,order,start,a,b,cold,errors}
 }finally{await c.close()}
}
;(async()=>{
 const all=process.env.RESUME?require("../../../docs/test-evidence-4b/transactions.json"):[]
 for(const coins of [10,20])for(const split of [false,true])for(const i of [0,2,3,1]){
 if(all.some(x=>x.i===i&&x.coins===coins&&x.split===split))continue
 const row=await run(i,split,coins,i===2?['miel','pan']:['pan','miel'])
 console.log(i,split,coins,row.cold,row.errors)
 all.push(row);fs.writeFileSync(out+'transactions.json',JSON.stringify(all))
 }
})()
