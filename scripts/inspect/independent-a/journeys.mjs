// Exercise the built app and its normal listeners. Instrument calls without replacing their behavior.
import { createRequire } from "node:module"; const { chromium, webkit } = createRequire(import.meta.url)("playwright"); // (require also finds a browser tool that is installed for the whole computer)
import { execFileSync } from "node:child_process";
import { fault } from "./errors.mjs";
const url = process.env.QUEST_URL || "http://127.0.0.1:8217/";
const seed = +process.env.SEED || 47;
const sessions = Number(execFileSync("bun", ["-e", `import {seeded} from "./src/quest/engage/state";let i=0;while(seeded("golden|2027-03-03|"+(++i))()>=1/40){}console.log(i-1)`]));
for (const name of (process.env.ENGINES || "chromium,webkit").split(",")) {
  const b = await ({chromium,webkit})[name].launch();
  try {
    for (let n=0;n<+(process.env.REPEAT||1);n++) {
      const portrait = n%2===0 ? {width:360,height:640} : {width:320,height:525};
      const wide = {width: n%2 ? 1000:741,height:323};
      const page = await b.newPage({viewport: name==="webkit"?wide:portrait,hasTouch:true,serviceWorkers:"block"});
      page.setDefaultTimeout(28000);
      const errors=[];
      page.on("pageerror", e=>fault(e.message)&&errors.push(e.message));
      const check = (ok, msg, details) => {
        console.log(ok?"ok":"BAD", name,n,msg,JSON.stringify(details));
        if (!ok) process.exitCode=1;
      };
      await page.clock.setFixedTime(new Date("2027-03-03T16:00:00Z"));
      await page.addInitScript(seed=>{
        window.__palabraQA=true;
        Math.random=()=> ((seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      }, seed+n);
      await page.goto(new URL("/favicon.png",url).href);
      await page.evaluate(sessions=>{
        localStorage["palabra.quest.save.v1"]=JSON.stringify({gender:"boy",route:0,coins:70,stars:{},plays:{},last:{},stage:1});
        localStorage["palabra.quest.engage.v1"]=JSON.stringify({v:1,days:4,sessions,lastDay:"2027-03-02",words:{}});
      },sessions);
      await page.goto(url);
      await page.waitForFunction(()=>window.__quest?.hasClip("¡Hora dorada!"));
      await page.evaluate(()=>{
        const q=__quest; q.closeAll(); q.hub();
        window.__palabraSpeak=[];
        q.closeAll(); q.play("conecta"); q.hub(); q.closeAll(); q.engage("practice","3");
      });
      await page.waitForTimeout(850);
      const first=await page.evaluate(()=>(window.__palabraSpeak||[]).map(x=>x.text));
      check(!first.some(s=>/Hora dorada|Qué bueno verte/.test(s)), "departed reward never interrupts lesson", first);
      await page.evaluate(()=>{
        const q=__quest; q.closeAll(); q.play("conecta");
        const e=q.engine, sc=q.scene();
        window.calls=[];
        const dir=sc.dir?.bind(sc);
        sc.dir=d=>{calls.push(d);dir?.(d);};
        window.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft"}));
        window.dispatchEvent(new KeyboardEvent("keyup",{key:"ArrowLeft"}));
      });
      check(await page.evaluate(()=>!calls.length),"loading cover blocks keys",await page.evaluate(()=>calls));
      await page.waitForFunction(()=>__quest.ready());
      await page.keyboard.press("ArrowRight");
      check(await page.evaluate(()=>calls.includes("right")),"key works after load",await page.evaluate(()=>calls));
      await page.locator("#pal-help").tap();
      await page.waitForSelector("[data-help]");
      await page.evaluate(()=>calls.length=0);
      await page.keyboard.down("ArrowLeft");
      const help=await page.evaluate(()=>({calls,held:__quest.engine.held("left")}));
      check(!help.calls.length&&!help.held,"help blocks gameplay",help);
      await page.keyboard.up("ArrowLeft");
      await page.setViewportSize(name==="webkit"?portrait:wide);
      await page.evaluate(()=>{window.dispatchEvent(new Event("blur"));__quest.hub();__quest.closeAll();});
      // Start a new activity and leave before the delayed reward announcement.
      await page.evaluate(()=>{window.__palabraSpeak=[];__quest.engage("practice","3");});
      await page.waitForTimeout(760);
      const logs=await page.evaluate(()=>(window.__palabraSpeak||[]).map(x=>x.text));
      check(!logs.some(s=>/Hora dorada|Qué bueno verte/.test(s)),"no old voice over lesson",logs);
      check(errors.length===0,"no runtime errors",errors);
      await page.close();
    }
  } finally {await b.close();}
}
