// Capture movement without a question and test a premature hint tap.
const {chromium} = require("playwright");
const {play, roster} = require("./game-contract.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const shots = process.env.SHOTS;
(async () => {
  const b = await chromium.launch();
  try {
    if (shots) fs.mkdirSync(shots, {recursive:true});
    const page = await b.newPage({viewport:{width:393,height:750}, serviceWorkers:"block"});
    const errors = [];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8169/");
    await page.waitForFunction(()=>window.__quest);
    await page.evaluate(()=>{
      const q=window.__quest;
      q.closeAll();
      q.save().gender="boy";
      q.play("carriles");
      cancelAnimationFrame(q.engine.raf);
      q.unlockAll();
      window.packs={normal:q.session().pool().slice(0,100)};
    });
    for (const id of roster) {
      if (["simon","parejas","conecta","bandejas","ahorcado","adivina","crucigrama","deletrea","frases","bloques","columnas","gemas","pildoras","burbujas","buscaminas","empuja"].includes(id))continue;
      const r=await page.evaluate(play,{id,level:5,pack:"normal",test:"A",captureRun:true});
      assert(r.free>=3, id+" missing arcade interval");
      await page.waitForTimeout(250);
      await page.evaluate(()=>{
        const c=window.__quest.session(),g=c.engine.g;
        c.hintsLeft=1;
        if(c.useHint() || c.hintsLeft!==1) throw Error("Consumed hint between calls");
        g.setTransform(c.engine.scale*c.engine.dpr,0,0,c.engine.scale*c.engine.dpr,0,0);
        c.scene.draw(g);
      });
      if(shots)await page.screenshot({path:shots+"/p"+id+".jpg",quality:85});
      console.log(id,r.free);
    }
    assert.deepEqual(errors,[]);
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
