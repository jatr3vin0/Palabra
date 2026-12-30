// Two tabs share real IndexedDB. Only the writer gets quota and transaction
// faults. The chooser is the ordinary production build on the same origin.
import { createRequire } from "node:module";
const { chromium, webkit } = createRequire(import.meta.url)("playwright");
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { pendingEvents } from "./pending.mjs";
import { fault } from "./errors.mjs";
const tmp = mkdtempSync(join(tmpdir(), "pal-handoff-"));
const entry = join(tmp, "fixture.ts"), script = join(tmp, "storage.js");
const app = process.env.QUEST_URL || "http://127.0.0.1:8217/";
const url = new URL("/writer", app).href;
writeFileSync(entry, ["keep", "box", "players"].map(n =>
  `import * as ${n} from ${JSON.stringify(resolve("src/quest/", n+".ts"))}; window.${n}=${n};`).join("\n"));
async function writer(ctx) {
  const p = await ctx.newPage();
  await p.goto(url);
  await p.addScriptTag({path:script});
  await p.evaluate(async () => {
    const orig = Storage.prototype.setItem;
    window.key = "palabra.quest.save.v1";
    window.day = "palabra.quest.engage.v1";
    window.raw = (coins,belt=1) => ({gender:"girl",stars:{},plays:{},last:{},stage:1,route:0,coins,gear:{belt}});
    Storage.prototype.setItem = function(k,v) {
      if (!window.room && k.endsWith(key)) throw new DOMException("full","QuotaExceededError");
      return orig.call(this,k,v);
    };
    await keep.recover();
    window.balance = () => JSON.parse(box.look(players.key(key)))?.coins;
    window.pauseWrites = () => {
      const open = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function(n, mode, ...args) {
        if (mode==="readwrite") throw new DOMException("full","QuotaExceededError");
        return open.call(this,n,mode,...args);
      };
    };
  });
  return p;
}
try {
  execFileSync("bun", ["build",entry,"--format=iife","--outfile",script]);
  for (const name of (process.env.ENGINES || "chromium,webkit").split(",")) {
    const browser = await ({chromium,webkit})[name].launch();
    try {
      for(let i=0;i<+(process.env.REPEAT||1);i++){
        const fresh = async () => {
          const ctx = await browser.newContext({serviceWorkers:"block",hasTouch:true,
            viewport:i%2?{width:844,height:390}:{width:360,height:640}});
          if(i===1)await ctx.addInitScript(()=>{window.BroadcastChannel=undefined;});
          await ctx.route(url,r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Disposable writer</title>"}));
          return ctx;
        };
        const check = (ok,label,actual) => {
          console.log(ok?"ok":"BAD",name,i,label,JSON.stringify(actual));
          if(!ok)process.exitCode=1;
        };
        await pendingEvents(fresh,writer,check);
        const ctx = await fresh();
        const a = await writer(ctx);
        await a.evaluate(async()=>{
          keep.put(key,raw(217)); await box.settled();
          players.become(2,false); keep.begin();
          keep.put(key,raw(70,2)); await box.settled();
          localStorage.setItem("familia.who","1");
        });
        const p = await ctx.newPage(), errors=[];
        p.setDefaultTimeout(15000);
        p.on("pageerror",e=>fault(e.message)&&errors.push(e.message));
        await p.goto(app);
        const two = p.locator('[data-player="2"]');
        await two.waitFor();
        const other = await writer(ctx);
        await a.evaluate(async()=>{keep.put(key,raw(15,3));await box.settled();});
        await p.waitForTimeout(40+i*47);
        if(process.env.SNAP)await p.screenshot({path:join(process.env.SNAP,name+"-picker-"+i+".jpg")});
        await two.tap();
        await p.waitForFunction(()=>window.__quest?.save().gender);
        const picked = await p.evaluate(()=>[__quest.save().gear.belt,__quest.save().coins]);
        check(picked[0]===3 && picked[1]===15 && !errors.length,
          "picker sees a sibling's new purchase",{picked,errors});
        const attempted = await other.evaluate(async()=>{
          players.become(2,false);keep.begin();
          const accepted=keep.put(key,raw(71,2));await box.settled();return accepted;
        });
        const reopened = await writer(ctx);
        const results = await reopened.evaluate(()=>[balance(),JSON.parse(box.look(key)).coins]);
        check(!attempted && results[0]===15 && results[1]===217,
          "late switch cannot spend an outdated balance",{attempted,results});
        if(process.env.SNAP){
          await p.bringToFront();
          await p.evaluate(()=>{__quest.hub();__quest.closeAll();});
          await p.waitForSelector("[data-who]");
          // WebKit can paint the controls while the map's tab is still
          // in the background. Capture the first actual painted scene.
          await p.waitForFunction(()=>{
            const canvas=[...document.querySelectorAll("canvas")].sort((a,b)=>b.width*b.height-a.width*a.height)[0];
            if(!canvas?.width || !canvas.height)return false;
            const row=canvas.getContext("2d").getImageData(0,Math.floor(canvas.height/2),canvas.width,1);
            return new Set(new Uint32Array(row.data.buffer)).size>12;
          });
          await p.screenshot({path:join(process.env.SNAP,name+"-reloaded-"+i+".jpg")});
        }
        await ctx.close();
        // Switching while the daily copy is reading an older child's
        // backup must not put the displaced archive in the new slot.
        const backup = await fresh(), copying = await writer(backup);
        const archive = await copying.evaluate(async()=>{
          keep.put(key,raw(217));await box.settled();
          await box.tx("readwrite",o=>o.put({kid:"former",at:Date.now()-86400000,keys:{[key]:JSON.stringify(raw(913))}},"-|last"));
          const saving = keep.copyNow();
          players.become(2,false); keep.begin();
          await saving;
          const wrong = (await keep.copies()).map(c=>c.coins);
          const best = [box.look("familia.best1"),box.look("familia.best2")];
          players.become(1,false); keep.begin();
          const right = (await keep.copies()).map(c=>c.coins);
          return {wrong,right,best};
        });
        check(!archive.wrong.length && archive.right.includes(913) && archive.right.includes(217) &&
          archive.best[0] && !archive.best[1],"backup stays with original player while switching",archive);
        await backup.close();
        // A new window can arrive after the claim but before the storage
        // retry. Release the actual timer callback after its read.
        for(const batch of [false,true]){
          const x = await fresh();
          const w = await writer(x);
          await w.evaluate(async batch=>{
            keep.put(key,raw(70));await box.settled();
            const start=window.setTimeout, tx=IDBDatabase.prototype.transaction;
            let retry;
            window.setTimeout=(f,ms,...args)=>{
              if(ms===4000) { retry=f; return 0; }
              return start(f,ms,...args);
            };
            pauseWrites();
            if(batch){
              const orig=Storage.prototype.setItem;
              Storage.prototype.setItem=function(k,v){
                if(k.startsWith("familia.both"))throw new DOMException("full","QuotaExceededError");
                return orig.call(this,k,v);
              };
              keep.atomic(()=>{keep.put(key,raw(15));keep.put(day,{v:1,days:6,words:{}});});
            }else keep.put(key,raw(15));
            await box.settled();
            window.setTimeout=start;
            IDBDatabase.prototype.transaction=tx;
            window.resume=async()=>{retry();await box.settled();};
          },batch);
          const stale=await writer(x);
          const initial=await stale.evaluate(()=>balance());
          await w.evaluate(()=>resume());
          const primary=await w.evaluate(async()=>JSON.parse(await box.tx("readonly",o=>o.get("over|"+key))).coins);
          const accepted=await stale.evaluate(async()=>{
            const a=keep.put(key,raw(71));await box.settled();return a;
          });
          const r=await writer(x), coins=await r.evaluate(()=>balance());
          check(initial===70 && primary===15 && !accepted && coins===15,
            "reader between claim and "+(batch?"group":"single")+" retry",{initial,primary,accepted,coins});
          await x.close();
        }
        for(const change of ["next reward","later edit","newer player data"]){
          const x = await fresh();
          const w = await writer(x);
          const note = await w.evaluate(async change=>{
            keep.put(key,raw(70));await box.settled();
            pauseWrites();
            const reward=(coins,days)=>keep.atomic(()=>{
              keep.put(key,raw(coins));keep.put(day,{v:1,days,words:{}});
            });
            reward(15,8);
            if(change==="next reward")reward(9,9);
            if(change==="later edit")keep.put(day,{v:1,days:10,words:{}});
            await box.settled();
            if(change==="newer player data")localStorage.setItem(day,JSON.stringify({v:1,days:14,words:{}}));
            return !!localStorage.getItem("familia.both1");
          },change);
          await w.close();
          const r=await writer(x);
          const saved=await r.evaluate(async()=>{
            await box.settled();
            return [balance(),JSON.parse(box.look(day))?.days,localStorage.getItem("familia.both1")];
          });
          const expected={"next reward":[9,9,null],"later edit":[15,10,null],"newer player data":[70,14,null]};
          check(note && JSON.stringify(saved)===JSON.stringify(expected[change]),"pending event with "+change,{note,saved});
          await x.close();
        }
      }
    } finally { await browser.close(); }
  }
} finally { rmSync(tmp,{recursive:true,force:true}); }
