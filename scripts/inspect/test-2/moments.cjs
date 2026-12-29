// Diagnostic only. Same stock A contract and seed, both builds. Keep the
// image gate, then sample actual canvas paints along the simulated route.
// Drawing counters help locate changed poses. Always read the images too.
const {chromium}=require('playwright'),{play}=require('../../qa/game-contract.cjs'),fs=require('node:fs');
const out=process.env.OUT;
if(!out)throw Error("Set OUT to a new working folder");
fs.mkdirSync(out,{recursive:true});
// Optional diagnostic only. Make a poor first guess, then use the same
// controls to recover. In memory the first turn can miss without a penalty.
let route=play.toString();
if(process.env.FIRST_MISS){
 route=route.replace('const blind = test === "C",','const blind = test === "C"; let ')
   .replace('const state = debug();', 'const state = debug();wrong=(window.untilPenalty? !c.wrong : frames<260&&!c.wrong);');
}
const driver=eval('('+route
 .replace('if (inspectObjects) await window.objectSetup();', 'await window.loadScene(engine);')
 .replace('c.fx.update(1 / 60);','c.fx.update(1 / 60); if ((frames%60===30 || (window.early && frames<510 && frames%12===6)) && !c.over) sample(engine,frames);')+')');
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:375,height:560},hasTouch:true,serviceWorkers:'block'});
  p.on('pageerror',e=>console.error(e.message));
  const url=process.env.QUEST_URL||'http://127.0.0.1:8212/';
  if(process.env.BASE_HTML)await p.route(url,route=>route.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  await p.goto(url);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;q.closeAll();q.learn(0);
   Object.assign(q.save(),{gender:'girl',stage:2,muted:true});
   q.play('carriles');cancelAnimationFrame(q.engine.raf);q.unlockAll();
   window.packs={normal:q.session().pool().slice(0,100)};
   window.sessionPrototype=Object.getPrototypeOf(q.session());
   const g=q.engine.g;
   let counts;
   for(const key of ['fill','stroke','fillRect','strokeRect','drawImage']){
    const f=g[key];
    g[key]=function(...args){
     if(counts){
      const color=key==='drawImage'?'art':String(key.startsWith('stroke')?g.strokeStyle:g.fillStyle);
      counts[color]=(counts[color]||0)+1;
      if(key.startsWith('stroke')) counts.lines++;
     }
     return f.apply(this,args);
    };
   }
   window.loadScene=async e=>{
    cancelAnimationFrame(e.raf);
    let t=performance.now();
    while(e.gate){
     if(performance.now()-t>35000)throw Error('image gate');
     e.paint(performance.now());await new Promise(r=>setTimeout(r,24));
    }
   };
   window.sample=(e,n)=>{
    counts={lines:0};
    e.paint(performance.now());
    shots.push({frame:n,counts,image:g.canvas.toDataURL('image/jpeg',.86)});
    counts=null;
   };
  });
  for(const id of process.argv.slice(2)){
   await p.evaluate(([early,penalty])=>{window.early=early;window.untilPenalty=penalty;let a=904; Math.random=()=>((a=Math.imul(a,1664525)+1013904223)>>>0)/4294967296;window.shots=[]},[!!process.env.FIRST_MISS,!!process.env.PENALTY]);
   const level=Number(process.env.LEVEL||1);
   const r=await p.evaluate(driver,{id,level,test:process.env.PENALTY?'recover':'A',pack:'normal'}).catch(e=>({error:e.message.slice(0,170)}));
   const shots=await p.evaluate(()=>window.shots.splice(0));
   const list=[];
   for(const {image,frame,counts} of shots){
    fs.writeFileSync(out+'/'+id+'-'+frame+'.jpg',Buffer.from(image.split(',')[1],'base64'));
    list.push({frame,counts});
   }
   fs.writeFileSync(out+'/'+id+'.json',JSON.stringify(list));
   console.log(JSON.stringify({id,level,frames:list.length,pass:r.pass,wrong:r.wrong,progress:r.progress,seconds:r.seconds,error:r.error}));
   if(!r.pass||!list.length)process.exitCode=1;
  }
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
