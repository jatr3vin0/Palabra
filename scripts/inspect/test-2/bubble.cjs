// Reproduce touching a multiline answer at its lower edge. Use the real
// board dimensions and the same 3 px inset on both builds. Diagnostic only.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
const id=process.argv[2]||'burbujas';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({viewport:{width:375,height:560},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;q.closeAll();q.learn(0);
   const meaning=w=>w.en.split(/[,;(]|(?<!\s)\/(?!\s)/)[0].replace(/\s+/g,' ').trim();
   window.set=q.words.filter(w=>!w.emoji&&w.es.length<=14&&meaning(w).split(/\s+/).length>=4&&meaning(w).length<=20).slice(0,16);
   for(const w of window.set)for(let j=0;j<3;j++)q.study(w.id);
   window.current=()=>{
    const s=q.session().scene.dbg(),w=window.set.find(w=>w.es===(s.signal?.target.es||s.target));
    return w&&q.plates().find(a=>a.label===meaning(w));
   };
   document.addEventListener('pointerdown',e=>window.recipient=e.target.closest('button')?.dataset.dir||e.target.tagName,true);
  });
  let runs=0;
  for(let j=0;j<(process.env.REPLAY_LABELS?112:32)&&runs<3;j++){
   await p.evaluate(id=>{
    const q=__quest;q.closeAll();window.recipient=null;
    q.launch(id,window.set,undefined,8,true,false,q.backpack(window.set,30));
   },id);
   await p.waitForFunction(()=>__quest.ready()&&__quest.plates().length===3,null,{timeout:13500});
   await p.waitForTimeout(530);
   const data=await p.evaluate(id=>{
    const cv=__quest.engine.canvas,r=cv.getBoundingClientRect(),a=window.current();
    if(!a?.board||a.pic)return;
    if(id==='selva'&&a.y<Math.max(...__quest.plates().map(k=>k.y)))return;
    // In Selva the center of the lowest crate lies between the two controls.
    const shift=id==='selva'?Math.min(18,r.width*a.board[0]/cv.width-5):0;
    return {label:a.label,x:r.left+r.width*a.x/cv.width+shift,y:r.top+r.height*(a.y+a.board[1])/cv.height-3,
     height:2*r.height*a.board[1]/cv.height,center:r.top+r.height*a.y/cv.height};
   },id);
   if(!data||data.x>130&&data.x<245)continue;
   // Optional replay of the original labels. Keep the same edge inset,
   // scoring assertions and original height-based run as separate trials.
   if(process.env.REPLAY_LABELS){
    const labels=fs.readFileSync(process.env.REPLAY_LABELS,'utf8').trim().split('\n').map(row=>JSON.parse(row).label);
    if(!labels.includes(data.label))continue;
   }else if(data.height<(id==='selva'?49:62))continue;
   if(id==='selva')await p.waitForFunction(()=>__quest.session().scene.dbg().read<=0,null,{timeout:28000});
   runs++;
   const shot=phase=>p.screenshot({path:out+'/'+id+'-card-'+runs+'-'+phase+'.jpg',quality:91});
   await shot('before');
   await p.touchscreen.tap(data.x,data.y);
   await p.waitForTimeout(440);
   const result=await p.evaluate(()=>{
    const c=__quest.session(),s=c.scene.dbg();
    return {recipient:window.recipient,correct:c.correct,wrong:c.wrong,charge:s.charge,focus:s.focus};
   });
   await shot('after');
   console.log(JSON.stringify({runs,launch:j+1,...data,...result}));
   if(result.recipient!=='CANVAS'||result.wrong||result.correct!==1||(id==='burbujas'&&!result.charge))process.exitCode=1;
  }
  if(runs!==3)throw Error('Insufficient three-line outer cards');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
