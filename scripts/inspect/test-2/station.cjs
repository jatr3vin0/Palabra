// Instrumented selection of a pictured right-hand station, stock WebKit clock.
// Reopen random boards until that picture is actually requested. One physical
// touchscreen tap at the picture center after reading. No repeat fire.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({viewport:{width:375,height:560},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  const level=Number(process.env.LEVEL||7);
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   __quest.closeAll();__quest.learn(0);
   document.addEventListener('pointerdown',e=>window.recipient=e.target.closest('button')?.dataset.dir||e.target.tagName,true);
  });
  let runs=0;
  for(let j=0;j<45&&runs<3;j++){
   await p.evaluate(level=>{
    const q=__quest;q.closeAll();window.recipient=null;
    q.play('misiles',q.words.filter(w=>w.emoji).slice(0,36),undefined,level);
   },level);
   await p.waitForFunction(()=>__quest.ready()&&__quest.plates().length===3&&__quest.session().scene.dbg().call);
   const right=await p.evaluate(()=>{
    const s=__quest.session().scene.dbg();
    return s.pads[s.call.options.indexOf(s.call.target)]===2&&s.chosen!==2;
   });
   if(!right)continue;
   await p.waitForFunction(()=>__quest.session().scene.dbg().read<=0,null,{timeout:30000});
   const visible=await p.evaluate(()=>{
    const q=__quest,cv=q.engine.canvas,r=cv.getBoundingClientRect(),s=q.session().scene.dbg(),a=q.plates().sort((a,b)=>a.x-b.x).at(-1);
    return {x:r.left+r.width*a.x/cv.width,y:r.top+r.height*a.y/cv.height,target:s.call.target.es,label:a.label,chosen:s.chosen,pic:a.pic};
   });
   if(!visible.pic||visible.label!==visible.target)continue;
   runs++;
   const shot=phase=>p.screenshot({path:out+'/station-'+runs+'-'+phase+'.jpg',quality:91});
   await shot('aim');
   await p.touchscreen.tap(visible.x,visible.y);
   await p.waitForTimeout(480);
   const result=await p.evaluate(()=>{
    const c=__quest.session();return {recipient:window.recipient,correct:c.correct,wrong:c.wrong,lives:c.lives};
   });
   await shot('result');
   console.log(JSON.stringify({level,runs,launch:j+1,...visible,...result}));
   if(result.recipient!=='CANVAS'||result.wrong||result.correct!==1)process.exitCode=1;
  }
  if(runs!==3)throw Error('Not enough right calls');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
