// Real reward reveal with the longest single word and phrase in the active bank.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({viewport:{width:320,height:525},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{const q=__quest;q.closeAll();q.learn(0);q.play('zona',undefined,undefined,10)});
  await p.waitForFunction(()=>__quest.ready());
  for(const [width,height] of [[320,525],[741,323],[430,790]]){
   await p.setViewportSize({width,height});
   for(const phrase of [false,true]){
    const item=await p.evaluate(phrase=>{
     const q=__quest,w=q.words.filter(w=>/\s/.test(w.es)===phrase).sort((a,b)=>b.es.length-a.es.length)[0];
     q.engage('card',w.id);
     return {id:w.id,word:w.es};
    },phrase);
    await p.waitForFunction(word=>document.querySelector('.pal-toast [data-fit]')?.textContent===word,item.word,{timeout:3500});
    await p.waitForTimeout(100);
    const r=await p.evaluate(()=>{
     const e=document.querySelector('.pal-toast [data-fit]');
     if(!e)return {pass:false};
     const a=e.getBoundingClientRect(),g=document.querySelector('[data-goal]').getBoundingClientRect();
     const edge=e.closest(".pal-toast > div").getBoundingClientRect().right;
     return {edge,goal:g.left,width:e.clientWidth,scroll:e.scrollWidth,bottom:a.bottom,limit:g.bottom,pass:edge<=g.left&&a.right<=g.left&&e.scrollWidth<=e.clientWidth+1&&a.bottom<=g.bottom+1&&a.top>=0};
    });
    console.log(JSON.stringify({width,height,item,r}));
    await p.screenshot({path:out+'/'+width+'-'+phrase+'.jpg',quality:92});
    if(!r.pass)process.exitCode=1;
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
