// WebKit timing investigation for two failed thresholds in tap-check.
// Instrumented targeting. Preserve its level, device, answer thresholds,
// 160 ms between the matching taps, and 1.2 s between echo observations.
const {webkit,devices}=require('playwright'),{observe}=require('../../qa/touch-observe.cjs'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  for(const view of ['p','l'])for(const id of ['parejas','simon'])for(let i=0;i<=3;i++){
   const page=await b.newPage({...devices['iPhone 14 Pro'],defaultBrowserType:undefined,deviceScaleFactor:1,...(view==='l'?{viewport:{width:741,height:323}}:{})});
   const name=[id,view,i].join('-'), shots=stage=>page.screenshot({path:out+'/'+name+'-'+stage+'.jpg',quality:85});
   try{
    await page.goto(process.env.QUEST_URL);
    await page.waitForFunction(()=>window.__quest);
    await page.evaluate(observe,{id,level:7,gender:'boy',armor:false});
    await page.evaluate(()=>{
     window.events=[];
     document.addEventListener('pointerdown',e=>events.push([Math.round(e.clientX),Math.round(e.clientY),e.target.tagName,__quest.ready(),+__quest.session().t.toFixed(2)]),true);
    });
    const start=Date.now(), steps=[];
    const note=async()=>{
     const m=await page.evaluate(()=>{
      const q=__quest,s=q.session(),a=s.scene.dbg();
      return {ready:q.ready(),t:+s.t.toFixed(2),first:a.first,lock:a.lock,phase:a.phase,answers:W.ans,heard:W.sequence?.length};
     });
     steps.push({...m,wall:Date.now()-start});return m;
    };
    if(i)await page.waitForFunction(()=>__quest.ready());
    await page.waitForTimeout(id==='parejas'?1550:5500);
    await note();
    if(id==='parejas'){
     const points=await page.evaluate(()=>{
      const q=__quest,{cards,W,H}=q.session().scene.dbg(),b=q.engine.canvas.getBoundingClientRect();
      const at=(x,y)=>q.engine.toL({clientX:x,clientY:y}),a=at(b.left,b.top),z=at(b.right,b.bottom);
      return cards.filter(c=>c.w.id===cards[0].w.id).map(c=>[b.left+b.width*(c.x+W/2-a.x)/(z.x-a.x),b.top+b.height*(c.y+H/2-a.y)/(z.y-a.y)]);
     });
     for(const point of points){await page.touchscreen.tap(...point);await page.waitForTimeout(160)}
     await page.waitForTimeout(1200);
     await note();
     if(i)await page.waitForFunction(()=>W.ans.length>0,null,{timeout:10000}).catch(()=>{});
    }else{
     for(let k=0;k<(i?32:10);k++){
      const point=await page.evaluate(()=>{
       if(__quest.session().scene.dbg().phase!=='echo')return;
       const z=W.pos[W.sequence[W.index]];
       if(z&&performance.now()-z.at<300&&z.x>5&&z.x<innerWidth-5&&z.y>60&&z.y<innerHeight-5)return z;
      });
      if(point)await page.touchscreen.tap(point.x,point.y);
      await page.waitForTimeout(1200);
      const m=await note();
      if(i&&m.answers.length>=3)break;
     }
    }
    const final=await note(),pass=final.answers.length>=(id==='simon'?3:1)&&final.answers.every(Boolean);
    if(i&&!pass)process.exitCode=1;
    const events=await page.evaluate(()=>window.events);
    console.log(JSON.stringify({id,view,i,steps,events,pass}));
    if(i<2||!pass)await shots('end');
   }catch(error){console.error(name,error.message);process.exitCode=2}
   finally{await page.context().close()}
  }
 }finally{await b.close()}
})();
