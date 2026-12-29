// Real-time direct launches with prior pad-run checkpoints. road-match simulates recap only.
const fs=require('fs'),{webkit}=require('playwright')
const root=__dirname+'/.work/',dir=root+'fires/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await webkit.launch(),v={p:{width:375,height:560},l:{width:667,height:300}},rows=[]
 const p=await b.newPage({viewport:v.p,isMobile:true,hasTouch:true,serviceWorkers:'block'})
 p.setDefaultTimeout(5500)
 const fast=!!process.env.FAST,F=require('../family-year.cjs')
 if(fast)await p.addInitScript(F.hands,F.VOICES)
 else await require('../road-match.cjs')(p)
 const advance=async n=>p.evaluate(n=>fam.run(n),n)
 const until=async(fn)=>{if(!fast)return p.waitForFunction(fn,null,{timeout:16000})
   for(let j=0;j<150;j++){
    if(await p.evaluate(fn))return
    if(await p.evaluate(()=>!!window.fam&&!!window.__quest))await advance(320)
    else await p.waitForTimeout(40)
   }
   throw Error(String(fn))
 }
 const enter=async name=>{
  if(!fast)return p.getByRole('button',{name}).tap()
  for(let j=0;j<80;j++){
   if(await p.evaluate(s=>!!fam.tap('[aria-label="'+s+'"]'),name)){await advance(500);return}
   await advance(320)
  }
  throw Error(name)
 }
 await p.goto(process.env.QUEST_URL,{waitUntil:'domcontentloaded',timeout:25000})
 await until(()=>!!window.__quest)
 const shot=async(id,o)=>{if(fast){await advance(800);await p.waitForTimeout(60)}else await p.waitForTimeout(320);await p.screenshot({path:dir+id+o+'.jpg',quality:79,timeout:8500})}
 const leave=async()=>{if(fast){await enter('Salir');return until(()=>!document.querySelector('[data-path]'))}await p.locator('[data-path] [aria-label=Salir]').tap();await p.locator('[data-path]').waitFor({state:'detached'})}
 const launch=async k=>{
   await p.evaluate(k=>{window.__path=undefined;__quest.closeAll();__quest.path(k)},k)
   await until(()=>!!window.__path?.run&&!__path.run.state().busy)
   return p.evaluate(()=>[__path.run.state().task,__quest.save().camp?.left])
 }
 try{
 for(let i=+(process.argv[2]||1);i<=+(process.argv[3]||40);i++){
  const id=String(i).padStart(2,'0'),k=i-1
  const c=JSON.parse(fs.readFileSync(root+'roads/'+id+'p.json')).result.camps
  for(const [index,camp] of c.entries()){
   const row={id,index,camp,fast};rows.push(row);await p.setViewportSize(v[index?'l':'p'])
   try{
   await p.evaluate(([camp,k])=>{const q=__quest;q.closeAll();Object.assign(q.save(),{gender:k%2?'girl':'boy',route:k,basics:1,camp});q.copyNow()},[camp,k])
   row.start=await launch(k)
   await shot(id,index?'b':'a')
   if(!index){
    await p.evaluate(()=>__path.run.debug().s.awarded=4)
    await enter('Sala secreta')
    const back=p.getByRole('button',{name:'Regresar'})
    await until(()=>!!document.querySelector('[aria-label="Regresar"]'))
    for(const o of 'pl'){
     await p.setViewportSize(v[o]);await shot(id,o)
     row[o]=await p.evaluate(()=>{const r=__path.run,st=r.state(),pad=document.querySelector('.pal-pad').getBoundingClientRect();return [st.scene,Math.round(pad.top-st.heroY),r.debug().stage().targets?.().length]})
    }
    await enter('Regresar');await until(()=>!!document.querySelector('[aria-label="Sala secreta"]'))
   }
   await leave()
   if(index)await p.setViewportSize(v.p)
   if(process.env.RELOAD||fast||i<=3||i%10===0){
    await p.reload({waitUntil:'domcontentloaded',timeout:20000})
    await until(()=>!!window.__quest)
    row.reload=true
   }
   row.saved=await p.evaluate(()=>__quest.save().camp)
   row.reenter=await launch(k)
   if(index&&fast){
    try{row.probe=await require('./bump.cjs')(p,dir,id)}
    catch(e){row.probeError=e.message.slice(0,145)}
   }
   if(await p.locator('[data-path]').count())await leave()
   }catch(e){
    row.error=e.message.slice(0,170)
    try{await shot(id,index?'errb':'erra');await p.evaluate(()=>__quest.hub());await p.waitForTimeout(320)}catch{}
   }
   console.log(id,index,row.start,row.reenter,row.error||'')
   fs.writeFileSync(dir+id+'.json',JSON.stringify(rows.filter(q=>q.id===id)))
  }
 }
 }finally{await b.close()}
})()
