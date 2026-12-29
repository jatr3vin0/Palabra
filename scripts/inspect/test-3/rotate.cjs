// Settle the rotation explicitly in every secret room. Do not depend on screenshot timing.
const F=require('../family-year.cjs'),fs=require('fs')
const root=__dirname+'/.work/',dir=root+'rotate/'
fs.mkdirSync(dir,{recursive:true})
module.exports=async b=>{
 const all=[],v={p:{width:375,height:560},l:{width:667,height:300}}
 const p=await b.newPage({viewport:v.p,isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const advance=t=>p.evaluate(t=>fam.run(t),t)
 const wait=t=>p.waitForTimeout(t)
 const until=async fn=>{for(let n=0;n<110;n++){
  if(await p.evaluate(fn))return
  if(await p.evaluate(()=>!!window.__quest))await advance(350)
  else await wait(60)
 };throw Error('No transition '+fn)}
 await p.addInitScript(F.hands,F.VOICES)
 await p.goto(process.env.QUEST_URL,{waitUntil:'domcontentloaded',timeout:20000})
 await until(()=>!!window.__quest)
 for(let i=1;i<=40;i++){
  const id=String(i).padStart(2,'0')
  const r={id};all.push(r)
  try{
   const camp=JSON.parse(fs.readFileSync(root+'roads/'+id+'p.json')).result.camps[0]
   await p.setViewportSize(v.p);await wait(120)
   await p.evaluate(c=>{const q=__quest;q.closeAll();window.__path=undefined;Object.assign(q.save(),{gender:c.k%2?'boy':'girl',route:c.k,basics:1,camp:c});q.path(c.k)},camp)
   await until(()=>!!window.__path?.run&&!__path.run.state().busy)
   await advance(1700)
   await p.evaluate(()=>__path.run.debug().s.awarded=4)
   await until(()=>!!fam.tap('[aria-label="Sala secreta"]'))
   await until(()=>!!document.querySelector('[aria-label="Regresar"]'))
   await advance(1000)
   for(const o of 'pl'){
    if(o==='l')await p.setViewportSize(v.l)
    await wait(270);await advance(630);await wait(90);await advance(480)
    const pos=()=>p.evaluate(()=>{
     const a=__path.run.state()
     return [Math.round(document.querySelector('.pal-pad').getBoundingClientRect().top-a.heroY),a.scene,a.heroX,a.heroY]
    })
    r[o]=await pos()
    if(r[o][0]<0){await wait(500);await advance(720);r[o]=await pos()}
    await p.screenshot({path:dir+id+o+'.jpg',quality:82,timeout:7000})
   }
   await until(()=>!!fam.tap('[aria-label="Regresar"]'))
   await advance(1000);await until(()=>!!fam.tap('[data-path] [aria-label="Salir"]'))
   await until(()=>!document.querySelector('[data-path]'))
  }catch(e){r.error=e.message.slice(0,120);await p.evaluate(()=>__quest.hub());await advance(500)}
  fs.writeFileSync(dir+'trace.json',JSON.stringify(all))
  if(i%5===0||r.error)console.log('rotation',i,r.error||r.l)
 }
 await p.close()
}
