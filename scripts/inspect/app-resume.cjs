// Temporary profiles with real mastery records. No live account or device data.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const tall={width:393,height:750},wide={width:741,height:323}
const save='palabra.quest.save.v1',master='palabra.quest.mastery.v1',engage='palabra.quest.engage.v1'
async function test(engine){
 const b=await engine.launch(),errors=[]
 try{
 const seed=await b.newPage()
 await seed.goto(process.env.QUEST_URL)
 await seed.waitForFunction(()=>window.__quest)
 const data=await seed.evaluate(async({save,master})=>{
  const q=__quest
  q.fresh(0);q.unlockAll();q.save().coins=0;await q.copyNow()
  const w=q.words.reduce((a,b)=>a.es.length>b.es.length?a:b)
  return {base:JSON.parse(localStorage[save]),records:Object.entries(JSON.parse(localStorage[master])),long:w}
 },{save,master})
 await seed.close()
 for(const full of [false,true]){
  const c=await b.newContext({viewport:tall,isMobile:true,hasTouch:true}),p=await c.newPage()
  const count=full?data.records.length:Math.floor(data.records.length/2)
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(8000)
  await p.addInitScript(({save,master,engage,profile,records,word})=>{
   if(location.protocol!=='http:'||localStorage.getItem(save))return
   localStorage[save]=JSON.stringify(profile)
   localStorage[master]=JSON.stringify(Object.fromEntries(records))
   localStorage[engage]=JSON.stringify({v:1,words:{[word.id]:{col:1,g:[],h:[]}},ink:10})
  },{save,master,engage,profile:{...data.base,gender:full?'girl':'boy',route:40},records:data.records.slice(0,count),word:data.long})
  await p.goto(process.env.QUEST_URL)
  await p.waitForFunction(()=>window.__quest)
  const [known,total]=await p.evaluate(()=>[__quest.words.filter(w=>__quest.known(w.id)).length,__quest.words.length])
  assert.ok(full?known===total:known/total>0.4&&known/total<0.65,known+'/'+total)
  await p.evaluate(()=>{__quest.closeAll();__quest.engage('album')})
  const word=p.locator('[data-collected]').first()
  await word.waitFor()
  for(const size of [wide,tall]){
   await p.setViewportSize(size);await p.waitForTimeout(600)
   assert.ok((await word.innerText()).includes(data.long.es))
   assert.ok(await word.evaluate(e=>e.scrollWidth<=e.clientWidth+2&&e.getBoundingClientRect().right<=innerWidth+1),'long word out of card')
   await word.tap()
  }
  await p.goto('about:blank')
  await p.goBack()
  await p.waitForFunction(()=>window.__quest)
  const check=async page=>{
   const info=await page.evaluate(master=>[__quest.route(),__quest.save().coins,Object.keys(JSON.parse(localStorage[master])).length],master)
   assert.deepEqual(info,[40,0,count])
  }
  await check(p)
  await p.evaluate(()=>{__quest.closeAll();__quest.play('parejas',undefined,undefined,2)})
  await p.waitForFunction(()=>__quest.ready()&&__quest.session())
  await p.setViewportSize(wide)
  await p.close()
  const r=await c.newPage()
  await r.goto(process.env.QUEST_URL);await r.waitForFunction(()=>window.__quest)
  await check(r)
  await c.close()
  console.log(engine.name(),known,total,data.long.es.length,'pass')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
;(async()=>{await test(chromium);await test(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
