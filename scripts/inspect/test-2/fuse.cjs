// Normal clock WebKit. Diagnostic use of the socket index to force exactly
// one or two blown fuses, then repair. No calls to solve or scene mutation.
const {webkit}=require('playwright'), fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  for(const [width,height,level,misses] of [[360,640,1,1],[741,323,5,1],[430,790,10,2]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   await p.goto(process.env.QUEST_URL);
   await p.waitForFunction(()=>window.__quest);
   const initial=await p.evaluate(l=>{
    const q=__quest;q.closeAll();q.learn(0);
    const bank=q.words.filter(w=>w.emoji).slice(0,24);
    for(const w of bank)for(let i=0;i<3;i++)q.study(w.id);
    q.launch('empuja',bank,undefined,l,true,false,q.backpack(bank,30));
    return q.session().goal;
   },level);
   for(let step=0;step<misses*2;step++){
    // Between repairs the game gives a powered move before the next call.
    if(step>misses)for(let j=0;j<5;j++){
     const d=await p.evaluate(()=>{
      const s=__quest.session().scene;
      return s.dbg().dock?null:['left','up','down','right'][s.next()];
     });
     if(!d)break;
     await p.locator('#arcade-controls [data-dir='+d+']').tap({timeout:3000});
     await p.waitForTimeout(370);
    }
    await p.waitForFunction(()=>__quest.ready()&&!__quest.session().correcting&&__quest.plates().length>=3,null,{timeout:15000});
    await p.waitForTimeout(440);
    const {x,y}=await p.evaluate(err=>{
     const q=__quest,s=q.session().scene.dbg(),a=q.plates()[(s.wanted+Number(err))%s.sockets.length];
     const cv=q.engine.canvas,r=cv.getBoundingClientRect();
     return {x:r.x+a.x*r.width/cv.width,y:r.y+a.y*r.height/cv.height};
    },step<misses);
    await p.touchscreen.tap(x,y);
    await p.waitForTimeout(480);
    await p.screenshot({path:out+'/level-'+level+'-'+step+'.jpg',quality:91});
    const r=await p.evaluate(()=>{
     const c=__quest.session(),{fuses,wired}=c.scene.dbg();
     return {fuses,wired,correct:c.correct,wrong:c.wrong,score:c.score,goal:c.goal,progress:c.progress,
      hud:document.querySelector('[data-goal]').textContent};
    });
    const errors=Math.min(step+1,misses),fixed=step+1-errors;
    const pass=r.goal===initial+errors&&r.wrong===errors&&r.correct===fixed&&r.fuses===errors-fixed&&
     r.wired===0&&r.progress===fixed&&r.hud.includes(fixed+'/'+(initial+errors));
    console.log(JSON.stringify({width,level,initial,step,...r,pass}));
    if(!pass)process.exitCode=1;
   }
   await p.context().close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
