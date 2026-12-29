// Diagnostic: press the action button during the change to the first radio
// call, then select the visible correct tower while the sight is still arming.
// Scripted positions and verdicts are observer data, not human-play evidence.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT||'docs/test-evidence-2/lock';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:560},serviceWorkers:'block'});
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0);__quest.save().gender='girl'});
  let runs=0;
  for(let j=0;j<30&&runs<+(process.env.REPEAT||3);j++){
   await p.evaluate(()=>{
    const q=__quest;q.closeAll();
    q.play('zona',q.words.filter(w=>w.emoji).slice(0,36),undefined,1);
   });
   await p.waitForFunction(()=>__quest.session()?.scene.dbg().signal&&__quest.plates().length===3);
   const lane=await p.evaluate(()=>{const s=__quest.session().scene.dbg().signal;return s.options.indexOf(s.target)});
   if(lane===1)continue;
   const button=p.locator('#arcade-controls [data-dir=up]');
   const bounds=await button.boundingBox();
   await p.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
   await p.waitForTimeout(280);
   const target=await p.evaluate(i=>{
    const cv=__quest.engine.canvas,r=cv.getBoundingClientRect(),s=__quest.session(),a=__quest.plates()[i];
    return {x:r.left+a.x*r.width/cv.width,y:r.top+a.y*r.height/cv.height,ready:s.scene.dbg().armed,label:a.label,word:s.scene.dbg().signal?.target.es,t:s.t};
   },lane);
   await p.touchscreen.tap(target.x,target.y);
   await p.waitForTimeout(110);
   if(await p.evaluate(()=>__quest.session().scene.dbg().armed))continue;
   runs++;
   const name=out+'/zona-'+runs;
   await p.screenshot({path:name+'-selection.jpg',quality:92});
   await p.waitForFunction(()=>__quest.session().wrong+__quest.session().correct>0,null,{timeout:7000});
   const outcome=await p.evaluate(()=>{
    const c=__quest.session();return {correct:c.correct,wrong:c.wrong,lives:c.lives,verdicts:c.scene.dbg().relays.map(a=>a.verdict)};
   });
   await p.screenshot({path:name+'-impact.jpg',quality:92});
   console.log(JSON.stringify({runs,lane,target,...outcome}));
   if(outcome.wrong||outcome.correct!==1)process.exitCode=1;
  }
  if(runs<+(process.env.REPEAT||3))throw Error('Insufficient side calls');
 }finally{await b.close()}
})();
