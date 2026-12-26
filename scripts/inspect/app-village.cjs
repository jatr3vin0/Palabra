// Visit every object through the glass, including after a rotation and a reload.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
async function test(engine){
 const b=await engine.launch(),errors=[]
 try{
 const tall={width:393,height:750},wide={width:741,height:323}
 const p=await b.newPage({viewport:tall,isMobile:true,hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.env.QUEST_URL)
 await p.waitForFunction(()=>window.__quest)
 const places=await p.evaluate(()=>{__quest.fresh(3);return __quest.villages.map(v=>[v.id,v.objs.length])})
 const enter=async id=>{
  await p.waitForFunction(()=>window.__quest)
  await p.evaluate(id=>{__quest.closeAll();__quest.engage('village',id)},id)
  await p.waitForFunction(()=>document.body.dataset.screen==='village')
  await p.waitForTimeout(300)
 }
 async function touch(i){
  const [x,y,es]=await p.evaluate(i=>{
   const s=__quest.scene(),o=s.v.objs[i],wide=innerWidth>innerHeight,u=wide?innerHeight/640:innerWidth/720
   return [innerWidth/2+(o.x-360-(wide?s.aside:0))*u,(o.y-s.top(innerHeight/u))*u,o.es]
  },i)
  await p.touchscreen.tap(x,y)
  await p.waitForFunction(es=>__quest.scene().touched.has(es),es,{timeout:1500}).catch(e=>{throw Error(es+' at '+x+','+y+': '+e)})
 }
 let total=0
 for(const [id,n] of places){
  await enter(id)
  const coins=await p.evaluate(()=>__quest.save().coins)
  for(let i=0;i<n;i++){
   if(i===0||i===4){await p.setViewportSize(i===4?tall:wide);await p.waitForTimeout(310)}
   await touch(i);total++
   if(id===places[0][0]&&i===2){
    await p.reload();await enter(id)
    assert.equal(await p.evaluate(()=>__quest.scene().found),3)
   }
  }
  await touch(n-1)
  assert.deepEqual(await p.evaluate(()=>[__quest.scene().found,__quest.save().coins]),[n,coins+8],id)
 }
 assert.deepEqual(errors,[])
 console.log(engine.name(),places.length,'villages',total,'objects')
 }finally{await b.close()}
}
;(async()=>{await test(chromium);await test(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
