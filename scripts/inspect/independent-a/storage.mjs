// Run production persistence modules in fresh browser realms. No app timers, personal profiles or mock IndexedDB.
import { chromium, webkit } from "playwright";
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
          for(const v of [[],{}, "not a save", raw(17)]) {
            const f = new Blob([JSON.stringify({palabra:1, at:Date.now(), keys:{[key]:JSON.stringify(v)}})]);
            result.push(Boolean(await keep.readFile(f)));
          }
          return result;
        });
        check(imported.join()==="false,false,false,true","reject empty and malformed imports, accept old save",imported);
        const before = await p.evaluate(() => coins());
        const after = await p.evaluate(async () => {
          try { keep.atomic(()=>{keep.put(key,raw(0));throw Error("interrupted reward");}); } catch {}
          await box.settled(); return coins();
        });
        check(before===after,"exception cannot commit half a reward",{before,after});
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
        await ctx.close();
      }
    } finally { await b.close(); }
  }
} finally { rmSync(tmp,{recursive:true,force:true}); }
