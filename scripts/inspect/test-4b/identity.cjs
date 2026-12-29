// Two children select different free animals before either has created an avatar.
const {visit,launch,fixture,open,out}=require('./live.cjs'),fs=require('node:fs')
async function state(p){return p.evaluate(()=>{
 const signs=JSON.parse(localStorage['familia.signs']||'{}')
 const players=[1,2,3].map(i=>{const s=JSON.parse(localStorage[(i===1?'':'p'+i+':')+'palabra.quest.save.v1']||'{}');return [signs[i],s.gender,s.coins]})
 return [localStorage['familia.who'],players,document.body.dataset.screen]
})}
async function pick(p){
 await open(p,'settings');await p.locator('[data-people]').tap()
 await p.locator('[data-player=new]').tap()
 await p.locator('[data-animal]').first().waitFor()
}
async function create(p){
 await p.locator('[data-pilgrim=boy]').tap()
 await p.locator('.pal-start .pal-next').tap()
 await p.waitForTimeout(1500)
}
;(async()=>{
 const rows=[]
 for(const i of [0,2,3,0]){
 const control=rows.length===3
 const c=await launch(0,i,'')
 try{
 const p=await visit(c.pages()[0]);await fixture(p,1,25)
 const q=await visit(await c.newPage())
 await pick(p);await pick(q)
 const a=await p.locator('[data-animal]').first().getAttribute('data-animal')
 const b=await q.locator('[data-animal]').nth(1).getAttribute('data-animal')
 await p.locator('[data-animal]').first().tap()
 await p.locator('[data-pilgrim=boy]').waitFor({timeout:30000});console.log('p title',JSON.stringify(await state(p)))
 if(control)await create(p)
 const first=await state(p)
 await q.locator('[data-animal]').nth(1).tap()
 await q.waitForTimeout(4000);console.log('q',JSON.stringify(await state(q)));await q.screenshot({path:'/tmp/idq.png'});await q.locator('[data-pilgrim=boy], [data-player=new]').first().waitFor({timeout:16000})
 const second=await state(q)
 if(!control)await create(p)
 const end=await state(p)
 await p.reload();await p.waitForTimeout(1200)
 const reload=await state(p);if(i===0&&!control)await p.screenshot({path:out+'identity.png'})
 rows.push({i,control,a,b,first,second,end,reload})
 console.log(JSON.stringify(rows.at(-1)))
 fs.writeFileSync(out+'identity.json',JSON.stringify(rows))
 }catch(e){console.error(i,e.message.slice(0,155));await c.pages()[1].screenshot({path:'/tmp/id4b.png'});break}finally{await c.close()}
 }
})()
