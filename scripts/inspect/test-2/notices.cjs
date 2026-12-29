// Real-clock WebKit with a seeded active hour and simulated equipment spends.
// Keep the regular game running while checking the actual painted notices.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  for(const [width,height,id] of [[360,640,'justa'],[741,323,'misiles'],[320,525,'zona'],[667,300,'calle'],[375,560,'aviones'],[430,790,'campanas']]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   await p.addInitScript(()=>localStorage.setItem('palabra.quest.engage.v1',JSON.stringify({v:1,words:{},goldenUntil:Date.now()+90000})));
   if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
   await p.goto(process.env.QUEST_URL);
   await p.waitForFunction(()=>window.__quest);
   await p.evaluate(id=>{
    const q=__quest;q.closeAll();q.learn(0);
    Object.assign(q.save(),{gender:'girl',stage:3,gear:Object.fromEntries(['helmet','breastplate','sword','belt','shoes','shield'].map(k=>[k,8]))});
    const bank=q.words.filter(w=>!w.emoji&&w.es.length<=14&&w.en.split(/[,;(]/)[0].length>=9).slice(0,12);
    for(const w of bank)for(let i=0;i<3;i++)q.study(w.id);
    q.launch(id,bank,undefined,10,true,false,q.backpack(bank,30));
   },id);
   await p.waitForFunction(()=>document.querySelector('[data-goal]'));
   async function capture(kind){
    const data=await p.evaluate(kind=>{
     const q=__quest,cv=q.engine.canvas,r=cv.getBoundingClientRect(),k=r.width/cv.width,h=r.height/cv.height;
     const rect=e=>e?.getBoundingClientRect(),goal=rect(document.querySelector('[data-goal]'));
     const golden=[...document.querySelectorAll('div, span')].find(e=>Array.from(e.childNodes).some(n=>n.nodeType===3&&n.nodeValue.includes('Hora dorada')));
     const el=kind==='hour'?golden:kind==='card'?document.querySelector('.pal-toast > div'):document.querySelector('[data-save] img');
     const a=rect(el),word=rect(document.querySelector('button[aria-label=Escuchar]')?.parentElement);
     const hit=box=>a&&box&&Math.min(a.right,box.right)>Math.max(a.left,box.left)&&Math.min(a.bottom,box.bottom)>Math.max(a.top,box.top);
     const covered=q.plates().filter(p=>{
      const x=r.left+p.x*k,y=r.top+p.y*h,w=p.w*k/2,b=p.h*h/2;
      return hit({left:x-w,right:x+w,top:y-b,bottom:y+b});
     });
     const help=rect(document.getElementById('pal-help')),clearance=(help?.left??innerWidth)-goal.right;
     const y=Math.max(goal.bottom,rect(document.querySelector('[data-guards]'))?.bottom||0);
     return {kind,shown:!!a,box:a&&[a.left,a.top,a.right,a.bottom].map(Math.round),hud:Math.round(y),clearance:Math.round(clearance),covered:covered.map(p=>p.label),
      guard:document.querySelector('[data-save]')?.dataset.save,plates:q.plates().length,
      pass:clearance>=-1.5&&!!a&&a.bottom<=y+5&&a.left>=0&&a.right<=innerWidth&&a.top>=0&&!covered.length&&!hit(word)&&!hit(goal)};
    },kind);
    console.log(JSON.stringify({width,height,id,...data}));
    await p.screenshot({path:out+'/'+id+'-'+kind+'.jpg',quality:92});
    if(!data.pass||(['shield','helmet'].includes(kind)&&kind!==data.guard))process.exitCode=1;
   }
   await p.waitForTimeout(650);
   await capture('hour');
   await p.waitForFunction(()=>__quest.ready());
   await p.waitForFunction(()=>__quest.plates().length>=2,null,{timeout:12000}).catch(()=>{});
   for(const kind of ['shield','helmet']){
    await p.evaluate(kind=>{
     const s=__quest.session(),key=kind==='shield'?'shield':'revive';
     if(!s[key])throw Error('No '+kind);
     s[key]--;s.pushHud();
    },kind);
    await p.waitForTimeout(340);
    await capture(kind);
    await p.waitForTimeout(800);
   }
   await p.evaluate(()=>{
    const q=__quest,s=q.session();
    s.score=12888;s.progress=s.goal-1;s.pushHud();
    const w=q.words.find(w=>w.es==='derecha')||q.words[0];
    q.engage('card',w.id);
   });
   await p.waitForTimeout(870);
   await capture('card');
   await p.context().close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
