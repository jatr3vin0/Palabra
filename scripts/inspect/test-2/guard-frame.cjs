// When the charge count changes, the same painted frame must show the spent
// piece, including when the final inventory entry would otherwise unmount.
// Normal-speed WebKit, simulated inventory. This is not a damage/play test.
const {webkit}=require('playwright');
const fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const b=await webkit.launch();
  try {
    for(const [id,width,height] of [['justa',360,640],['misiles',741,323],['zona',320,525]]){
      const page=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      if(process.env.BASE_HTML)await page.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
      await page.goto(process.env.QUEST_URL);
      await page.waitForFunction(()=>window.__quest);
      await page.evaluate(id=>{
        const q=__quest;
        q.closeAll();
        q.learn(0);
        Object.assign(q.save(),{gender:'girl',stage:3,gear:Object.fromEntries(['helmet','breastplate','sword','belt','shoes','shield'].map(k=>[k,8]))});
        q.play(id,undefined,undefined,10);
      },id);
      await page.waitForFunction(()=>__quest.ready()&&document.querySelector('[data-guards]'));
      for(const last of [false,true])for(const piece of ['shield','helmet']){
        const stem=out+'/'+id+'-'+piece+(last?'-last':'');
        const before=await page.evaluate(({piece,last})=>{
          const s=__quest.session();
          if(last){
            s.shield=+(piece==='shield');
            s.revive=+(piece==='helmet');
          }else{
            s.shield=5;
            s.revive=4;
          }
          s.pushHud();
          return s.shield+'/'+s.revive;
        },{piece,last});
        // The reset itself can consume a charge. Wait for it to finish.
        await page.waitForTimeout(1400);
        await page.waitForFunction(before=>document.querySelector('[data-guards]')?.dataset.guards===before&&!document.querySelector('[data-save]'),before);
        const record=await page.evaluate(async({piece,before})=>{
          const s=__quest.session(),start=performance.now(),frames=[];
          const key=piece==='shield'?'shield':'revive';
          s[key]--;
          s.pushHud();
          const after=s.shield+'/'+s.revive;
          let updated;
          while(performance.now()-start<2200){
            await new Promise(ok=>requestAnimationFrame(ok));
            const charge=document.querySelector('[data-guards]')?.dataset.guards??'0/0';
            const icon=document.querySelector('[data-save] img');
            const playing=icon?.parentElement.dataset.save;
            const elapsed=Math.round(performance.now()-start);
            if(charge===before)continue;
            if(!updated)updated={charge,playing:playing||null,elapsed};
            frames.push([elapsed,playing||null]);
            if(playing===piece)break;
          }
          return {before,after,updated,frames,pass:updated?.charge===after&&updated?.playing===piece};
        },{piece,before});
        await page.screenshot({path:stem+'.jpg',quality:91});
        await page.waitForTimeout(1200);
        const cleared=await page.evaluate(()=>!document.querySelector('[data-save]')&&(document.querySelector('[data-guards]')?.dataset.guards??'0/0'));
        console.log(JSON.stringify({id,width,height,piece,last,...record,cleared}));
        if(!record.pass||cleared!==record.after)process.exitCode=1;
      }
      await page.close();
    }
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
