// Real-time WebKit regression. Test the bottom of the visible objects,
// including those outside the walkable grid and scrolling rescue markers.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({viewport:{width:375,height:560},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  await p.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,base=proto.setTransform,scale=proto.scale;
   proto.setTransform=function(...m){
    base.call(this,...m);
    if(this.canvas.isConnected && m.length===6 && m[0]>0 && m[3]>0 && !m[1] && !m[2] &&
       Math.abs(m[3]*window.endOfWorld+m[5]-this.canvas.height)<.01 &&
       (innerWidth>innerHeight?m[4]>0:m[4]===0&&m[5]>=0))window.fieldMatrix=m;
   };
   // The rescue figure is painted in a local context at exactly .73.
   // Capture the right-hand figure before the scale, including camera movement.
   proto.scale=function(x,y){
    if(x===.73&&y===.73&&this.canvas.isConnected){
     const m=this.getTransform();
     if(m.e>this.canvas.width*.5&&m.e<this.canvas.width)window.person=m;
    }
    scale.call(this,x,y);
   };
  });
  if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0)});
  const games={defensor:[8,900],empuja:[4,850],buscaminas:[8,815],capsulas:[8,905]};
  for(const [width,height] of [[375,560],[320,525],[360,640],[430,790],[667,300],[741,323]]){
   await p.setViewportSize({width,height});
   for(const [id,[l,edge]] of Object.entries(games)){
    if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue;
    await p.evaluate(({id,l,edge})=>{
     __quest.closeAll();window.fieldMatrix=window.person=null;
     window.endOfWorld=innerWidth>innerHeight?edge:1000;
     __quest.play(id,undefined,undefined,l);
    },{id,l,edge});
    await p.waitForFunction(id=>__quest.ready()&&window.fieldMatrix&&(id!=='defensor'||window.person),id,{timeout:16000});
    await p.waitForTimeout(350);
    if(id==='capsulas'){
     await p.keyboard.down('ArrowRight');await p.keyboard.down('ArrowDown');
     await p.waitForTimeout(1800);
    }
    const r=await p.evaluate(id=>{
     const cv=__quest.engine.canvas,b=cv.getBoundingClientRect(),m=new DOMMatrix(fieldMatrix);
     const stats=__quest.session().scene.dbg?.(),locations=[];
     function probe(name,x,y,at=m){
      const v=at.transformPoint({x,y}),left=b.left+v.x*b.width/cv.width,top=b.top+v.y*b.height/cv.height;
      const hit=document.elementFromPoint(left,top);
      locations.push({name,x:Math.round(left),y:Math.round(top),who:hit===cv?'clear':hit?.closest('button')?.dataset.dir||hit?.id||hit?.tagName||'outside'});
     }
     if(id==='defensor'){
      probe('traveller',0,0,person);probe('foot',0,16,person);probe('ring',0,40,person);
     }else if(id==='empuja'){
      probe('right socket',636,712);probe('rim',636,762);probe('reset',514,801);probe('reset edge',566,816);
     }else if(id==='buscaminas'){
      probe('cell',625,718);probe('last row',625,758);
     }else{
      probe('pilot',stats.x,stats.y);probe('courier edge',563,698+57);
     }
     return {locations,blocked:locations.filter(v=>v.who!=='clear').length};
    },id);
    if(id==='capsulas'){
     await p.keyboard.up('ArrowRight');await p.keyboard.up('ArrowDown');
    }
    const stem=out+'/'+id+'-'+width;
    await p.screenshot({path:stem+'.jpg',quality:92});
    if(id==='defensor'){
     const a=r.locations[0];
     const x=await p.evaluate(()=>__quest.session().scene.dbg().x);
     await p.touchscreen.tap(a.x,a.y);
     await p.waitForTimeout(1250);
     const state=await p.evaluate(()=>{const s=__quest.session().scene.dbg();return {x:s.x,status:s.people[0].status}});
     Object.assign(r,{dx:state.x-x,status:state.status});
     await p.screenshot({path:stem+'-tap.jpg',quality:92});
    }
    console.log(JSON.stringify({id,width,height,...r}));
    if(r.blocked||id==='defensor'&&r.dx<20&&r.status==='ground')process.exitCode=1;
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
