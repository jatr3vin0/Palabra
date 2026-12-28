// Drive a real wrong move through each game's D controller, including sequence and pair boards.
const {webkit}=require("playwright");
const {roster,play}=require("./game-contract.cjs");
const fs=require("node:fs");
const dir=process.env.SHOTS || "/tmp/solutions";
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const browser=await require("./browser.cjs").launch();
  try{
    const page=await browser.newPage({hasTouch:true,serviceWorkers:"block"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(()=>{window.__palabraQA=true});
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8169/");
    await page.waitForFunction(()=>window.__quest);
    await page.evaluate(()=>{
      const q=window.__quest;
      Object.assign(q.save(),{gender:"boy",stage:2});
      q.closeAll();
      q.play("carriles");
      cancelAnimationFrame(q.engine.raf);
      q.unlockAll();
      window.packs={normal:q.session().pool().filter(w=>w.emoji).slice(0,100)};
    });
    const ids=process.argv.slice(2);
    for(const wide of [false,true]) for(const id of ids.length?ids:roster){
      if(process.env.VIEW && process.env.VIEW!==(wide?"l":"p")) continue;
      const size=wide?{width:741,height:323}:{width:393,height:750};
      await page.setViewportSize(size);
      await page.waitForTimeout(110);
      try{
        const {expected,penalties}=await page.evaluate(play,{id,level:1,pack:"normal",test:"D",captureMiss:true});
        if(!expected||!penalties) throw Error("miss not reached");
        await page.waitForFunction(w=>document.querySelector("[data-solution]")?.dataset.solution===w,expected,{polling:50,timeout:10000});
        await page.waitForTimeout(490);
        await page.waitForFunction(()=>getComputedStyle(document.querySelector("[data-solution]>div")).opacity==="1",null,{polling:50,timeout:3000});
        const check=await page.evaluate(expected=>{
          const card=document.querySelector("[data-solution]>div"),rect=card.getBoundingClientRect();
          const label=card.querySelector("[data-fit]");
          const art=card.querySelector("[role=img]");
          if(!art || art.clientWidth<115 || rect.x<0 || rect.y<0 || rect.right>innerWidth || rect.bottom>innerHeight || label.scrollWidth>label.clientWidth+1 || label.textContent!==expected) throw Error("Incomplete solution "+expected);
          if(!window.__palabraSpeak?.slice(-5).some(s=>s.text===expected && s.clip)) throw Error("No matching voice call "+expected);
          return art.clientWidth;
        },expected);
        await page.screenshot({path:dir+"/"+(wide?"l":"p")+id+".jpg",quality:85});
        await page.evaluate(()=>{
          const c=window.__quest.session();
          c.advanceCorrection(10);
          if(c.correcting) throw Error("Correction stuck");
        });
        console.log(id,wide?"l":"p",expected,check);
      }catch(e){console.error(id,wide,e.message.slice(0,260));process.exitCode=1;}
    }
    if(errors.length) throw Error(errors.slice(0,4).join("\n"));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
