// Project every legal square center via the live board transform. Check the
// actual DOM hit recipient. No answer or random seed manipulation.
const {[process.env.BROWSER||'webkit']:webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,serviceWorkers:'block',viewport:{width:375,height:560}});
  await p.addInitScript(()=>{
   const ctx=CanvasRenderingContext2D.prototype,base=ctx.setTransform;
   ctx.setTransform=function(...m){
    base.call(this,...m);
    if(this.canvas.isConnected&&m.length===6&&m[0]>0&&m[3]>0&&m[1]===0&&m[2]===0){
     // Sprite draw calls can install a later translated matrix. Only the
     // board transform maps the actual lower world edge to canvas bottom.
     if(Math.abs(m[3]*window.lowerEdge+m[5]-this.canvas.height)<.01&&
        (innerWidth>innerHeight?m[4]>0:m[4]===0&&m[5]>0))window.boardMatrix=m;
    }
   };
  });
  await p.goto(process.env.QUEST_URL);await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0)});
  const ids=process.argv.slice(2);
  for(const [width,height] of process.env.FIRST?[[375,560]]:[[375,560],[360,640],[320,525],[430,790],[741,323]]){
   await p.setViewportSize({width,height});
   for(const id of ids){
    await p.evaluate(id=>{
     const q=__quest;q.closeAll();window.boardMatrix=null;
     window.lowerEdge=innerWidth>innerHeight?{serpiente:785,bombas:800,buscaminas:815,empuja:850}[id]:1000;
     q.play(id,undefined,undefined,1);
    },id);
    await p.waitForFunction(()=>__quest.ready()&&window.boardMatrix,null,{timeout:7000});
    await p.waitForTimeout(850);
    const row=await p.evaluate(id=>{
     const cv=__quest.engine.canvas,r=cv.getBoundingClientRect(),m=new DOMMatrix(boardMatrix);
     const wide=innerWidth>innerHeight;
     const [n,left,top,dx,dy]={
      serpiente:[12,52,222,56,48],bombas:[9,72,wide?269:317,72,59.5],
      buscaminas:[6,95,268,106,90],empuja:[5,176,344,92,92],
     }[id];
     const stolen=[],buttons=[...document.querySelectorAll('#arcade-controls button,#pal-power')];
     const at=(x,y)=>{
      const pos=m.transformPoint({x,y});
      return [Math.round(r.left+pos.x*r.width/cv.width),Math.round(r.top+pos.y*r.height/cv.height)];
     };
     const probe=(label,x,y)=>{
      const point=at(x,y),e=document.elementFromPoint(...point);
      const btn=buttons.find(b=>b.contains(e));
      if(btn||e!==cv)stolen.push({label,point,who:btn?.dataset.dir||btn?.id||e?.tagName||'outside'});
     };
     for(let y=0;y<n;y++)for(let x=0;x<n;x++)probe(y*n+x,left+x*dx,top+y*dy);
     if(id==='empuja'){probe('undo',120,804);probe('restart',520,804)}
     const last=at(left+(n-1)*dx,top+(n-1)*dy);
     return {first:at(left,top),last,stolen,matrix:boardMatrix};
    },id);
    console.log(JSON.stringify({id,width,height,...row}));
    if(row.stolen.length||process.env.PHOTO)await p.screenshot({path:out+'/'+id+'-'+width+'.jpg'});
    if(row.stolen.length)process.exitCode=1;
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
