// Run the real CLI on a tiny checkout. The two machines start from the
// same commit. Damage reports only after both actual jobs have completed.
import fs from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
const d=fs.mkdtempSync(join(tmpdir(),"pal-parts-"));
const write=(f,data)=>{
  const path=join(d,f);fs.mkdirSync(join(path,".."),{recursive:true});
  fs.writeFileSync(path,typeof data==="string"?data:JSON.stringify(data));
};
const read=f=>JSON.parse(fs.readFileSync(join(d,f)));
const run=(cmd,...args)=>{
  const r=spawnSync(cmd,args,{cwd:d,encoding:"utf8",env:{...process.env,
    QUALITY_DIR:join(d,"work"),QUALITY_EXPECTED:join(d,"quality/expected"),
    QUALITY_CHECKS:join(d,"quality/checks.mjs"),GITHUB_STEP_SUMMARY:""}});
  if(r.error)throw r.error;
  return r;
};
function part(options) {
  const r=run("node","quality/run.mjs",...options.split(" "));
  if(r.status!==0 || !r.stdout.includes("GREEN"))throw Error(r.stderr+r.stdout);
  const file=r.stdout.trim().split("\n").at(-1);
  return JSON.parse(fs.readFileSync(join(file,"..","report.json")));
}
const check=(outcome,label,status)=>{
  console.log(outcome?"ok":"BAD",label,status);
  if(!outcome)process.exitCode=1;
};
try {
  write("src/example.json",{coins:15,stars:2,day:9});
  write("verify.cjs",`const s=require("./src/example.json");
    for(const k of ["coins","stars","day"]){
      if(!Number.isSafeInteger(s[k]) || s[k]<0)throw Error(k);
      console.log("ok verified "+k);
    }`);
  write("quality/checks.mjs",`export const games=()=>[],roads=()=>[];
    export const checks=["save","reward","extended"].map((id,i)=>({
      id,area:"tests",proves:id,mode:["quick","full","deep"][i],uses:["src"],
      cmd:"node verify.cjs "+id,when:["always"],limit:20,cases:/^ok /gm
    }));`);
  write("quality/expected/checks.json",{games:[],roads:0,checks:{quick:["save"],full:["reward"],deep:["extended"]},
    cases:{save:3,reward:3,extended:3}});
  for(const f of ["run","lib","areas"])fs.copyFileSync("quality/"+f+".mjs",join(d,"quality",f+".mjs"));
  fs.copyFileSync("quality/reap.cjs",join(d,"quality/reap.cjs"));
  for(const args of [["init","-q"],["add","."],["-c","user.name=fixture","-c","user.email=fixture@example.invalid","commit","-qm","example"]]){
    const r=run("git",...args);if(r.status!==0)throw Error(r.stderr);
  }
  fs.symlinkSync(join(process.cwd(),"node_modules"),join(d,"node_modules"),"dir");
  const a=part("full --shard 1/2 --fresh"), b=part("full --shard 2/2 --fresh");
  check(a.version.engine==="No browser checks planned","a logic run makes no unsupported browser claim",a.version.engine);
  const merge=(label,left,right,code=2)=>{
    write("first/report.json",left);write("second/report.json",right);
    const r=run("node","quality/run.mjs","merge","first","second");
    check(r.status===code && r.stdout.includes(code?"NOT COMPLETE":"GREEN"),label,r.status);
  };
  merge("complete reports join in reverse order",b,a,0);
  merge("a duplicated shard cannot fill a gap",a,a);
  for(const [label,fields] of [
    ["unknown terminal state",{status:"SKIPPED"}],
    ["lost case count",{cases:undefined}],
    ["partial pass",{cases:1,want:1}],
    ["failure text inside pass",{bad:["BAD receipt missing"]}]
  ]){
    const changed=structuredClone(b);Object.assign(changed.results[0],fields);
    merge(label,a,changed);
  }
  merge("wrong plan for returned results",a,{...b,planned:a.planned});
  merge("full and deep selected runs cannot mix",a,part("deep --only "+b.results[0].id+" --fresh"));
  // Same commit and game, different checks on one machine.
  const definition=fs.readFileSync(join(d,"quality/checks.mjs"),"utf8");
  write("quality/checks.mjs",definition.replace("cases:/^ok /gm","cases:/^ok verified /gm"));
  const otherChecks=part("full --shard 2/2 --fresh");
  merge("different check definitions at the same commit",a,otherChecks);
  write("quality/checks.mjs",definition);
  const cache="work/evidence/"+a.results[0].id+".json";
  write(cache,{...read(cache),cases:1});
  const rerun=part("full --shard 1/2").results[0];
  check(!rerun.reused && rerun.cases===3,"partial evidence reruns instead of being reused",rerun.cases);
  const next=part("full --shard 1/2").results[0];
  check(next.reused && next.cases===3,"complete evidence can still be reused",next.cases);
  write("src/example.json",{coins:17,stars:2,day:9});
  const edited=part("full --shard 2/2 --fresh");
  if(a.version.commit!==edited.version.commit || a.version.source===edited.version.source)throw Error("bad version fixture");
  merge("different source trees at the same commit",a,edited);
  // Feed a previously complete save check through the real command and
  // verdict. Keep the count constant while substituting one case or engine.
  const id="independent-handoff";
  const rows=fs.readFileSync("scripts/inspect/independent-a/handoff.tsv","utf8").trim().split("\n").map(row=>row.replaceAll("\t"," "));
  const floors=JSON.parse(fs.readFileSync("quality/expected/checks.json"));
  const chromium=rows.filter(row=>row.startsWith("ok chromium "));
  for(const [label,evidence,missing,single=false] of [
    ["complete browser pair",rows,null],
    ["repeated Chromium instead of WebKit",chromium.concat(chromium),"webkit"],
    ["duplicate case instead of the last WebKit result",rows.slice(0,-1).concat(rows.at(-2)),"webkit"],
    ["complete Chromium-only capture",chromium,null,true],
    ["duplicate case on a Chromium-only machine",chromium.slice(0,-1).concat(chromium.at(-2)),"chromium",true],
  ]){
    const wanted=(single?floors.chromiumOnly:floors.cases)[id];
    if(evidence.length!==wanted)throw Error("unbalanced capture");
    // Replaying a log needs no browser. The capture's machine, not this
    // script-only fixture, determines which browsers must be in the log.
    const engines=single?["chromium"]:["chromium","webkit"];
    write("quality/checks.mjs",`import { checks as actual } from ${JSON.stringify(new URL("../../../quality/checks.mjs",import.meta.url).href)};
      export const games=()=>[],roads=()=>[];
      const saved=actual.find(c=>c.id==="${id}");
      export const checks=[{...saved,cmd:"node replay.cjs",uses:["src"],
        verify:(text,expected)=>saved.verify(text,{...expected,engines:${JSON.stringify(engines)}})}];`);
    write("quality/expected/checks.json",{games:[],roads:0,checks:{quick:[id],full:[],deep:[]},cases:{[id]:wanted}});
    write("replay.cjs",'process.stdout.write(require("fs").readFileSync("evidence.txt"))');
    write("evidence.txt",evidence.join("\n")+"\n");
    const verdict=run("node","quality/run.mjs","quick","--only",id,"--fresh");
    check(missing ? verdict.status===1 && verdict.stdout.includes("Missing "+missing+" case") :
      verdict.status===0 && verdict.stdout.includes("GREEN"),label,verdict.status);
  }
} finally { fs.rmSync(d,{recursive:true,force:true}); }
