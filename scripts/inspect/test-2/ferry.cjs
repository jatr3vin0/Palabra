// Live WebKit. Read actual positions of the pulsing spawn ring, counter lettering,
// and written answer boards, including any shift applied by the text fitter.
const fs=require('node:fs'),{webkit}=require('playwright');
const out=process.env.OUT||'docs/test-evidence-2/ferry';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:741,height:323}});
  await p.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype;
   for(const key of ['arc','ellipse','fillText']){
    const base=proto[key];
    proto[key]=function(...args){
     if(window.inspecting&&this.canvas.isConnected){
      const m=this.getTransform(),[a,x,y]=args;
      if(key==='fillText'&&String(a).includes(' / 2')){
       const center=m.transformPoint({x,y});
       const w=this.measureText(a).width*Math.abs(m.a)/2,h=parseFloat(this.font.match(/[.\d]+px/)[0])*Math.abs(m.d)/2;
       window.score=[center.x-w,center.y-h,center.x+w,center.y+h];
      }
      if(key!=='fillText'&&this.strokeStyle==='#ffe89d'){
       const edge=m.transformPoint({x:a,y:x+(key==='arc'?y:args[3])+this.lineWidth/2}).y;
       window.bottom=Math.min(window.bottom,this.canvas.height-edge);
      }
     }
     return base.apply(this,args);
    };
   }
  });
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0);__quest.save().gender='boy'});
  for(const [width,height] of [[741,323],[360,640],[640,360],[375,560]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{
    const q=__quest;
    q.closeAll();window.inspecting=false;
    const bank=q.words.filter(w=>!w.emoji&&w.es.length<=14&&w.en.split(/[,;(]/)[0].length>=9).slice(0,12);
    for(const w of bank)for(let j=0;j<3;j++)q.study(w.id);
    q.launch('calle',bank,undefined,7,true,false,q.backpack(bank,30));
   });
   await p.waitForFunction(()=>__quest.ready());
   await p.evaluate(()=>{window.inspecting=true;window.bottom=Infinity;window.score=null});
   await p.waitForTimeout(2100);
   const m=await p.evaluate(()=>{
    const [l,t,r,b]=window.score||[];
    const overlap=__quest.plates().filter(a=>{
     const [w,h]=a.board||[a.w/2,a.h/2];
     return a.x+w>l&&a.x-w<r&&a.y+h>t&&a.y-h<b;
    });
    return {score:window.score,clearance:Math.floor(window.bottom),plates:__quest.plates().length,overlap:overlap.map(x=>x.label)};
   });
   await p.screenshot({path:out+'/calle-'+width+'.jpg',quality:93});
   console.log(JSON.stringify({width,height,...m}));
   if(!m.score||!Number.isFinite(m.clearance)||m.clearance<0||m.plates!==5||m.overlap.length)process.exitCode=1;
  }
 }finally{await b.close()}
})();
