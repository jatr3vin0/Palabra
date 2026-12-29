// Diagnostic WebKit companion to tap-check at Burbujas 7. Keep the first
// five observations unchanged in run zero and record why it stops tapping.
// Then test the full two-shot cycle via the game's actual fire button.
const {webkit,devices}=require('playwright');
const {observe}=require('../../qa/touch-observe.cjs');
const fs=require('node:fs'),out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  for(const view of ['p','l'])for(let i=0;i<=3;i++){
   const p=await b.newPage({...devices['iPhone 14 Pro'],defaultBrowserType:undefined,deviceScaleFactor:1,...(view==='l'?{viewport:{width:741,height:323}}:{})});
   try{
    await p.goto(process.env.QUEST_URL);
    await p.waitForFunction(()=>window.__quest);
    await p.evaluate(observe,{id:'burbujas',level:7,gender:'boy',armor:false});
    await p.waitForTimeout(5500);
    const trail=[];
    for(let k=0;k<(i?12:5);k++){
     const s=await p.evaluate(()=>{
      const c=__quest.session(),{shots,charge,phase,reload}=c.scene.dbg();
      const z=W.pos[W.t],fresh=z&&performance.now()-z.at<300&&z.x>5&&z.x<innerWidth-5&&z.y>60&&z.y<innerHeight-5;
      const r=document.querySelector('#arcade-controls [data-dir=up]').getBoundingClientRect();
      return {t:+c.t.toFixed(2),shots,charge,phase,reload,ans:W.ans,word:fresh?[z.x,z.y]:null,fire:[r.x+r.width/2,r.y+r.height/2]};
     });
     trail.push(s);
     if(s.ans.length>=2||s.ans.some(x=>!x))break;
     if(i&&s.charge&&s.phase==='aim'&&s.reload<=0)await p.touchscreen.tap(...s.fire);
     else if(s.word)await p.touchscreen.tap(...s.word);
     if(i===1||!i&&k===2)await p.screenshot({path:out+'/'+view+'-'+i+'-'+k+'.jpg',quality:89});
     await p.waitForTimeout(2200);
    }
    const ans=await p.evaluate(()=>W.ans);
    const pass=ans.length>=2&&ans.every(Boolean);
    console.log(JSON.stringify({view,i,pass,ans,trail}));
    if(i&&!pass)process.exitCode=1;
   }finally{await p.context().close()}
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
