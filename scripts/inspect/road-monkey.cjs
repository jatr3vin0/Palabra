// Wild thumbs through PadScene, not the recorded controls. Leave QA evidence
// for each seed including the last successful step and whether hearts ran out.
if(require.main===module){
 const {spawnSync}=require('node:child_process')
 // Without a road: all 40, upright and sideways in turn. (Until 29 Dec 2026 it then looked for the road "NaN" and played nothing.)
 const all=process.argv.length<3?Array.from({length:40},(_,k)=>[[String(k),k%2?'l':'p'],[1,7,23][k%3]]):(process.env.SEEDS||'1,7,23').split(',').map(s=>[process.argv.slice(2),s])
 for(const [args,seed] of all){
  const child=spawnSync(process.execPath,[require.resolve('./paths.cjs'),...args],{stdio:'inherit',env:{...process.env,MONKEY:'1',SEED:String(seed),FRESH:'1',DPR:'.55'}})
  if(child.status!==0)process.exitCode=1
 }
}
module.exports=async(page,k,o,errors)=>{
 const seed=Number(process.env.SEED)
 const install=({seed,elapsed})=>{
  const run=__path.run,h=__path.link.config.host
  let r=seed,checkpoint=elapsed,progress='',reports=0
  const report=h.report
  h.report=(...a)=>{if(a[1]!==null)reports++;return report(...a)}
  const random=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296)
  window.F=elapsed
  window.scramble=()=>{
   const d=run.debug(),input=run.input
   for(let i=0;i<30;i++){
    F++
    if(F%6===1){
     input.setLeft(random()<.3);input.setRight(random()<.56)
     input.setJump(random()<.43);input.setDown(random()<.44)
     if(run.state().steer||run.state().portal)run.steer(Math.floor(random()*3)-1)
     if(random()<.04)run.hint()
    }
    d.blind(F%8!==0);frames_(1,1000/30)
    const s=run.state()
    for(const [key,v] of Object.entries({...d.s,...s}))if(typeof v==='number'&&!Number.isFinite(v))throw Error('nonfinite '+key+' at '+F)
    if(s.task<0||s.task>=s.tasks||s.lives<0)throw Error('bounds '+F)
    const body=d.stage()?.s||d.s
    const key=[s.task,d.s.phase,s.scene,s.portal,s.picking,Math.floor((body.z??body.x??0)/3)].join('/')
    if(key!==progress){progress=key;checkpoint=F}
    if(d.s.done||s.lives<=0||F>=3600)return {frames:F,task:s.task,hearts:s.lives,reports,stalled:F-checkpoint>1350,progress}
   }
   const pads=[...document.querySelectorAll('[data-path] .pal-pad')].filter(e=>e.offsetWidth)
   const pad=pads[Math.floor(random()*pads.length)]?.getBoundingClientRect()
   return {x:random()*innerWidth,y:90+random()*(innerHeight-90),pad:pad&&[pad.left+random()*pad.width,pad.top+pad.height*.5]}
  }
 }
 await page.evaluate(install,{seed,elapsed:0})
 const init=page.viewportSize()
 let res,restarts=0,elapsed=0
 // A loss shouldn't shorten a two-minute stress run. Re-enter through
 // the app and check that the new pilgrim starts with a clean slate.
 for(let i=0;i<240;i++){
  if(i===7||i===21)await page.setViewportSize(i===7?{width:init.height,height:init.width}:init)
  if(i===13)await page.evaluate(()=>{__path.run.pause();frames_(30);__path.run.resume()})
  res=await page.evaluate(()=>scramble())
  if(res.frames){
   if(res.frames>=3600||res.stalled)break
   if(res.frames<=elapsed)throw Error('retry without progress')
   elapsed=res.frames
   await page.mouse.up()
   await page.evaluate(()=>{window.previousRun=__path.run;__quest.closeAll()})
   await page.waitForFunction(()=>!document.querySelector('[data-path]'),null,{polling:25,timeout:3000})
   await page.evaluate(k=>__quest.path(k),k)
   await page.waitForFunction(()=>window.__path?.run&&__path.run!==previousRun,null,{polling:25,timeout:10000})
   await page.evaluate(()=>{
    const run=__path.run,s=run.state(),d=run.debug()
    if(s.task||s.portal||s.lives<=0||d.s.done||d.gesture().grip)throw Error('stale run on retry')
    __path.link.config.host.speak=(es,how,done)=>done?.()
   })
   await page.evaluate(install,{seed:seed+(++restarts)*317,elapsed})
   continue
  }
  await page.mouse.up()
  if(res.pad){await page.mouse.move(...res.pad);await page.mouse.down()}
  await page.touchscreen.tap(res.x,res.y)
 }
 const ok=res.frames>=3600&&!res.stalled&&!errors.length
 console.log('MONKEY',k+1,o,seed,ok?'PASS':'FAIL',JSON.stringify({...res,restarts}),errors.slice(0,2))
 if(!ok){await page.screenshot({path:(process.env.OUT||'.')+'/monkey-'+[k,o,seed].join('-')+'.png'});process.exitCode=1}
}
