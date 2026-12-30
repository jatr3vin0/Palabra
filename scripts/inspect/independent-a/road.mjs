// Enter through the map before any title-screen preload can help. A
// fallback platform level is not proof that the requested road opened.
import {createRequire} from "node:module";
import {join} from "node:path";
import { fault } from "./errors.mjs";
const pw=createRequire(import.meta.url)("playwright");
const url=process.env.QUEST_URL || "http://127.0.0.1:8217/";
for(const engine of (process.env.ENGINES||"chromium,webkit").split(",")){
  const b=await pw[engine].launch();
  try{
    for(let i=0;i<Number(process.env.REPEAT||1);i++){
      for(const [name,failures,timing] of [["cold road",0,true],["three interruptions",3,true],["no timing history",3,false]]){
        const p=await b.newPage({serviceWorkers:"block",hasTouch:true,viewport:i%2?{width:741,height:323}:{width:393,height:750}});
        const requests=[],errors=[];
        p.on("pageerror",e=>fault(e.message)&&errors.push(e.message.slice(0,125)));
        // No measurements are available if earlier assets filled the timing buffer.
        if(!timing)await p.addInitScript(()=>performance.setResourceTimingBufferSize(0));
        await p.route(/\/assets\/road\.gen-.*\.js/,r=>{
          requests.push(new URL(r.request().url()).search || "original");
          return requests.length<=failures?r.fulfill({status:404,body:"gone"}):r.continue();
        });
        await p.goto(url,{waitUntil:"domcontentloaded"});
        await p.waitForFunction(()=>window.__quest);
        const start=Date.now();
        await p.evaluate(()=>{
          const q=__quest;
          Object.assign(q.save(),{gender:"boy",route:1,basics:1});
          q.learn(0);q.learn(1);q.closeAll();q.path(1);
        });
        const opened=await p.waitForFunction(()=>!!window.__path?.run && !!document.querySelector('[data-path="2"]'),null,{timeout:15000}).then(()=>true,()=>false);
        const measured=await p.evaluate(()=>performance.getEntriesByType("resource").filter(r=>r.name.includes("/road.gen-")).length);
        const pass=opened && requests.length===failures+1 && new Set(requests).size===requests.length
          && requests[0]==="original" && !errors.length && (timing||!measured);
        console.log(pass?"ok":"BAD",engine,i,name,JSON.stringify({opened,requests,measured,errors,ms:Date.now()-start}));
        if(!pass)process.exitCode=1;
        if(process.env.SNAP && opened && !timing && i<2){
          await p.waitForTimeout(850);
          await p.screenshot({path:join(process.env.SNAP,engine+"-road-"+i+".jpg")});
        }
        await p.close();
      }
    }
  }finally{await b.close();}
}
