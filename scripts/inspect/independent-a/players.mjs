// Four real profiles. Dismiss the chooser between the tap and the animal's delayed voice callback.
import { createRequire } from "node:module"; const { chromium, webkit } = createRequire(import.meta.url)("playwright"); // (require also finds a browser tool that is installed for the whole computer)
import { fault } from "./errors.mjs";
const url=process.env.QUEST_URL||"http://127.0.0.1:8217/";
for(const name of (process.env.ENGINES||"chromium,webkit").split(",")){
  const b=await ({chromium,webkit})[name].launch();
  try {
    for(let i=0;i<+(process.env.REPEAT||1);i++){
      const p=await b.newPage({serviceWorkers:"block",hasTouch:true,viewport:i%2?{width:844,height:390}:{width:i===2?320:360,height:610}});
      p.setDefaultTimeout(15000);
      const errors=[];
      p.on("pageerror",e=>fault(e.message)&&errors.push(e.message));
      const check=(ok,label,detail)=>{console.log(ok?"ok":"BAD",name,i,label,JSON.stringify(detail));if(!ok)process.exitCode=1;};
      await p.goto(new URL("/favicon.png",url).href);
      await p.evaluate(()=>{
        localStorage["familia.asked"]="1";localStorage["familia.who"]="1";
        for(const id of [1,2,3,4,5,6])localStorage[(id>1?"p"+id+":":"")+"palabra.quest.save.v1"]=JSON.stringify({
          gender:id%2?"girl":"boy",route:0,coins:id*123,plays:{},stars:{},last:{},gear:{belt:id},stage:1
        });
      });
      await p.goto(url);
      const ready=async()=>{
        await p.waitForFunction(()=>window.__quest?.hasClip("gato"));
        await p.evaluate(()=>{__quest.hub();__quest.closeAll()});
        await p.waitForSelector("[data-who]");
      };
      await ready();
      await p.route("**/*.mp3*",async r=>{await new Promise(done=>setTimeout(done,650));await r.continue().catch(()=>{});});
      await p.locator("[data-who]").tap();
      await p.waitForSelector('[data-player="2"]');
      check(await p.locator("[data-player]").count()===6&&!await p.locator('[data-player="new"]').count(),"six profiles fill the chooser",6);
      await p.evaluate(()=>document.fonts.ready.then(()=>true));
      const clipped=await p.locator("[data-player] [data-sign], [data-player] .truncate").evaluateAll(tags=>
        tags.length===6 ? tags.filter(t=>t.scrollWidth>t.clientWidth+1 || t.getBoundingClientRect().right>t.closest("button").getBoundingClientRect().right).map(t=>t.textContent):["missing names"]);
      check(!clipped.length,"all animal names fit",clipped);
      if(process.env.SNAP)await p.screenshot({path:process.env.SNAP+"/"+name+"-players-"+i+".jpg"});
      await p.evaluate(()=>{
        document.querySelector('[data-player="2"]').click();
        document.querySelector('[data-players] [data-close]').click();
      });
      await p.waitForTimeout(1450+i*70);
      const owner=await p.evaluate(()=>localStorage["familia.who"]);
      check(owner==="1","dismissed choice cannot switch later",owner);
      await ready();
      await p.locator("[data-who]").tap();
      await p.locator('[data-player="4"]').tap();
      await p.waitForFunction(()=>localStorage["familia.who"]==="4" && window.__quest?.save().gear.belt===4);
      const state=await p.evaluate(()=>[__quest.save().coins,JSON.parse(localStorage["palabra.quest.save.v1"]).gear.belt]);
      check(state[0]>=492&&state[1]===1&&!errors.length,"subsequent choice loads its own gear and coins",{state,errors});
      await p.close();
    }
  }finally{await b.close();}
}
