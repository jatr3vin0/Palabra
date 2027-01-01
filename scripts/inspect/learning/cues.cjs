// Reuse a short known bank. Control both previous picture evidence
// and reduced motion. No answer is selected by this scene test.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME|| (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined)});
  try {
    // Test exactly the same label-free DOM pictures a child sees, four at
    // once. Capture several beats so a natural hold is not mistaken for a still.
    const gallery=await b.newPage({viewport:{width:375,height:548},hasTouch:true,isMobile:true});
    await gallery.goto(new URL("?acciones=1",process.env.QUEST_URL || "http://127.0.0.1:8218/").href);
    const pictures=gallery.locator("canvas[data-action]");
    await pictures.first().waitFor();
    const seen=new Set();
    for(let page=0;page<5;page++){
      assert.equal(await pictures.count(),4);
      assert.equal(await gallery.locator("[data-tile][aria-expanded=false]").count(),4);
      assert(await gallery.locator("nav").evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight));
      const frames=await pictures.evaluateAll(async nodes=>{
        const samples=nodes.map(()=>new Set());
        for(let i=0;i<8;i++){
          nodes.forEach((n,j)=>samples[j].add(n.toDataURL()));
          await new Promise(r=>setTimeout(r,300));
        }
        return nodes.map((n,j)=>[n.dataset.action,samples[j].size]);
      });
      for(const [name,count] of frames){
        assert(count>1,name+" must move");
        seen.add(name);
      }
      await gallery.locator("[data-tile='0']").tap();
      await gallery.locator("[aria-expanded=true]").waitFor();
      await gallery.locator("[aria-label=Siguiente]").tap();
      await gallery.locator("[aria-expanded=true]").waitFor({state:"hidden"});
    }
    assert.equal(seen.size,20);
    await gallery.close();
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
      assert.equal(moving.length,reduced?0:4);
      if(!reduced)assert.deepEqual(moving.slice().sort(),["corre","derecha","izquierda","salta"]);
      rows.push({familiar,reduced,moving});
      await p.close();
    }
    fs.writeFileSync(process.env.LEARNING_OUTPUT+"cues.json",JSON.stringify(rows)+"\n");
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
