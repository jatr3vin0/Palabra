// The storage inspector must observe the player before any automatic
// repairs, even if a navigation on this origin normally starts the game.
const K = require("../test-4/kit.cjs");
async function trial(i) {
  const x = await K.phone(K.site("rawread"+i), { serviceWorkers:"allow" });
  try {
    const p = await K.open(x);
    await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==="activated");
    await p.evaluate(async()=>{
      const save=__quest.save();
      save.gender="girl";save.coins=123;
      await __quest.copyNow();
      localStorage.removeItem("palabra.quest.headroom");
    });
    await p.close();
    // A second launch between close and inspection replenishes this
    // reserve. Reading the stored state should leave it missing.
    for (const offline of [false,true]) {
      x.site.offline=offline;
      const reader=await K.bare(x);
      const state=await reader.evaluate(()=>({
        url:location.pathname,
        app:!!document.querySelector("script[src],#root") || !!window.__quest,
        reserve:localStorage.getItem("palabra.quest.headroom")!==null,
      }));
      const raw=await reader.evaluate(K.dump);
      const coins=K.account(raw,1)?.coins;
      const ok=!state.app && !state.reserve && coins===123;
      console.log(ok?"ok":"BAD",i,offline?"offline":"online",JSON.stringify({...state,coins}));
      if(!ok)process.exitCode=1;
      await reader.close();
    }
    // The next real launch still has only the worker for connectivity.
    const next=await K.open(x);
    const restored=await next.evaluate(()=>!!navigator.serviceWorker.controller && __quest.save().coins===123);
    console.log(restored?"ok":"BAD",i,"offline launch still uses the installed game");
    if(!restored)process.exitCode=1;
  } finally { await x.close(); }
}
(async()=>{
  await K.serve();
  try { for(let i=0;i<+(process.env.REPEAT||1);i++)await trial(i); }
  finally { await K.stop(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
