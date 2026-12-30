// Drive the parent controls against disposable browser databases, including
// writes between showing an offer and accepting it. No app reload shortcuts.
import { createRequire } from "node:module";
import { join } from "node:path";
import { fault as real } from "./errors.mjs";
const pw = createRequire(import.meta.url)("playwright");
const url = process.env.QUEST_URL ?? "http://127.0.0.1:8217/";
const save = "palabra.quest.save.v1", words = "palabra.quest.mastery.v1";
const file = (name, coins, route=4) => ({
  name, mimeType:"application/json", buffer:Buffer.from(JSON.stringify({
    palabra:1, keys:{[save]:JSON.stringify({gender:"girl",gear:{belt:2},stars:{},plays:{},last:{},coins,route})}
  }))
});
async function panel(p, broken) {
  await p.goto(url);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(async () => {
    const q=__quest;
    q.fresh(3); q.learn(0); q.hub(); localStorage["familia.pin"]="4711";
  });
  await p.waitForTimeout(700);
  await p.evaluate(async broken=>{
    const q=__quest;
    q.setRoute(3); q.closeAll(); q.hub(); q.save().coins=719; await q.copyNow();
    if (broken) await new Promise((done,fail)=>{
      const db=indexedDB.open("palabra-keep");
      db.onerror=()=>fail(db.error);
      db.onsuccess=()=>{
        const t=db.result.transaction("copies","readwrite");
        const old={...q.save(),coins:{damaged:true}};
        t.objectStore("copies").put({at:Date.now()-86400000,keys:{"palabra.quest.save.v1":JSON.stringify(old)}},"-|2026-01-10");
        t.oncomplete=()=>{db.result.close();done();};t.onabort=()=>fail(t.error);
      };
    });
    q.engage("parent");
  },broken);
  for(const digit of "4711")await p.locator('[data-key="'+digit+'"]').first().tap();
  await p.locator("[data-keep=page]").tap();
}
const state = p=>p.evaluate(k=>({coins:__quest.save().coins,route:__quest.save().route,
  words:Object.keys(JSON.parse(localStorage[k]??"{}")).length}), words);
const archived = (p,coins)=>p.evaluate(([key,coins])=>new Promise((done,fail)=>{
  const r=indexedDB.open("palabra-keep");
  r.onerror=()=>fail(r.error);
  r.onsuccess=()=>{
    const t=r.result.transaction("copies"), records=t.objectStore("copies").getAll();
    t.oncomplete=()=>{
      r.result.close();
      done(records.result.some(c=>JSON.parse(c?.keys?.[key]??"{}").coins===coins));
    };
    t.onabort=()=>fail(t.error);
  };
}),[save,coins]);
async function accept(p) {
  await Promise.all([p.waitForEvent("load"), p.locator("[data-keep=yes]").tap()]);
  await p.waitForFunction(()=>window.__quest);
  return state(p);
}
for(const engine of (process.env.ENGINES || "chromium,webkit").split(",")){
  const b=await pw[engine].launch();
  try{
    for(let i=0;i<Number(process.env.REPEAT||1);i++){
      for(const fault of ["changed","file","damaged"]){
        const p=await b.newPage({hasTouch:true,serviceWorkers:"block",viewport:i%2?{width:844,height:390}:{width:393,height:750}});
        p.setDefaultTimeout(12000);
        const errors=[]; p.on("pageerror",e=>real(e.message)&&errors.push(e.message.slice(0,135)));
        const check=(pass,name,detail)=>{
          const ok=pass && !errors.length;
          console.log(ok?"ok":"BAD",engine,i,name,JSON.stringify({detail,errors})); if(!ok)process.exitCode=1;
        };
        try{
          await panel(p,fault==="damaged");
          if(fault==="damaged"){
            await p.locator("[data-copy]").first().waitFor();
            const list=await p.locator("[data-copy]").allInnerTexts();
            check(list.length===1 && list[0].includes("719"),"damaged archive leaves sound copy available",list);
            continue;
          }
          const copy=p.locator("[data-copy]",{hasText:"719"}).first();
          await copy.waitFor();
          const before=await state(p);
          if(before.coins!==719 || !before.words) throw Error("bad seed "+JSON.stringify(before));
          if(fault==="changed"){
            await copy.locator("button").tap();
            await p.locator("[data-keep=yes]").waitFor();
            await p.evaluate(async()=>{__quest.save().coins=833;await __quest.copyNow();});
            const preview=await p.locator("div[data-own]").innerText();
            if(process.env.SNAP)await p.screenshot({path:join(process.env.SNAP,engine+"-confirm-"+i+".jpg")});
            const after=await accept(p);
            check(preview.includes("719") && after.coins===719 && after.words===before.words && await archived(p,833),
              "restore matches the confirmed snapshot",{before,preview,after});
          }else{
            const picker=p.locator("input[type=file]");
            await p.evaluate(()=>{
              const text=File.prototype.text;
              File.prototype.text=async function(){
                if(this.name==="slow.json")await new Promise(ok=>window.releaseFile=ok);
                const result=await text.call(this);
                if(this.name==="slow.json")window.slowRead=true;
                return result;
              };
            });
            await picker.setInputFiles(file("slow.json",113));
            await p.waitForFunction(()=>window.releaseFile);
            await picker.setInputFiles(file("selected.json",171));
            await p.locator("[data-keep=yes]").waitFor();
            await p.evaluate(()=>window.releaseFile());
            await p.waitForFunction(()=>window.slowRead);
            await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
            const preview=await p.locator("div[data-own]").innerText();
            check(preview.includes("171"),"last selected file wins",preview);
            const after=await accept(p);
            await p.reload(); await p.waitForFunction(()=>window.__quest);
            const again=await state(p);
            check(after.coins===171 && after.route===4 && after.words===0 && again.words===0 && again.coins===171 && await archived(p,719),
              "legacy import never borrows prior words",{before,after,again});
          }
        }catch(e){
          check(false,fault+" interrupted",String(e).slice(0,250));
        }finally{await p.close();}
      }
    }
  }finally{await b.close();}
}
