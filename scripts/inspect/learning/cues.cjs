// Reuse a short known bank. Control both previous picture evidence
// and reduced motion. No answer is selected by this scene test.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME|| (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined)});
  try {
    const rows=[];
    for(const [familiar,reduced,painted=false] of [[true,false],[false,false],[true,true],[false,false,true],[false,true,true]]){
      const p=await b.newPage({viewport:{width:393,height:750},deviceScaleFactor:painted?2:1,reducedMotion:reduced?"reduce":"no-preference",hasTouch:true,isMobile:true});
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8218/");
      await p.waitForFunction(()=>window.__quest);
      await p.waitForTimeout(1200);
      await p.evaluate(([familiar,painted])=>{
        const q=__quest;q.fresh(0);q.save().basics=1;
        const words=(painted ? ["toca","abre","barrer","sube","pan","agua"] : ["derecha","izquierda","salta","corre","pan","agua"]).map(es=>q.words.find(w=>w.es===es));
        const bank=q.backpack(words,6);
        for(const w of words){
          if(familiar)bank.practice(w,true,5,"picture");
          bank.missed.add(w.es);
        }
        q.launch("parejas",words,undefined,1,false,false,undefined,bank);
      },[familiar,painted]);
      await p.waitForSelector("[data-meet=recap] [data-match]");
      await p.waitForTimeout(1300);
      const moving=await p.locator("[data-match]:has(canvas)").evaluateAll(ns=>ns.map(n=>n.dataset.match));
      if(familiar&&!reduced)await p.screenshot({path:process.env.LEARNING_OUTPUT+"actions.jpg",quality:79,type:"jpeg"});
      console.log({familiar,reduced,moving});
      assert.equal(moving.length,reduced?0:4);
      if(!reduced){
        assert.deepEqual(moving.slice().sort(),painted?["abre","barrer","sube","toca"]:["corre","derecha","izquierda","salta"]);
        await p.waitForFunction(()=>[...document.querySelectorAll("[data-match] canvas")].every(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(v=>v)));
      }
      if(painted&&!reduced){
        const cards=p.locator("[data-match] canvas");
        const before=await cards.evaluateAll(cs=>cs.map(c=>c.width));
        await p.evaluate(()=>__quest.sharpness(2));
        await p.waitForFunction(widths=>{
          const cs=[...document.querySelectorAll("[data-match] canvas")];
          return cs.length===4&&cs.every((c,i)=>c.width<widths[i]&&c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(v=>v));
        },before);
        const restored=await p.evaluate(()=>{
          __quest.sharpness(0);
          return [...document.querySelectorAll("[data-match] canvas")].filter(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(v=>v)).length;
        });
        assert.equal(restored,4,"Visible actions must stay painted during a resolution change");
        assert.deepEqual(await cards.evaluateAll(cs=>cs.map(c=>c.width)),before);
      }
      rows.push({familiar,reduced,painted,moving});
      await p.close();
    }
    fs.writeFileSync(process.env.LEARNING_OUTPUT+"cues.json",JSON.stringify(rows)+"\n");
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
