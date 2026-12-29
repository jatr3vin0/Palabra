// Recheck strict tap-check quotas using fresh painted positions and actual
// phase transitions. Real clock, diagnostic targets, no human-play credit.
const fs = require("node:fs");
const { webkit, devices } = require("playwright");
const { observe } = require("../../qa/touch-observe.cjs");
const out = process.env.OUT;
fs.mkdirSync(out, {recursive:true});
const quotas = {simon:3,burbujas:2,bloques:2,gemas:2,columnas:2,pildoras:2,defensor:1,buscaminas:1};
const ids = process.argv.length>2 ? process.argv.slice(2) : Object.keys(quotas);

async function check(page, id, log) {
  await page.addInitScript(() => {
    const ctx = CanvasRenderingContext2D.prototype;
    const scale = ctx.scale, arc = ctx.arc;
    function project(g,x,y) {
      const c=g.canvas,b=c.getBoundingClientRect(),p=g.getTransform().transformPoint({x,y});
      return { x:b.left+b.width*p.x/c.width, y:b.top+b.height*p.y/c.height };
    }
    ctx.scale=function(x,y) {
      if(x===.73&&y===.73&&this.canvas.isConnected&&this.getTransform().e<this.canvas.width/2)
        window.rescue=project(this,0,0);
      return scale.apply(this,arguments);
    };
    ctx.arc=function(x,y,r) {
      if (this.canvas.isConnected && this.strokeStyle==='#6dfff1' && r>=38 && r<=50)
        window.beacon=project(this,x,y);
      return arc.apply(this,arguments);
    };
  });
  await page.goto(process.env.QUEST_URL);
  await page.waitForFunction(()=>window.__quest);
  await page.evaluate(observe,{id,level:7,gender:'boy',armor:false});
  await page.waitForFunction(()=>__quest.ready());
  await page.waitForTimeout(650);
  const wait = async (fn,arg) => (await page.waitForFunction(fn,arg,{timeout:35000})).jsonValue();
  const tap = async ({x,y},action) => {
    log.actions.push({action,x:Math.round(x),y:Math.round(y)});
    await page.touchscreen.tap(x,y);
  };
  const button = async dir=>{
    log.actions.push({action:dir});
    await page.locator('#arcade-controls [data-dir='+dir+']').tap();
  };
  const puzzle = ['bloques','columnas','pildoras','gemas'].includes(id);
  if(puzzle) {
    await button("up");
    if(await page.evaluate(()=>W.ans.length))throw Error('Rotation submitted an answer');
  }
  const shot = phase => page.screenshot({path:out+'/'+id+'-'+log.view+'-'+phase+'.jpg',quality:90});
  await shot('start');
  if(id==='defensor'||id==='buscaminas'){
    const point=await wait(id=>id==='defensor'?window.rescue:window.beacon,id);
    log.stockTap=id==='defensor'?(log.view==='p'?[82,498]:[282,279]):(log.view==='p'?[167,306]:[340,120]);
    await tap(point,id==='defensor'?'rescue':'beacon');
    await wait(id=>{
      const s=__quest.session().scene.dbg();
      return id==='defensor'?s.people.some(v=>v.status==='aboard'):s.started;
    },id);
  }
  for(let n=0;n<quotas[id];n++){
    if(puzzle && n){
      for(let drop=0;drop<2;drop++){
        const pid=await wait(()=>{
          const s=__quest.session().scene.dbg();
          return s.piece&&s.phase==='place'&&s.charged&&!s.dropping&&s.pid+1;
        });
        await button("down");
        await wait(pid=>__quest.session().scene.dbg().pid+1>pid,pid);
      }
    }
    if(id==='burbujas'&&n){
      for(let shot=0;shot<2;shot++){
        const point=await wait(()=>{
          const s=__quest.session().scene.dbg();
          if(s.phase!=='aim'||!s.charge||s.reload>0)return;
          return {x:innerWidth/2,y:innerHeight*.44};
        });
        await tap(point,'shoot');
        await wait(shot=>__quest.session().scene.dbg().shots>shot,shot);
      }
    }
    if (puzzle) await wait(()=>!__quest.session().scene.dbg().charged);
    if (id==='burbujas') await wait(()=>!__quest.session().scene.dbg().charge);
    const point = await wait(id=>{
      if(id==='simon' && __quest.session().scene.dbg().phase!=='echo')return;
      const p=W.pos[id==='simon'?W.sequence[W.index]:W.t];
      if(p && performance.now()-p.at<240)return p;
    },id);
    await tap(point,'answer');
    const answers=await wait(n=>W.ans.length>n&&W.ans,n);
    if(answers.some(ok=>!ok))throw Error('Incorrect answer');
    await page.waitForTimeout(400);
  }
  await shot('end');
  log.answers=await page.evaluate(()=>W.ans);
  if (id==='columnas' && await page.evaluate(()=>__quest.session().lives<W.hp))throw Error('Opening life lost');
  if(log.answers.length!==quotas[id]||log.answers.some(ok=>!ok))throw Error('Unexpected outcome');
}
(async()=>{
  const browser=await webkit.launch();
  try {
    for(const view of ['p','l']) for(const id of ids){
      if(!quotas[id])throw Error('Unknown test '+id);
      const page=await browser.newPage({...devices['iPhone 14 Pro'],defaultBrowserType:undefined,
        deviceScaleFactor:1,serviceWorkers:'block',...(view==='l'?{viewport:{width:741,height:323}}:{})});
      const log={view,id,actions:[]};
      try{await check(page,id,log)}
      catch(e){
        log.error=e.message;
        log.diagnostic=await page.evaluate(()=>{
          const s=__quest.session().scene.dbg();
          return {ans:W.ans,t:__quest.session().t,phase:s.phase,shots:s.shots,charge:s.charge,pid:s.pid,charged:s.charged};
        }).catch(()=>null);
        await page.screenshot({path:out+'/'+id+'-'+view+'-failed.jpg'}).catch(()=>{});
        process.exitCode=1;
      }
      console.log(JSON.stringify(log));
      await page.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
