// Isolate the one-recording case with one of the two actual starter recordings.
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME|| (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined)});
 const rows=[];
 try{
  for(const wide of [false,true]){
    const p=await browser.newPage({viewport:wide?{width:741,height:323}:{width:393,height:750},isMobile:true,hasTouch:true});
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8218/");
    await p.waitForFunction(()=>window.__quest);await p.waitForTimeout(1200);
    for(const level of [1,5,10]){
      const r=await p.evaluate(({wide,level})=>{
        const q=__quest;q.closeAll();q.fresh(0);
        Object.assign(q.save(),{route:2,basics:1});
        q.launch("frases",undefined,undefined,level);
        const source=q.pack(),line=source.sentences[0],pack=new source.constructor(source.room,line.parts,[],[line]);
        q.closeAll();
        for(const w of pack.words)q.study(w.id);
        q.launch("frases",pack.words,undefined,level,true,true,pack);
        const c=q.session(),s=c.scene,g=q.engine.g;
        const targets=[];let last=-1,minWagons=99;
        for(let i=0;i<60*220&&!c.over;i++){
          c.tick(1/60);s.update(1/60);c.fx.update(1/60);
          if(last!==c.correct && s.dbg().wait<=0 && s.dbg().age>.1){
            targets.push(c.cur.es);last=c.correct;
            minWagons=Math.min(minWagons,s.dbg().tiles.length);
            g.save();g.resetTransform();s.draw(g);g.restore();
          }
          if(i%6===0){if(s.listening?.())s.resume?.();s.solve()}
        }
        return {wide,level,goal:c.goal,right:c.correct,wrong:c.wrong,outside:pack.outside.length,minWagons,targets};
      },{wide,level});
      rows.push(r);console.log(wide,level,r.goal,r.right,r.wrong,r.minWagons,new Set(r.targets).size);
    }
    await p.close();
  }
  fs.writeFileSync(process.env.LEARNING_OUTPUT+"cargo.json",JSON.stringify(rows)+"\n");
  assert(rows.every(r=>!r.outside && !r.wrong && r.right===r.goal && r.minWagons>=3 && new Set(r.targets).size>1));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
