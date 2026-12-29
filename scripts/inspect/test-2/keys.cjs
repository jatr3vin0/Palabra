// Diagnostic controls check. Observer picks a visible answer and records the
// resulting board. This deliberately does not count toward visible-only runs.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT||'docs/test-evidence-2/rails-after/keys';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:525},serviceWorkers:'block'});
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0)});
  for(const id of ['bloques','columnas','pildoras','gemas']){
   await p.evaluate(id=>{
    const q=__quest;q.closeAll();q.save().gender='girl';q.play(id,undefined,undefined,1);
   },id);
   await p.waitForFunction(()=>__quest.ready()&&__quest.plates().length===3);
   const zoom=async step=>{
    await p.waitForTimeout(185);
    await p.screenshot({path:out+'/'+id+'-'+step+'.jpg',quality:90});
   };
   const keys=await p.evaluate(()=>{
    const keys={};
    for(const b of document.querySelectorAll('#arcade-controls button,#pal-power')){
     const r=b.getBoundingClientRect();
     const x=r.left+r.width/2,y=r.top+r.height/2;
     if(!b.contains(document.elementFromPoint(x,y)))throw Error('Covered control');
     keys[b.dataset.dir||'power']={x,y,width:r.width,height:r.height};
    }
    return keys;
   });
   const tap=async key=>p.touchscreen.tap(keys[key].x,keys[key].y);
   await zoom(1);
   await tap('up');await zoom(2);
   const ans=await p.evaluate(()=>{
    const q=__quest,c=q.session(),d=c.scene.dbg(),a=q.plates().find(x=>x.label===d.target);
    const cv=q.engine.canvas,r=cv.getBoundingClientRect();
    return {x:r.left+a.x*r.width/cv.width,y:r.top+a.y*r.height/cv.height};
   });
   await p.touchscreen.tap(ans.x,ans.y);await p.waitForTimeout(210);
   await tap('power');await tap('power');await zoom(3);
   const snap=()=>p.evaluate(()=>{
    const c=__quest.session(),d=c.scene.dbg();
    return {pid:d.pid,piece:d.piece,phase:d.phase,charged:d.charged,power:!document.querySelector('#pal-power').disabled,correct:c.correct,wrong:c.wrong};
   });
   const first=await snap();
   await tap('left');await p.waitForTimeout(130);const moved=await snap();
   await tap('right');await p.waitForTimeout(130);const back=await snap();
   await tap('down');await zoom(4);await p.waitForTimeout(1050);
   const result=await snap();
   console.log(JSON.stringify({id,keys,first,moved,back,result}));
   if(first.power||!first.correct||result.wrong||first.piece?.c===moved.piece?.c||back.piece?.c!==first.piece?.c)process.exitCode=1;
  }
 }finally{await b.close()}
})();
