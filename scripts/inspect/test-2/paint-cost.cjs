// Attribute synchronous WebKit draw cost without dropping any drawing calls.
// Deferred compositing, audio and the time between frames are not attributed.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:560},serviceWorkers:'block'});
  if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  await p.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype;
   for(const k of ['drawImage','fill','fillRect','stroke','fillText','clip','strokeText','measureText']){
    const orig=proto[k];
    proto[k]=function(...args){
     if(!window.profile||!this.canvas.isConnected)return orig.apply(this,args);
     let name=k;
     if(k==='drawImage')name=args[0].src?.split('/').slice(-2).join('/')||'bitmap';
     const v=profile[name]??={calls:0,ms:0};
     v.calls++;
     const t=performance.now(),r=orig.apply(this,args);
     v.ms+=performance.now()-t;
     return r;
    };
   }
  });
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0)});
  for(const id of process.argv.slice(2))for(const [width,height] of [[375,560],[741,323]]){
   await p.setViewportSize({width,height});
   await p.evaluate(id=>{const q=__quest;q.closeAll();q.play(id,undefined,undefined,10)},id);
   await p.waitForFunction(()=>__quest.ready());
   await p.waitForTimeout(420);
   const stats=await p.evaluate(async()=>{
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const first=await frame();window.profile={};
    let n=0,t=first;
    while(t-first<4200){t=await frame();n++}
    const rows=Object.entries(profile).sort((a,b)=>b[1].ms-a[1].ms);
    delete window.profile;
    return {fps:+(n*1000/(t-first)).toFixed(2),frames:n,top:rows.slice(0,12)};
   });
   console.log(JSON.stringify({id,width,...stats}));
   await p.screenshot({path:out+'/'+id+'-'+width+'.jpg',quality:90});
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
