// Diagnostic only. Reuse the actual game-contract player, including all assertions.
// Observe question times and heart losses without altering the contract.
const {play,roster}=require('../../qa/game-contract.cjs'),{chromium}=require('playwright');
const driver=process.env.DIRECT?require('./miss.cjs')(play):play;
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:process.env.VIEW==='l'?{width:741,height:323}:{width:393,height:750},serviceWorkers:'block'});
  p.on('pageerror',e=>console.error(e.message));
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;q.closeAll();
   Object.assign(q.save(),{gender:'boy',stage:2,muted:true});
   q.play('carriles');cancelAnimationFrame(q.engine.raf);q.unlockAll();
   window.packs={normal:q.session().pool().slice(0,100)};
   window.sessionPrototype=Object.getPrototypeOf(q.session());
   const proto=sessionPrototype;
   const measure=(s)=>+s.t.toFixed(2);
   for(const k of ['round','answer','tick']){
    const f=proto[k];proto[k]=function(...args){
     const m=window.metrics;
     if(m){
      if(k==='round')m.rounds.push(measure(this));
      if(k==='answer')m.answers.push(measure(this));
      if(k==='tick'&&this.lives<m.lives)m.losses.push(measure(this));
      m.lives=this.lives;
     }
     return f.apply(this,args);
    };
   }
  });
  const ids=process.argv.length>2?process.argv.slice(2):roster;
  const levels=(process.env.LEVELS||'1,2,3,4,5,6,7,8,9,10').split(',').map(Number);
  for(const id of ids)for(const level of levels)for(let attempt=1;attempt<=Number(process.env.REPEAT||1);attempt++){
   for(const test of (process.env.RECOVER?['recover']:['A'])){
    await p.evaluate(()=>window.metrics={rounds:[],answers:[],losses:[]});
    const r=await p.evaluate(driver,{id,level,test,pack:'normal'}).catch(e=>({error:e.message.slice(0,190)}));
    const m=await p.evaluate(()=>metrics);
    console.log(JSON.stringify({id,level,test,attempt,ended:r.ended,win:r.win,progress:r.progress,wrong:r.wrong,penalties:r.penalties,ok:!!r.pass,seconds:r.seconds,qpm:r.qpm,free:r.longestPlay,...m,error:r.error}));
    if(!r.pass)process.exitCode=1;
   }
  }
 }finally{await b.close()}
})();
