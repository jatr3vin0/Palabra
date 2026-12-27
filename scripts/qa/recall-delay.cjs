// Exercise the shared engine independently of collisions, including a final heart.
const {chromium}=require("playwright");
const {roster}=require("./game-contract.cjs");
const assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({serviceWorkers:"block"});
  await page.goto(process.env.QUEST_URL||"http://127.0.0.1:8169/");
  await page.waitForFunction(()=>window.__quest);
  const rows=await page.evaluate(ids=>{
   const q=window.__quest;
   q.closeAll();q.save().gender="boy";q.play("carriles");cancelAnimationFrame(q.engine.raf);
   q.unlockAll();
   const proto=Object.getPrototypeOf(q.session());
   const bank=q.session().pool().filter(w=>w.emoji).slice(0,100);
   return ids.map(id=>{
    if(id==="aventura")q.pickLevel(0,0,bank);else q.play(id,bank);
    const c=q.session();
    const pick=()=>proto.round.call(c,3,{speak:false,from:bank}).target;
    const w=pick();
    const loss=()=>proto.answer.call(c,false,300,450,w,false,3);
    loss();
    if(!c.correcting)throw Error("Missing correction "+id);
    c.advanceCorrection(.4);
    c.advanceCorrection(10);
    const seq=[];
    for(let i=0;i<3;i++){
     const a=pick();
     seq.push(a.id);
     proto.answer.call(c,true,360,450,a,false,3);
    }
    c.lives=1;c.shield=0;c.revive=0;
    loss();
    return {id,seq,w:w.id,final:c.correcting && c.over && c.endWin===false};
   });
  },roster);
  for(const entry of rows)assert(entry.final && entry.seq.indexOf(entry.w)===2,JSON.stringify(entry));
  console.log(rows.length,"delayed returns and last-heart corrections");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
