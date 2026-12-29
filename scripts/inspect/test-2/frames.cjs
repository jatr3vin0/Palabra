// Single WebKit page. Use real image gate, clock, browser frame timestamps
// and DOM only. No canvas probes, capture or synthetic input during sampling.
const {webkit}=require('playwright');
(async()=>{
 const b=await webkit.launch();
 try{
  const page=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:560},serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
  await page.waitForFunction(()=>window.__quest);
  await page.evaluate(()=>{__quest.closeAll();__quest.learn(0)});
  for(const id of process.argv.slice(2)){
   for(const [width,height] of [[375,560],[741,323]]){
    await page.setViewportSize({width,height});
    const result=await page.evaluate(async id=>{
     const q=__quest;q.closeAll();
     const start=performance.now();
     if(id==='aventura')q.pickLevel(2,1);else q.play(id,undefined,undefined,10);
     const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
     while(!q.ready()||document.body.dataset.screen!=='play'){
      await frame();if(performance.now()-start>30000)throw Error('loading '+id);
     }
     const ready=Math.round(performance.now()-start);
     const first=await frame(),gaps=[];
     let t=first;
     while(t-first<5000){
      const n=await frame();
      gaps.push(n-t);t=n;
     }
     gaps.sort((a,b)=>a-b);
     const qtile=f=>Math.round(gaps[Math.round(f*(gaps.length-1))]*10)/10;
     return {ready,fps:+(1000*gaps.length/(t-first)).toFixed(1),p50:qtile(.5),p90:qtile(.9),p99:qtile(.99),max:qtile(1),delayed:gaps.filter(x=>x>50).length};
    },id);
    console.log(JSON.stringify({id,width,height,...result,errors:errors.splice(0)}));
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
