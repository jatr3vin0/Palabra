// WebKit at normal speed. Hold the real right button and check the plane
// where it can still be hit. Project the outermost legal Calle positions
// using the same transform check as edge.cjs.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,serviceWorkers:'block',viewport:{width:375,height:560}});
  await p.addInitScript(()=>{
   const ctx=CanvasRenderingContext2D.prototype,base=ctx.setTransform,scale=ctx.scale;
   ctx.scale=function(x,y){
    scale.call(this,x,y);
    // padStart applies a second vertical transform around world y=160.
    if(window.padded&&this.canvas.isConnected&&x===1&&y>.45&&y<1&&window.boardMatrix){
     const m=this.getTransform(),w=window.boardMatrix;
     if(Math.abs(m.d-y*w[3])<.001&&Math.abs(m.f-w[5]-160*(1-y)*w[3])<.01)window.innerMatrix=m;
    }
   };
   ctx.setTransform=function(...m){
    base.call(this,...m);
    if(this.canvas.isConnected&&m.length===6&&m[0]>0&&m[3]>0&&m[1]===0&&m[2]===0&&
      Math.abs(m[3]*window.lowerEdge+m[5]-this.canvas.height)<.01&&
      (innerWidth>innerHeight?m[4]>0:m[4]===0&&m[5]>=0))window.boardMatrix=m;
   };
  });
  if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  await p.goto(process.env.QUEST_URL);
  // Diagnostic only. Hold the real ready animation at peak scale for
  // the three games that use it. No game state or answers are changed.
  if(process.env.PULSE)await p.addStyleTag({content:`
    #arcade-controls button[data-dir=up]{
      animation:arcade-ready .7s -699ms paused both !important;
    }`});await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0)});
  // Same-cause extension. These are reachable travel envelopes or outer
  // grid positions, not assertions that every camera shows a hero there.
  const bounds=process.env.OUTER?{
   // Lowest runner foot, hazard hull or protective ring. Coordinates
   // come from the game draw calls, before the viewport transform.
   barriles:[640,786],tuberias:[640,776],comando:[600,930-136],
   carriles:[596,807+50],invasores:[640,886+58],zona:[640,927+61],
   carrera:[600,881],tunel:[590,815+42],
   neon:[638,691+37],hamburguesa:[672,170+.7*(706+28)]
  }:{
   rayo:[680,781],campanas:[674,802],escuadron:[670,712],justa:[640,828],
   nieve:[696,65+.89*843],pompas:[695,188+.68*853],excava:[648,804],comecocos:[660,738],
   laberinto:[660,759],ciempies:[650,205+(942-195)*.729],
   hamburguesa:[672,170+.7*706],arcoiris:[650,756],meteoros:[660,767],piramide:[640,728],neon:[695,691]
  };
  for(const [width,height] of process.env.EXTENDED?[[375,560],[320,525],[360,640],[430,790]]:[[375,560],[667,300],[360,640],[320,525],[430,790],[741,323]]){
   await p.setViewportSize({width,height});
   for(const id of process.env.EXTENDED?Object.keys(bounds):['aviones','calle']){
    if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue;
    await p.evaluate(id=>{
     const q=__quest;q.closeAll();window.boardMatrix=window.innerMatrix=null;
     window.padded=['carriles','invasores','zona'].includes(id);
     window.lowerEdge=innerWidth>innerHeight?(id==='calle'?898:900):1000;
     q.play(id,undefined,undefined,1);
    },id);
    await p.waitForFunction(()=>__quest.ready()&&window.boardMatrix,null,{timeout:15000});
    await p.waitForTimeout(260);
    if(id==='aviones'){
     const point=await p.locator('#arcade-controls [data-dir=right]').boundingBox();
     await p.mouse.move(point.x+point.width/2,point.y+point.height/2);
     await p.mouse.down();
     await p.waitForFunction(()=>__quest.session().scene.dbg().x>640,null,{timeout:7000});
     await p.mouse.up();
    }
    if(process.env.OUTER&&!process.env.PULSE&&['barriles','tuberias','carriles','neon','invasores','zona'].includes(id)){
     const key=await p.locator('#arcade-controls [data-dir=right]').boundingBox();
     await p.mouse.move(key.x+key.width/2,key.y+key.height/2);
     await p.mouse.down();
     if(id==='neon')await p.keyboard.down('ArrowDown');
     await p.waitForTimeout(['barriles','tuberias'].includes(id)?7700:1700);
     await p.mouse.up();
     if(id==='neon')await p.keyboard.up('ArrowDown');
    }
    const stats=await p.evaluate(({id,corner})=>{
     const cv=__quest.engine.canvas,r=cv.getBoundingClientRect(),m=window.innerMatrix||new DOMMatrix(boardMatrix);
     const probe=(x,y)=>{
      const v=m.transformPoint({x,y}),a=r.left+v.x*r.width/cv.width,b=r.top+v.y*r.height/cv.height;
      const e=document.elementFromPoint(a,b),who=e===cv?'clear':e?.closest('button')?.dataset.dir||e?.id||e?.tagName||'outside';
      return {x,y,point:[Math.round(a),Math.round(b)],who};
     };
     const points=[];
     if(corner){
      points.push(probe(...corner));
      const s=__quest.session().scene.dbg?.();
      if(['barriles','tuberias','neon'].includes(id)&&Number.isFinite(s?.y)&&Number.isFinite(s.x))points.push(probe(s.x,s.y));
      if(id==='invasores')points.push(probe(s.x,886));
      if(id==='zona')points.push(probe(s.plane.x,s.plane.y));
      if(id==='carriles'&&Number.isFinite(s?.lane))points.push(probe(360+211*s.lane,807));
      // The bottom diamonds were clear but their painted cube faces
      // reached another 40 game units. Include the deepest visible tip.
      if(id==='piramide')points.push(probe(360+2*672/5,728+.26*672/5+40));
     }
     else if(id==='calle'){
      for(let i=1;i<=9;i++)for(const x of [28,692])points.push(probe(x,231+i*67));
     }else{
      const {x,y}=__quest.session().scene.dbg();
      points.push(probe(x,y));
      for(const xx of [69,651])for(const yy of [441,785,842])points.push(probe(xx,yy));
     }
     const key=document.querySelector('#arcade-controls [data-dir=up]');
     const keyScale=key?+(key.getBoundingClientRect().height/parseFloat(getComputedStyle(key).height)).toFixed(3):0;
     return {keyScale,scale:window.padded?m.d/boardMatrix[3]:undefined,n:points.length,first:points[0],last:corner?points.at(-1):undefined,blocked:points.filter(p=>p.who!=='clear')};
    },{id,corner:bounds[id]});
    console.log(JSON.stringify({id,width,height,...stats}));
    if(!process.env.EXTENDED||width===375)await p.screenshot({path:out+'/'+id+'-'+width+'.jpg',quality:91});
    if(stats.blocked.length||process.env.PULSE&&stats.keyScale<1.115)process.exitCode=1;
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
