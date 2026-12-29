// Measure the real cost of the animated underlay independent of sprite
// atlas draws. Do not change the API calls, frame loop, or content.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try {
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:560},serviceWorkers:'block'});
  await p.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,orig=proto.drawImage;
   proto.drawImage=function(...args){
    if(!window.stats||!(args[0] instanceof HTMLCanvasElement)||!this.canvas.isConnected)return orig.apply(this,args);
    const list=this.canvas.id==='pal-glow'?stats.glow:stats.sprite;
    const t=performance.now();
    const result=orig.apply(this,args);
    list.push(performance.now()-t);
    return result;
   };
  });
  if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0);__quest.save().gender='girl'});
  for(const id of process.argv.slice(2)){
   for(const [width,height] of [[375,560],[741,323],[360,640],[430,790]]){
    await p.setViewportSize({width,height});
    await p.evaluate(id=>{const q=__quest;q.closeAll();q.play(id,undefined,undefined,10)},id);
    await p.waitForFunction(()=>__quest.ready());
    await p.waitForTimeout(400);
    const r=await p.evaluate(async()=>{
     const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
     const t0=await frame();window.stats={glow:[],sprite:[],frame:[]};
     let prev=t0;
     while(prev-t0<6000){
      const t=await frame();stats.frame.push(t-prev);prev=t;
     }
     const samples=window.stats;delete window.stats;
     const result={fps:+(samples.frame.length*1000/(prev-t0)).toFixed(1)};
     for(const [name,a] of Object.entries(samples)){
      a.sort((a,b)=>a-b);
      const q=f=>+(a[Math.round(f*(a.length-1))]||0).toFixed(1);
      result[name]={count:a.length,total:Math.round(a.reduce((x,y)=>x+y,0)),p50:q(.5),p95:q(.95),max:q(1)};
     }
     return result;
    });
    console.log(JSON.stringify({id,width,height,...r}));
    await p.screenshot({path:out+'/'+id+'-'+width+'.jpg',quality:92});
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
