// Serve real builds to disposable service workers, including a host's HTML fallback for a missing module.
import { chromium, webkit } from "playwright";
import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const dir=process.env.BUILD || "dist-quest";
const html=readFileSync(join(dir,"index.html"),"utf8");
const worker=readFileSync(join(dir,"sw.js"),"utf8");
const bundle=html.match(/\/assets\/quest-[\w-]+\.js/)[0];
const files={html:"text/html",js:"text/javascript",css:"text/css",webmanifest:"application/manifest+json",json:"application/json",webp:"image/webp",png:"image/png",mp3:"audio/mpeg"};
let mode="ok";
const server=http.createServer((q,r)=>{
  const u=q.url.split("?")[0], f=join(dir,u==="/"?"/index.html":u);
  if (mode==="offline") return q.socket.destroy();
  r.setHeader("Cache-Control","no-store");
  if(u==="/assets/quest-next.js" || (u==="/" && mode==="portal")){
    r.setHeader("Content-Type","text/html"); return r.end("<!doctype html><title>Temporarily unavailable</title>");
  }
  if(!existsSync(f) || u.includes("..")) {r.writeHead(404); return r.end();}
  r.setHeader("Content-Type",files[f.split(".").pop()] || "application/octet-stream");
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
        mode="ok";
        const p=await b.newPage({viewport:{width:393,height:750}});
        p.setDefaultTimeout(20000);
        await p.goto(url);
        await p.waitForFunction(()=>window.__quest && navigator.serviceWorker.controller);
        const build=worker.match(/const BUILD = "([^"]+)"/)[1];
        await p.evaluate(async build=>{
          const s=__quest.save(); s.gender="girl";s.coins=719;s.stage=1;
          await __quest.copyNow();
          await caches.open("shell-"+build).then(async c=>{if(!await c.match("/whole"))throw Error("not installed");});
        },build);
        for(mode of ["ok","partial","portal","offline","ok"]){
          await p.goto(url,{waitUntil:"domcontentloaded"});
          const actual=await p.evaluate(()=>document.querySelector('script[type="module"]')?.getAttribute("src")||document.title);
          let coins=0;
          if(actual===bundle){
            await p.waitForFunction(()=>window.__quest);
            coins=await p.evaluate(()=>__quest.save().coins);
          }
          const good=actual===bundle && coins>=719;
          console.log(good?"ok":"BAD",name,i,mode,build,actual,coins);
          if(!good) process.exitCode=1;
        }
        await p.close();
      }
    } finally { await b.close(); }
  }
} finally {server.closeAllConnections();server.close();}
