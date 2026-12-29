// Can a visible forge success pass the historical transaction check if the
// browser loses the underlying write? Corrupt only a private copy's page.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
const dir=fs.mkdtempSync(join(tmpdir(),"pal-reward-"));
const site=resolve(process.env.BUILD||"dist-quest");
try {
  for(const f of fs.readdirSync(site)) if(f!=="index.html")fs.symlinkSync(join(site,f),join(dir,f));
  const html=fs.readFileSync(join(site,"index.html"),"utf8");
  for(const fault of [false,true]){
    const injected=`<script>const saved=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
      if(k==="palabra.quest.save.v1" && JSON.parse(v).gear?.breastplate===2)return;
      return saved.call(this,k,v);
    }</script>`;
    fs.writeFileSync(join(dir,"index.html"),fault?html.replace("</head>",injected+"</head>"):html);
    const r=spawnSync("node",["scripts/inspect/test-4/transactions.cjs"],{encoding:"utf8",
      env:{...process.env,PORT4:process.env.PORT4||"8217",ONLY:"armor",BUILD:dir,WIDTH:"1"}});
    const good=fault?r.status===1&&/FAULT.*paid 0 for 0/.test(r.stdout):r.status===0&&/5 ok, 0 faults/.test(r.stdout);
    console.log(good?"ok":"BAD",fault?"lost purchase":"durable purchase",r.stdout.trim().split("\n").at(-1));
    if(!good){console.error(r.stderr.slice(-500),r.stdout.slice(-600));process.exitCode=1;}
  }
} finally {fs.rmSync(dir,{recursive:true,force:true});}
