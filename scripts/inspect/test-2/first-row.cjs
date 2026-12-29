// WebKit first paint sweep using actual drawn text, before room estimates settle.
// Stepped time, seeded launch. Kept separate from real-time input evidence.
const {webkit}=require('playwright'),{roster}=require('../../qa/game-contract.cjs'),fs=require('node:fs');
const out=process.env.OUT,ids=process.argv.length>2?process.argv.slice(2):roster;
fs.mkdirSync(out,{recursive:true});
async function sample({id,l}){
 const q=__quest;
 q.closeAll();
 let seed=l*3031+id.length;
 Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const bank=window.ink.slice(l,l+12);
 if(id==='aventura')q.pickLevel(0,l-1,bank);
 else q.launch(id,bank,undefined,l,true,false,q.backpack(bank,30));
 const e=q.engine,c=q.session(),s=c.scene,pause=n=>new Promise(r=>setTimeout(r,n));
 cancelAnimationFrame(e.raf);await pause(28);cancelAnimationFrame(e.raf);
 const start=performance.now();
 let a=[];
 window.plate_=(_,p)=>a.push(p);
 while(e.gate&&!e.gate.open){
  if(performance.now()-start>30000)throw Error('gate '+id);
  a=[];e.paint(performance.now());await pause(12);
 }
 let now=performance.now(),hit=0,labels=[],proof,seen=0,minPx=100,frame;
 for(let i=0;i<300&&seen<4&&!c.over;i++){
  if(i){e.t+=.04;now+=40;c.tick(.04);s.update(.04);c.fx.update(.04)}
  if(i%4)continue;
  a=[];e.paint(now);
  if(a.length<2)continue;
  seen++;
  for(const [j,p] of a.entries()){
   if(p.pic||!p.w||!p.h)continue;
   minPx=Math.min(minPx,p.fs*e.canvas.getBoundingClientRect().width/e.canvas.width);
   for(const z of a.slice(j+1)){
    const [w,h]=z.board||[z.w/2,z.h/2];
    const dx=Math.min(p.x+p.w/2,z.x+w)-Math.max(p.x-p.w/2,z.x-w);
    const dy=Math.min(p.y+p.h*.36,z.y+h)-Math.max(p.y-p.h*.36,z.y-h);
    const amount=Math.max(0,dx)*Math.max(0,dy)/(p.w*p.h*.72);
    if(amount>hit){
     hit=amount;labels=[p.label,z.label];frame=seen;
     if(hit>.03)proof=e.canvas.toDataURL('image/jpeg',.9).split(',')[1];
    }
   }
  }
  if(seen===1)await pause(8);
 }
 delete window.plate_;
 return {seen,hit:+hit.toFixed(4),labels,frame,minPx:minPx===100?null:+minPx.toFixed(2),proof};
}
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  p.on('pageerror',e=>{console.error(e);process.exitCode=2});
  if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;q.closeAll();q.learn(0);q.save().gender='girl';
   const plain=q.words.filter(w=>!w.emoji&&w.es.length<=14&&w.en.split(/[,;(]/)[0].length>=9);
   window.ink=plain.filter((w,i)=>plain.findIndex(x=>w.es===x.es||w.en===x.en)===i).slice(0,24);
   for(const w of ink)for(let i=0;i<3;i++)q.study(w.id);
  });
  for(const [width,height] of [[360,640],[741,323]]){
   await p.setViewportSize({width,height});
   for(const id of ids)for(const l of (process.env.LEVELS||'4').split(',').map(Number)){
    const {proof,...stats}=await p.evaluate(sample,{id,l});
    const path=out+'/'+id+'-'+width+'-'+l;
    if(proof){
     fs.writeFileSync(path+'-peak.jpg',Buffer.from(proof,'base64'));
     process.exitCode=1;
    }
    if(proof||ids.length<20)await p.screenshot({path:path+'.jpg',quality:91});
    console.log(JSON.stringify({id,l,width,...stats}));
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
