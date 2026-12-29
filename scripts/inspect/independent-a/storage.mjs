// Run production persistence modules in fresh browser realms. No app timers, personal profiles or mock IndexedDB.
import { createRequire } from "node:module"; const { chromium, webkit } = createRequire(import.meta.url)("playwright"); // (require also finds a browser tool that is installed for the whole computer)
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
const tmp = mkdtempSync(join(tmpdir(), "pal-storage-"));
const entry = join(tmp, "fixture.ts"), script = join(tmp, "storage.js");
writeFileSync(entry, ["keep", "box", "players"].map(n =>
  `import * as ${n} from ${JSON.stringify(resolve("src/quest/", n+".ts"))}; window.${n}=${n};`).join("\n"));
try {
  execFileSync("bun", ["build", entry, "--format=iife", "--outfile", script]);
  for (const name of (process.env.ENGINES || "chromium,webkit").split(",")) {
    const b = await ({ chromium, webkit })[name].launch();
    try {
      for (let i = 0; i < +(process.env.REPEAT || 1); i++) {
        const ctx = await b.newContext({serviceWorkers:"block"});
        const url = new URL("/fixture", process.env.QUEST_URL || "http://127.0.0.1:8217").href;
        await ctx.route(url, r => r.fulfill({contentType:"text/html",body:"<!doctype html><title>Disposable storage</title>"}));
        const open = async () => {
          const p = await ctx.newPage();
          await p.goto(url);
          await p.addScriptTag({path:script});
          await p.evaluate(async () => {
            const orig = Storage.prototype.setItem;
            window.key = "palabra.quest.save.v1";
            window.raw = coins => ({gender:"girl", stars:{}, plays:{}, last:{}, coins, gear:{belt:1}});
            Storage.prototype.setItem = function(k,v) {
              if (k === key) throw new DOMException("full","QuotaExceededError");
              return orig.call(this,k,v);
            };
            await keep.recover();
            window.coins = () => JSON.parse(box.look(key) || "null")?.coins;
          });
          return p;
        };
        const check = (ok, label, actual) => {
          console.log(ok ? "ok" : "BAD", name, i, label, JSON.stringify(actual));
          if (!ok) process.exitCode=1;
        };
        const a = await open();
        await a.evaluate(async () => { keep.put(key,raw(70)); await box.settled(); });
        const stale = await open();
        check(await stale.evaluate(() => coins()===70), "initial overflow",70);
        await a.evaluate(async () => { keep.put(key,raw(15)); await box.settled(); });
        await stale.waitForTimeout(40+i*37);
        const accepted = await stale.evaluate(async () => {
          const yes = keep.put(key,raw(71)); await box.settled(); return yes;
        });
        const p = await open();
        const reopened = await p.evaluate(() => coins());
        check(!accepted && reopened===15,"second write by same owner survives stale tab",{accepted,reopened});
        await stale.close(); await a.close();
        const imported = await p.evaluate(async () => {
          const result=[];
          for(const v of [[],{}, "not a save", {coins:{}}, {stars:[]}, {route:"none"}, raw(17)]) {
            const f = new Blob([JSON.stringify({palabra:1, at:Date.now(), keys:{[key]:JSON.stringify(v)}})]);
            result.push(Boolean(await keep.readFile(f)));
          }
          return result;
        });
        check(imported.join()==="false,false,false,false,false,false,true","reject empty and malformed imports, accept old save",imported);
        const before = await p.evaluate(() => coins());
        const after = await p.evaluate(async () => {
          try { keep.atomic(()=>{keep.put(key,raw(0));throw Error("interrupted reward");}); } catch {}
          await box.settled(); return coins();
        });
        check(before===after,"exception cannot commit half a reward",{before,after});
        // The next challenge spends down to zero. Do not let an earlier
        // failed assertion supply the expected result accidentally.
        if(before!==after) await p.evaluate(async original=>{
          keep.put(key,raw(original));await box.settled();
        },before);
        const stats = await p.evaluate(async () => {
          const active = new Set(), start = window.setTimeout, clear = window.clearTimeout;
          window.setTimeout = (fn,ms,...args) => { const t=start(fn,ms,...args); if(ms>1000) active.add(t); return t; };
          window.clearTimeout = t => {active.delete(t); clear(t);};
          const times=[];
          for(let j=0;j<60;j++){
            const t=performance.now();
            await box.tx("readonly",o=>o.get("over|"+key));
            times.push(performance.now()-t);
          }
          return {pending:active.size,p95ms:times.sort((a,b)=>a-b)[56]};
        });
        check(stats.pending===0,"timers after 60 completed reads",stats);
        const abort = await p.evaluate(async () => {
          let ok;
          await box.tx("readwrite",o=>{o.put("spent","receipt");o.put(()=>{},"invalid");},v=>ok=v);
          return {committed:ok,receipt:await box.tx("readonly",o=>o.get("receipt"))};
        });
        check(abort.committed===false&&!abort.receipt,"failed request aborts its entire transaction",abort);
        await p.close();
        for(const denial of ["missing","throws","open"]){
          const q=await ctx.newPage();await q.goto(url);await q.addScriptTag({path:script});
          const state=await q.evaluate(async denial=>{
            const db=indexedDB, saved=db.open;
            if(denial==="open") db.open=()=>{throw Error("opening refused");};
            else Object.defineProperty(window,"indexedDB",{configurable:true,get(){if(denial==="throws")throw Error("storage refused");}});
            const first=await keep.recover().catch(()=>"unexpected rejection");
            Object.defineProperty(window,"indexedDB",{configurable:true,value:db});db.open=saved;
            const again=await keep.recover();
            return {first,again,coins:JSON.parse(box.look("palabra.quest.save.v1"))?.coins};
          },denial);
          check(state.first.stuck && !state.again.stuck && state.coins===before,"retry overflow on denied "+denial,state);
          await q.close();
        }
        const blockWrites=async page=>page.evaluate(()=>{
          const open=IDBDatabase.prototype.transaction;
          IDBDatabase.prototype.transaction=function(n,mode,...args){
            if(mode==="readwrite")throw new DOMException("storage full","QuotaExceededError");
            return open.call(this,n,mode,...args);
          };
        });
        const r=await open();
        await blockWrites(r);
        const restored=await r.evaluate(async()=>{
          const imported=await keep.readFile(new Blob([JSON.stringify({palabra:1,keys:{[key]:JSON.stringify(raw(910))}})]));
          const result=await imported.use();await box.settled();
          return {result,coins:coins()};
        });
        await r.close();
        const t=await open();
        const durable=await t.evaluate(()=>coins());
        check(!restored.result && restored.coins===before && durable===before,"failed import leaves player intact and reports failure",{restored,durable});
        await blockWrites(t);
        await t.evaluate(async()=>{
          keep.atomic(()=>{keep.put(key,raw(0));keep.put("palabra.quest.engage.v1",{v:1,days:8,words:{}});});
          await box.settled();
        });
        await t.close();
        const u=await open();
        const joined=await u.evaluate(async()=>{
          await box.settled();
          return [coins(),JSON.parse(box.look("palabra.quest.engage.v1"))?.days];
        });
        check(joined.join()==="0,8","interrupted journal completes both parts after reopen",joined);
        const legacy=await u.evaluate(async()=>{
          const once=await keep.readFile(new Blob([JSON.stringify({palabra:1,keys:{[key]:JSON.stringify(raw(223))}})]));
          const ok=await once.use();await box.settled();return ok;
        });
        await u.close();
        const v=await open(), saved=await v.evaluate(()=>coins());
        check(legacy && saved===223,"successful legacy restore survives reopening",saved);
        // Not even the recovery note fits. Force the second request of
        // the overflow transaction to fail, then repeat with space again.
        const event=async(page,refuse)=>page.evaluate(async refuse=>{
          const set=Storage.prototype.setItem, put=IDBObjectStore.prototype.put;
          Storage.prototype.setItem=function(k,v){
            if(k.startsWith("familia.both")||k==="palabra.quest.engage.v1")throw new DOMException("full","QuotaExceededError");
            return set.call(this,k,v);
          };
          IDBObjectStore.prototype.put=function(v,k){
            if(refuse && k==="over|palabra.quest.engage.v1")throw new Error("lost second write");
            return put.call(this,v,k);
          };
          keep.atomic(()=>{keep.put(key,raw(refuse?25:26));keep.put("palabra.quest.engage.v1",{v:1,days:refuse?16:17,words:{}});});
          await box.settled();
          const durable=async k=>JSON.parse((await box.tx("readonly",o=>o.get("over|"+k)))??localStorage.getItem(k));
          return [(await durable(key))?.coins,(await durable("palabra.quest.engage.v1"))?.days];
        },refuse);
        const primary=await event(v,true);await v.close();
        const w=await open();
        const pair=page=>page.evaluate(()=>[coins(),JSON.parse(box.look("palabra.quest.engage.v1"))?.days]);
        const rollback=await pair(w);
        // Visibility changes can finish a complete backup independently.
        check(primary[0]===223 && primary[1]==null && ["223,","25,16"].includes(rollback.join()),
          "aborted requests preserve the primary and reopen a whole event",{primary,rollback});
        await event(w,false);await w.close();
        const z=await open(), both=await pair(z);
        check(both.join()==="26,17","no room for journal commits as one transaction",both);
        // Simulate termination after IDB commits the replacement but
        // before localStorage can remove a key omitted by the new file.
        await z.evaluate(async()=>{
          const k="palabra.quest.mastery.v1", newer="camino.lesson";
          localStorage.setItem(k,JSON.stringify({antiguo:{seen:900}}));
          localStorage.setItem(newer,"1");
          const remove=Storage.prototype.removeItem;
          Storage.prototype.removeItem=function(n){if(n!==k&&n!==newer)remove.call(this,n);};
          const save={...raw(31),examDrafts:{3:{version:1,ids:[3,5],answers:[true],seed:509}}};
          const r=await keep.readFile(new Blob([JSON.stringify({palabra:1,keys:{[key]:JSON.stringify(save)}})]));
          if(!await r.use())throw Error("cannot stage restoration");
          await box.settled();
          localStorage.setItem(newer,"2");
        });
        await z.close();
        const end=await open();
        const clean=await end.evaluate(()=>[coins(),box.look("palabra.quest.mastery.v1")]);
        check(clean[0]===31&&clean[1]===null,"an interrupted restore cannot mix in old words",clean);
        const other=await end.evaluate(()=>[box.look("camino.lesson"),JSON.parse(box.look(key)).examDrafts?.[3]?.seed]);
        check(other.join()==="2,509","cleanup preserves later edits and a seeded exam draft",other);
        await ctx.close();
      }
    } finally { await b.close(); }
  }
} finally { rmSync(tmp,{recursive:true,force:true}); }
