// A second shell can be visible before activation. Exercise the actual
// recording checker with that delay and a bad clip of exactly the right size.
import fs from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
const source=resolve(process.env.BUILD||"dist-quest");
const site=fs.mkdtempSync(join(tmpdir(),"pal-voice-proof-"));
try {
  for(const file of fs.readdirSync(source)) if(file!=="sw.js")
    fs.symlinkSync(join(source,file),join(site,file));
  const worker=fs.readFileSync(join(source,"sw.js"),"utf8");
  const clip="/voice-clips/"+JSON.parse(fs.readFileSync(join(source,"voice-clips/manifest.json"))).clips.narrator.derecha;
  for(const broken of [false,true]){
    const modified=broken ? worker.replace("piece(e.request, r)",`u.pathname===${JSON.stringify(clip)} && BUILD.endsWith("-2")
      ? r.arrayBuffer().then(b=>new Response(new Uint8Array(b.byteLength),{headers:r.headers}))
      : piece(e.request, r)`) : worker+`
      self.addEventListener("install",e=>{
        if(BUILD.endsWith("-2"))e.waitUntil(new Promise(resolve=>setTimeout(resolve,1800)));
      });`;
    if(modified===worker)throw Error("fixture did not change the worker");
    fs.writeFileSync(join(site,"sw.js"),modified);
    const r=spawnSync(process.execPath,["scripts/inspect/new-recording.cjs",site],{
      encoding:"utf8",timeout:60000,env:{...process.env,OWN_PORT:process.env.OWN_PORT||"8217"}});
    if(r.error)throw r.error;
    const sizes=r.stdout.match(/after: \[ (\d+), (\d+), (\d+) \],\s+wanted: (\d+)/);
    // A timeout, crash, or a different-length response is not proof of
    // detecting corruption of an otherwise complete response.
    const equal=sizes && sizes.slice(1).every(x=>x===sizes[4]);
    const ok=equal && /installed: true,\s+updated: true/.test(r.stdout) &&
      (broken ? r.status===1 && /^FAULT \{/m.test(r.stdout) : r.status===0 && /^ok \{/m.test(r.stdout));
    console.log(ok?"ok":"BAD",broken?"same-length damaged audio rejected":"delayed controller accepted",r.status,sizes?.slice(1));
    if(!ok){console.error(r.stdout.slice(-270),r.stderr.slice(-270));process.exitCode=1;}
  }
} finally { fs.rmSync(site,{recursive:true,force:true}); }
