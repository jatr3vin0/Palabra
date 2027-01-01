// Reuse a short known bank. Control both previous picture evidence
// and reduced motion. No answer is selected by this scene test.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME|| (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined)});
  try {
    const rows=[];
    for(const [familiar,reduced] of [[true,false],[false,false],[true,true]]){
      const p=await b.newPage({viewport:{width:393,height:750},reducedMotion:reduced?"reduce":"no-preference",hasTouch:true,isMobile:true});
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8218/");
      await p.waitForFunction(()=>window.__quest);
      await p.waitForTimeout(1200);
      await p.evaluate(familiar=>{
        const q=__quest;q.fresh(0);q.save().basics=1;
        const words=["derecha","izquierda","salta","corre","pan","agua"].map(es=>q.words.find(w=>w.es===es));
        const bank=q.backpack(words,6);
        for(const w of words){
          if(familiar)bank.practice(w,true,5,"picture");
          bank.missed.add(w.es);
        }
        q.launch("parejas",words,undefined,1,false,false,undefined,bank);
      },familiar);
      await p.waitForSelector("[data-meet=recap] [data-match]");
      await p.waitForTimeout(1300);
      const moving=await p.locator("[data-match]:has(canvas)").evaluateAll(ns=>ns.map(n=>n.dataset.match));
      if(familiar&&!reduced)await p.screenshot({path:process.env.LEARNING_OUTPUT+"actions.jpg",quality:79,type:"jpeg"});
      console.log({familiar,reduced,moving});
      assert.equal(moving.length,familiar&&!reduced?2:0);
      if(familiar&&!reduced)assert.deepEqual(moving.slice().sort(),["corre","salta"]);
      rows.push({familiar,reduced,moving});
      await p.close();
    }
    fs.writeFileSync(process.env.LEARNING_OUTPUT+"cues.json",JSON.stringify(rows)+"\n");
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
