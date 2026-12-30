// Serve real builds to disposable service workers, including a host's HTML fallback for a missing module.
import { createRequire } from "node:module"; const { chromium, webkit } = createRequire(import.meta.url)("playwright"); // (require also finds a browser tool that is installed for the whole computer)
import http from "node:http";
import { setup, intercept, overlap, retryRoad } from "./overlap.mjs";
import controller from "./controller.cjs";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const dir=process.env.BUILD || "dist-quest";
const html=readFileSync(join(dir,"index.html"),"utf8");
const worker=readFileSync(join(dir,"sw.js"),"utf8");
const bundle=html.match(/\/assets\/quest-[\w-]+\.js/)[0];
const upcoming="/assets/quest-upcoming.js";
const files={html:"text/html",js:"text/javascript",css:"text/css",webmanifest:"application/manifest+json",json:"application/json",webp:"image/webp",png:"image/png",mp3:"audio/mpeg"};
const manifest="/voice-clips/manifest.json";
const clip="/voice-clips/"+JSON.parse(readFileSync(join(dir,manifest))).clips.narrator["izquierda"];
const picture="/hero/bg/ter-wood.webp?v=independent";
const sizes=[manifest,clip,picture].map(u=>readFileSync(join(dir,u.split("?")[0])).length);
let mode="ok", chunked=false;
const server=http.createServer((q,r)=>{
  const u=q.url.split("?")[0], f=join(dir,u==="/"?"/index.html":u);
  if (mode==="offline") return q.socket.destroy();
  r.setHeader("Cache-Control","no-store");
  if(intercept(q,r,mode))return;
  if (u==="/assets/quest-zero.js" || (mode==="broken" && u===clip)){
    r.writeHead(200,{"Content-Type":u===clip?"audio/mpeg":"text/javascript",...(chunked?{"Transfer-Encoding":"chunked"}:{"Content-Length":"0"})});return r.end();
  }
  if(mode==="broken" && (u===manifest || q.url===picture)){
    r.setHeader("Content-Type","application/json");
    return r.end(u===manifest?'{"clips":{"narrator":{}}}':'{"error":"unavailable"}');
  }
  if((mode==="assets" && [manifest,clip,picture].includes(q.url)) || u==="/assets/quest-next.js" || (u==="/" && mode==="portal")){
    r.setHeader("Content-Type","text/html"); return r.end("<!doctype html><title>Temporarily unavailable</title>");
  }
  if(u===upcoming){
    r.setHeader("Content-Type","text/javascript");
    return r.end(mode==="cut"?"export const unfinished = ":readFileSync(join(dir,bundle)));
  }
  if(!existsSync(f) || u.includes("..")) {r.writeHead(404); return r.end();}
  r.setHeader("Content-Type",files[f.split(".").pop()] || "application/octet-stream");
  if(u==="/" && ["cut","complete"].includes(mode))return r.end(html.replaceAll(bundle,upcoming));
  if(u==="/" && mode==="zero")return r.end(html.replace(bundle,"/assets/quest-zero.js"));
  if(u==="/" && mode==="partial")return r.end(html.replace(bundle,"/assets/quest-next.js"));
  r.end(readFileSync(f));
});
await new Promise(ok=>server.listen(+(process.env.OWN_PORT||8217),"127.0.0.1",ok));
const url="http://127.0.0.1:"+server.address().port+"/";
try {
  for (const name of (process.env.ENGINES||"chromium,webkit").split(",")) {
    const b=await ({chromium,webkit})[name].launch();
    try {
      for(let i=0;i<+(process.env.REPEAT||1);i++){
        setup(dir,worker,clip);
        const check=(ok,label,info)=>{
          console.log(ok?"ok":"BAD",name,i,label,JSON.stringify(info));
          if(!ok)process.exitCode=1;
        };
        mode="ok";chunked=i%2===1;
        const p=await b.newPage({viewport:chunked?{width:750,height:393}:{width:393,height:750}});
        p.setDefaultTimeout(20000);
        await p.goto(url);
        await p.waitForFunction(()=>window.__quest && navigator.serviceWorker.controller);
        const build=worker.match(/const BUILD = "([^"]+)"/)[1];
        await p.evaluate(async build=>{
          const s=__quest.save(); s.gender="girl";s.coins=719;s.stage=1;
          await __quest.copyNow();
          await caches.open("shell-"+build).then(async c=>{if(!await c.match("/whole"))throw Error("not installed");});
        },build);
        await overlap(p,check);
        const media=()=>p.evaluate(async urls=>Promise.all(urls.map(async u=>{
          const r=await fetch(u), data=await r.arrayBuffer();
          return [r.status,r.headers.get("Content-Type"),data.byteLength];
        })),[manifest,clip,picture]);
        // Wait for a controlled load of the manifest, already present in working installations.
        await p.evaluate(async u=>{await (await fetch(u)).arrayBuffer();},manifest);
        await controller.until(p,async u=>!!(await caches.match(u)),manifest,"cached recording list");
        mode="assets";
        const bad=await media();
        mode="broken";
        const broken=await media();
        // A parseable but empty voice map must not replace the last
        // complete one. Force a network failure before the next good load.
        await p.waitForTimeout(150);
        mode="offline";
        const length=await p.evaluate(async u=>(await (await fetch(u)).arrayBuffer()).byteLength,manifest);
        const protectedMap=broken[0][2]===sizes[0] && length===sizes[0];
        console.log(protectedMap?"ok":"BAD",name,i,"empty narrator list online and offline",broken[0][2],length,sizes[0]);
        if(!protectedMap)process.exitCode=1;
        mode="ok";await p.waitForTimeout(150);
        const good=await media();
        const complete=good.every((r,j)=>r[0]===200 && r[2]===sizes[j]) &&
          broken.slice(1).every((r,j)=>r[0]>=400 || r[2]===sizes[j+1]);
        console.log(complete?"ok":"BAD",name,i,"empty recording and JSON picture recover",JSON.stringify({broken,good}));
        if(!complete)process.exitCode=1;
        const saved=bad[0][1]==="application/json" && good.every((r,j)=>r[1]===["application/json","audio/mpeg","image/webp"][j]);
        console.log(saved?"ok":"BAD",name,i,"recover media after HTML fallback",JSON.stringify({bad,good}));
        if(!saved)process.exitCode=1;
        mode="offline";
        const piece=await p.evaluate(async u=>{
          const r=await fetch(u,{headers:{Range:"bytes=5-17"}});
          return [r.status,r.headers.get("Content-Type"),(await r.arrayBuffer()).byteLength];
        },clip);
        const sliced=piece.join()==="206,audio/mpeg,13";
        console.log(sliced?"ok":"BAD",name,i,"offline range",piece.join());
        if(!sliced)process.exitCode=1;
        for(mode of ["ok","partial","zero","portal","cut","complete","offline","reconnected"]){
          await p.goto(url,{waitUntil:"domcontentloaded"});
          let actual=await p.evaluate(()=>document.querySelector('script[type="module"]')?.getAttribute("src")||document.title);
          let coins=0;
          const expected=["complete","offline"].includes(mode)?upcoming:bundle; // what the button has brought stays without signal
          // Since 30 Dec 2026 a newer version is not fetched before a dark screen any more: the game from before opens and shows the button (scripts/pwa/update.js).
          if(mode==="complete" && actual===bundle){
            await p.locator("#update .go").click({timeout:15000});
            await p.waitForFunction(u=>document.querySelector('script[type="module"]')?.getAttribute("src")===u && window.__quest,upcoming,{timeout:20000}).catch(()=>{});
            actual=await p.evaluate(()=>document.querySelector('script[type="module"]')?.getAttribute("src")||document.title);
          }
          if(actual===expected && await p.waitForFunction(()=>window.__quest,null,{timeout:8000}).catch(()=>false)){
            coins=await p.evaluate(()=>__quest.save().coins);
          }
          const good=actual===expected && coins>=719;
          console.log(good?"ok":"BAD",name,i,mode,build,actual,coins);
          if(!good) process.exitCode=1;
        }
        await retryRoad(p,build,check,m=>{mode=m;},name+"-road-"+i);
        await p.close();
      }
    } finally { await b.close(); }
  }
} finally {server.closeAllConnections();server.close();}
