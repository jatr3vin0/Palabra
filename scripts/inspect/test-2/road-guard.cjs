// The path uses the same charge component, but keeps a separate full-size
// reward. Exercise that branch with a temporary readout as in roadbar.cjs.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  for(const [width,height] of [[360,640],[741,323]]){
   const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   await p.goto(process.env.QUEST_URL);
   await p.waitForFunction(()=>window.__quest);
   await p.evaluate(()=>{
    const q=__quest;q.closeAll();q.fresh(0);q.hub();
    q.save().gear=Object.fromEntries(['helmet','shield'].map(k=>[k,8]));
   });
   await p.waitForTimeout(450);
   await p.evaluate(()=>__quest.path(0,true));
   await p.waitForFunction(()=>window.__path?.run?.state&&document.querySelector('[data-lives]'));
   await p.evaluate(()=>{
    const run=__path.run, actual=run.state.bind(run);
    window.slots={shield:1,revive:1};
    run.state=()=>({...actual(),...slots});
   });
   await p.waitForTimeout(1500);
   await p.waitForFunction(()=>document.querySelector('[data-guards]')?.dataset.guards==='1/1'&&!document.querySelector('[data-save]'));
   for(const key of ['shield','revive']){
    await p.evaluate(key=>{slots[key]=0},key);
    const kind=key==='revive'?'helmet':'shield';
    const badge=p.locator('.pal-save[data-save='+kind+'] img');
    await badge.waitFor({state:'visible',timeout:5000});
    await p.waitForTimeout(280);
    const r=await badge.boundingBox({timeout:1200});
    await p.screenshot({path:out+'/road-'+width+'-'+kind+'.jpg',quality:90});
    await badge.waitFor({state:'detached',timeout:2400});
    const remaining=await p.evaluate(()=>document.querySelector('[data-guards]')?.dataset.guards||'0/0');
    const pass=r&&r.width>90&&remaining===(key==='shield'?'0/1':'0/0');
    console.log(JSON.stringify({width,height,kind,r,remaining,pass}));
    if(!pass)process.exitCode=1;
   }
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
