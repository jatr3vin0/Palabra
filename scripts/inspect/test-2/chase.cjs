// A separate diagnostic matrix for the upright text-only Comecocos 7
// failure. Reuse the contract's repeated slot placement and route player.
const {play}=require('../../qa/game-contract.cjs');
const {chromium}=require('playwright'),fs=require('node:fs');
const root=process.env.OUT;
fs.mkdirSync(root,{recursive:true});
const routes=process.argv.length>2?process.argv.slice(2):Array.from({length:81},(_,i)=>i.toString(3).padStart(4,'0'));
const src=play.toString();
if(!src.includes('const state = debug();')||!src.includes('const debug = () => scene.dbg();'))throw Error('Review contract version');
const run=eval('('+src.replace('const debug = () => scene.dbg();',`
    if(window.trace.paint){
      const until=Date.now()+35000;
      while(engine.gate&&Date.now()<until){
        engine.paint(performance.now());
        await new Promise(r=>setTimeout(r,30));
      }
      if(engine.gate)throw Error("Stuck gate");
    }
    const debug = () => scene.dbg();`)
   .replace('scene.draw(engine.g);','if(window.trace.paint)engine.paint(performance.now());else scene.draw(engine.g);')
   .replace('const state = debug();',`const state = debug();
      const trace=window.trace;
      if(state.steps!==trace.step||c.lives!==trace.life){
        const row=[frames,c.progress,c.lives,state.map,state.a,state.from,state.d,state.left,state.fruit[target]];
        if(c.lives<trace.life){
          trace.hits.push([...trace.path,row]);
          if(trace.paint){
            engine.paint(performance.now());
            trace.shots.push(engine.g.canvas.toDataURL('image/jpeg',.89).split(',')[1]);
          }
        }
        trace.path.push(row);
        if(trace.path.length>12)trace.path.shift();
        trace.life=c.lives;trace.step=state.steps;
      }`)+')');
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:393,height:750},serviceWorkers:'block'});
  if(process.env.BASE_HTML)await p.route(process.env.QUEST_URL,r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;Object.assign(q.save(),{gender:'boy',stage:2,muted:true});
   q.closeAll();q.play('carriles');cancelAnimationFrame(q.engine.raf);q.unlockAll();
   const bank=q.session().pool();
   window.packs={normal:bank.slice(0,100),text:bank.filter(w=>!w.emoji).slice(0,25)};
  });
  for(const mazeRoute of routes){
   await p.evaluate(paint=>window.trace={paint,hits:[],path:[],shots:[]},!!process.env.PAINT);
   const spec={id:'comecocos',level:7,test:'B',pack:'text',mazeRoute};
   const result=await p.evaluate(run,spec);
   const {hits,shots}=await p.evaluate(()=>trace);
   shots.forEach((s,i)=>fs.writeFileSync(root+'/'+mazeRoute+'-'+i+'.jpg',Buffer.from(s,'base64')));
   console.log(JSON.stringify({...spec,...result,hits}));
   if(!result.pass)process.exitCode=1;
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
