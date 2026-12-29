// Real-clock WebKit. Select the lowest Módulo sign at the foot of its
// picture, two CSS pixels inside the measured picture area. Track the
// physical recipient, then wait for the projectile to reach the sign.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({viewport:{width:375,height:560},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   __quest.closeAll();__quest.learn(0);
   document.addEventListener('pointerdown',e=>window.recipient=e.target.closest('button')?.dataset.dir||e.target.tagName,true);
  });
  let runs=0;
  for(let j=0;j<24&&runs<3;j++){
   await p.evaluate(()=>{
    const q=__quest;q.closeAll();window.recipient=null;
    q.play('modulo',q.words.filter(w=>w.emoji).slice(0,42),undefined,8);
   });
   await p.waitForFunction(()=>__quest.ready()&&__quest.plates().length===3);
   await p.waitForTimeout(900);
   const visible=await p.evaluate(()=>{
    const q=__quest,cv=q.engine.canvas,r=cv.getBoundingClientRect(),a=q.plates().slice().sort((a,b)=>a.y-b.y).at(-1);
    return {x:r.left+r.width*a.x/cv.width,y:r.top+r.height*(a.y+a.h/2)/cv.height-2,target:q.session().cur?.es,label:a.label,pic:a.pic};
   });
   if(!visible.pic||visible.label!==visible.target)continue;
   runs++;
   const shot=phase=>p.screenshot({path:out+'/port-'+runs+'-'+phase+'.jpg',quality:91});
   await shot('aim');
   await p.touchscreen.tap(visible.x,visible.y);
   await p.waitForTimeout(900);
   await shot('steer');
   await p.waitForFunction(()=>__quest.session().wrong+__quest.session().correct>0||__quest.session().t>9,null,{timeout:20000});
   const result=await p.evaluate(()=>{
    const c=__quest.session();return {recipient:window.recipient,correct:c.correct,wrong:c.wrong,yGoal:c.scene.dbg().ty,t:c.t};
   });
   console.log(JSON.stringify({runs,launch:j+1,...visible,...result}));
   if(result.recipient!=='CANVAS'||result.wrong||result.correct!==1)process.exitCode=1;
  }
  if(runs!==3)throw Error('Not enough bottom calls');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
