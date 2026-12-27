// Simulate pagehide while a real request is still pending, followed by a page-cache return.
const assert = require("node:assert/strict");
const {webkit,chromium} = require("playwright");
async function test(browser) {
  const b=await browser.launch();
  try{
    const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:741,height:323},serviceWorkers:"block"});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.addInitScript(()=>{
      const fetch=window.fetch.bind(window);
      window.loads=[];
      window.fetch=function(url,init){
        if(String(url).includes("/music/")) loads.push(init?.signal);
        return fetch(url,init);
      };
    });
    await p.route("**/music/*.mp3",async route=>{
      await new Promise(resolve=>setTimeout(resolve,1200));
      await route.continue().catch(()=>{});
    });
    await p.goto(process.env.QUEST_URL);
    await p.waitForFunction(()=>window.__quest);
    await p.touchscreen.tap(5,5);
    await p.evaluate(()=>{__quest.fresh(1);__quest.save().music=true;__quest.hub();__quest.closeAll()});
    await p.waitForFunction(()=>loads.length>0&&!loads.at(-1)?.aborted);
    const hidden=await p.evaluate(()=>{
      const request=loads.at(-1);
      window.dispatchEvent(new Event("pagehide"));
      return {aborted:request?.aborted,count:loads.length};
    });
    assert.equal(hidden.aborted,true);
    await p.waitForTimeout(1650);
    assert.equal(await p.evaluate(()=>__quest.music().name),"");
    await p.evaluate(()=>window.dispatchEvent(new Event("pageshow")));
    await p.waitForFunction(n=>loads.length>n && __quest.music().name,hidden.count);
    assert.deepEqual(errors,[]);
    console.log(browser.name(),"pending request aborted, quiet while hidden, playback returned");
  }finally{await b.close()}
}
(async()=>{await test(webkit);await test(chromium)})();
