// Cold downloads through the real, installed worker. Serve the actual
// files under disposable names so startup preloads cannot warm the cache.
import { readFileSync } from "node:fs";
import { join } from "node:path";
const recording="/voice-clips/overlap.mp3", sheet="/hero/overlap.webp";
const files=new Map(), pulls=new Map();
let road, site, script, retryURLs=[];
export function setup(dir,worker,clip) {
  site=dir;script=worker;
  road=worker.match(/\/assets\/road\.gen[\w.-]+\.js/)[0];
  files.set(recording,readFileSync(join(dir,clip)));
  files.set(sheet+"?v=one",readFileSync(join(dir,"hero/bg/ter-wood.webp")));
  files.set(sheet+"?v=two",readFileSync(join(dir,"hero/bg/cave.webp")));
  pulls.clear();retryURLs=[];
}
export function intercept(q,r,mode) {
  const u=q.url;
  if (mode==="badInstall" && [road,"/sw.js"].includes(u)) {
    r.setHeader("Content-Type","text/javascript");
    // A nonempty wrong script with the exact MIME type and length.
    if (u===road) {
      const bytes=readFileSync(join(site,road));
      bytes.fill(0,0,16);
      r.end(bytes);
    } else r.end(script.replace(/const BUILD = "([^"]+)"/,'const BUILD = "$1-bad"'));
    return true;
  }
  if (u.startsWith(road+"?again=")) {
    retryURLs.push(u);
    if(mode==="wrongScript"){
      r.writeHead(200,{"Content-Type":"text/javascript"});r.end("export const unfinished = ");return true;
    }
    if(mode==="badRetry"){
      r.writeHead(200,{"Content-Type":"text/html"});r.end("<!doctype html>Unavailable");return true;
    }
  }
  if(!files.has(u))return false;
  pulls.set(u,(pulls.get(u)||0)+1);
  const data=files.get(u);
  r.setHeader("Content-Type",u===recording?"audio/mpeg":"image/webp");
  setTimeout(()=>r.end(data),250);
  return true;
}
export async function overlap(page,check) {
  const ranges=["bytes=0-1","bytes=20-95","bytes=-16","bytes=88-","bytes=99999999-",null];
  const clip=files.get(recording);
  const bytes=[clip.subarray(0,2),clip.subarray(20,96),clip.subarray(-16),clip.subarray(88),Buffer.alloc(0),clip];
  const results=await page.evaluate(async ([url,ranges])=>Promise.all(ranges.map(async range=>{
    const r=await fetch(url,range?{headers:{Range:range}}:{});
    return [r.status,r.headers.get("Content-Range"),[...new Uint8Array(await r.arrayBuffer())]];
  })),[recording,ranges]);
  const n=clip.length;
  const headers=[`bytes 0-1/${n}`,`bytes 20-95/${n}`,`bytes ${n-16}-${n-1}/${n}`,`bytes 88-${n-1}/${n}`,`bytes */${n}`,null];
  const pieces=results.every(([s,h,b],i)=>s===[206,206,206,206,416,200][i]&&headers[i]===h&&bytes[i].equals(Buffer.from(b)));
  check(pieces && pulls.get(recording)===1,"overlapping audio ranges",{pieces,downloads:pulls.get(recording)});
  const urls=["one","one","two","two"].map(v=>sheet+"?v="+v);
  const images=await page.evaluate(async urls=>Promise.all(urls.map(async url=>[...new Uint8Array(await (await fetch(url)).arrayBuffer())])),urls);
  const exact=images.every((b,i)=>files.get(urls[i]).equals(Buffer.from(b)));
  const downloads=[pulls.get(urls[0]),pulls.get(urls[2])];
  check(exact && downloads.every(n=>n===1),"separate picture revisions",{exact,downloads});
}
export async function retryRoad(page,build,check,mode,shot) {
  // A failed explicit retry must leave a healthy offline road intact.
  const opt={road,shell:"shell-"+build};
  const original=await page.evaluate(async ({shell,road})=>(await (await caches.open(shell)).match(road)).text(),opt);
  mode("badRetry");
  const fallback=await page.evaluate(async u=>(await fetch(u+"?again=1")).text(),road);
  check(retryURLs.length===1 && fallback===original,"bad road retry preserves working script",{requests:retryURLs.length});
  mode("wrongScript");
  const partial=await page.evaluate(async u=>(await fetch(u+"?again=2")).text(),road);
  check(retryURLs.length===2 && partial===original,"truncated road retry preserves working script",{requests:retryURLs.length});
  mode("ok");
  await page.evaluate(async ({shell,road})=>{
    const c=await caches.open(shell);
    await c.put(road,new Response("export const unfinished = ",{headers:{"Content-Type":"text/javascript"}}));
  },opt);
  retryURLs=[];
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.__quest && navigator.serviceWorker.controller);
  await page.evaluate(()=>{
    const q=__quest, s=q.save(); s.gender="girl";s.route=1;
    q.learn(0);q.learn(1);q.closeAll();q.path(1);
  });
  const opened=!!await page.waitForFunction(()=>!!window.__path,null,{timeout:12000}).catch(()=>false);
  if(opened && process.env.SNAP) {
    await page.waitForTimeout(900);
    await page.screenshot({path:join(process.env.SNAP,shot+".jpg")});
  }
  mode("offline");
  const healed=await page.evaluate(async u=>(await fetch(u)).text(),road);
  check(opened && retryURLs.length>0 && original===healed,"installed road retries and repairs the offline copy",
    {opened,requests:retryURLs.length,offlineBytes:Buffer.byteLength(healed)});
  mode("badInstall");
  const install=await page.evaluate(async ({shell,road})=>{
    const reg=await navigator.serviceWorker.getRegistration(), before=reg.active;
    const state=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error("No attempted update")),18000);
      reg.addEventListener("updatefound",()=>{
        const sw=reg.installing;
        const finish=()=>{
          if(!["redundant","activated"].includes(sw.state))return;
          clearTimeout(timer);resolve(sw.state);
        };
        sw.addEventListener("statechange",finish);
        finish();
      },{once:true});
      reg.update().catch(reject);
    });
    return {state,original:reg.active===before,failedShell:(await caches.keys()).includes(shell+"-bad")};
  },opt);
  check(install.state==="redundant" && install.original && !install.failedShell,"wrong same-size script blocks update",install);
  mode("ok");
}
