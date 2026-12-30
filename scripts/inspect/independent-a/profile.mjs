// Comparative diagnostics only. Timings are machine/load dependent.
import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
import { fault } from "./errors.mjs";
const browser=await chromium.launch();
try {
  const p=await browser.newPage({viewport:{width:393,height:750},serviceWorkers:"block"});
  const c=await p.context().newCDPSession(p);
  let count=0;
  const errors=[];
  p.on("request",()=>count++);p.on("pageerror",e=>fault(e.message)&&errors.push(e.message));
  await p.addInitScript(()=>{
    let seed=74;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const times=window.frameTimes=[];
    let last=0;
    requestAnimationFrame(function tick(t){if(last)times.push(t-last);last=t;requestAnimationFrame(tick);});
  });
  await p.goto(process.env.QUEST_URL||"http://127.0.0.1:8217/");
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.fresh(1);__quest.hub();__quest.closeAll()});
  let saved=[];
  for(let i=0;i<12;i++){
    await p.evaluate(()=>__quest.engage("practice","3"));
    await p.waitForTimeout(230);
    await p.evaluate(()=>{__quest.closeAll();__quest.play("conecta")});
    await p.waitForFunction(()=>__quest.ready());
    await p.evaluate(()=>{
      window.dispatchEvent(new Event("blur"));
      __quest.engage("card","casa");__quest.hub();__quest.closeAll();
    });
    await p.waitForTimeout(220);
    saved.push(await p.evaluate(async()=>{const t=performance.now();await __quest.copyNow();return performance.now()-t;}));
    if(i%4===3){
      await c.send("HeapProfiler.collectGarbage");
      const m=await c.send("Memory.getDOMCounters"), heap=await c.send("Runtime.getHeapUsage");
      const data=await p.evaluate(()=>{
        const a=window.frameTimes.splice(0).sort((a,b)=>a-b);
        return {frames:a.length,frameP95:Math.round(a[Math.floor(a.length*.95)]),worst:Math.round(a.at(-1)),chars:JSON.stringify(localStorage).length};
      });
      console.log(JSON.stringify({cycles:i+1,heapMB:+(heap.usedSize/1e6).toFixed(1),...m,...data,requests:count,copyMs:saved.map(Math.round)})); saved=[];count=0;
    }
  }
  if(errors.length)throw Error(errors.join("\n"));
} finally {await browser.close();}
