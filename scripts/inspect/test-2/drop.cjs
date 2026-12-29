// Keep tap-check.cjs's device, observer, five observations and 2200 ms
// intervals. Record the phase at each one. After the five, report a separate
// extension using only visibly ready controls, never added to the primary result.
const {webkit,devices}=require('playwright'),fs=require('node:fs');
const {observe}=require('../../qa/touch-observe.cjs');
const out=process.env.OUT||'docs/test-evidence-2/rails-after/drop';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  for(let run=1;run<=+(process.env.REPEAT||4);run++){
   const p=await b.newPage({...devices['iPhone 14 Pro'],defaultBrowserType:undefined,deviceScaleFactor:1});
   await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
   await p.waitForFunction(()=>window.__quest);
   await p.evaluate(observe,{id:'gemas',level:7,gender:'boy',armor:false});
   await p.waitForTimeout(5500);
   await p.locator('#arcade-controls [data-dir="up"]').tap();
   if(await p.evaluate(()=>W.ans.length))throw Error('Rotation submitted an answer');
   const log=[];
   async function tick(extra){
    const r=await p.evaluate(()=>{
     const c=__quest.session(),d=c.scene.dbg(),z=W.pos[W.t],age=z&&performance.now()-z.at;
     const b=document.querySelector('#arcade-controls [data-dir="down"]').getBoundingClientRect();
     const at=W.index>0?{x:b.left+b.width/2,y:b.top+b.height/2}:z&&age<300&&z.x>5&&z.x<innerWidth-5&&z.y>60&&z.y<innerHeight-5?z:null;
     return {at,age:Math.round(age),t:c.t,pid:d.pid,phase:d.phase,fall:d.dropping,charged:d.charged,progress:c.progress,wrong:c.wrong,visible:__quest.plates().length,ans:W.ans};
    });
    if(r.at)await p.touchscreen.tap(r.at.x,r.at.y);
    log.push({...r,extra});
   }
   for(let k=0;k<5;k++){await tick(false);await p.waitForTimeout(2200)}
   const primary=await p.evaluate(()=>W.ans);
   await p.screenshot({path:out+'/fifth-'+run+'.jpg'});
   for(let k=0;k<5&&await p.evaluate(()=>W.ans.length<2);k++){
    await p.waitForFunction(()=>{
     const d=__quest.session().scene.dbg();
     return d.phase==='place'&&d.piece&&!d.dropping&&(d.charged||__quest.plates().length===3);
    },null,{timeout:9000});
    await tick(true);await p.waitForTimeout(1000);
   }
   const final=await p.evaluate(()=>W.ans);
   console.log(JSON.stringify({run,primary,final,log}));
   await p.context().close();
  }
 }finally{await b.close()}
})();
