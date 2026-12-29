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
  for(const args of [["init","-q"],["add","."],["-c","user.name=fixture","-c","user.email=fixture@example.invalid","commit","-qm","example"]]){
    const r=run("git",...args);if(r.status!==0)throw Error(r.stderr);
  }
  fs.symlinkSync(join(process.cwd(),"node_modules"),join(d,"node_modules"),"dir");
  const a=part("full --shard 1/2 --fresh"), b=part("full --shard 2/2 --fresh");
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
} finally { fs.rmSync(d,{recursive:true,force:true}); }
