// Controlled transcripts in an isolated CLI. These exercise the verdict;
// the generated family examples are not evidence of a year of play.
import fs from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
const dir=fs.mkdtempSync(join(tmpdir(),"pal-coverage-"));
const read=f=>fs.readFileSync(f,"utf8").trimEnd();
const write=(f,s)=>fs.writeFileSync(join(dir,f),typeof s==="string"?s:JSON.stringify(s));
try {
  fs.mkdirSync(join(dir,"quality/expected"),{recursive:true});
  fs.symlinkSync(resolve("node_modules"),join(dir,"node_modules"),"dir");
  for(const f of ["run","lib","areas"])write("quality/"+f+".mjs",read("quality/"+f+".mjs"));
  const expected=JSON.parse(read("quality/expected/checks.json"));
  write("quality/expected/things.json",read("quality/expected/things.json"));
  const tests=[], cases={};
  function pair(source,name,rows,pass=false) {
    tests.push({source,name,pass});
    cases[name]=expected.cases[source] ?? 73;
    write(name+".txt",rows.join("\n")+"\n");
  }
  const screen=read("quality/approved/screens.tsv").split("\n").filter(s=>!s.startsWith("#")).map(s=>s.split("\t")[0]);
  for(const v of ["p","l"]){
    const id="screens-"+v, rows=screen.filter(s=>s.endsWith("-"+v)).map(s=>"ok   "+s+" 0 % different");
    pair(id,id+"-all",rows,true);
    pair(id,id+"-repeat",rows.with(-1,rows[0]));
    pair(id,id+"-rotated",rows.map(r=>r.replace("-"+v+" ",v==="p"?"-l ":"-p ")));
  }
  for(const [phone,players] of Object.entries({A:["five","adult"], B:["six","teen"], C:["eight"]})){
    const id="family-year-"+phone;
    const days=Array.from({length:73},(_,i)=>phone+" day "+(i+1)*5+" "+players.map(p=>p+": stop 2, words "+(50+(i+1)*12)+"/10, coins 719").join(" | ")+" "+(i+1)*17+" games "+(i+1)*120+" s");
    const end=phone+" END []";
    pair(id,id+"-complete",[...days,end],true);
    pair(id,id+"-360",days.slice(0,-1));
    pair(id,id+"-repeat",[...days.with(20,days[19]),end]);
    pair(id,id+"-wrong-phone",[...days,end].map(r=>"X"+r.slice(1)));
    pair(id,id+"-end-fault",[...days,phone+' END ["1x lost progress"]']);
    pair(id,id+"-no-games",[...days.map(r=>r.replace(/\d+ games/,"0 games")),end]);
    pair(id,id+"-absent",[...days.map(r=>r.replace(new RegExp(players[0]+": stop 2, words \\d+/10, coins 719"),players[0]+": -")),end]);
    // F-62: three phones played a whole year with a robot that learned hardly anything, and nobody was told
    pair(id,id+"-nothing-learned",[...days.map(r=>r.replace(/words \d+/g,"words 64")),end]);
  }
  // Keep the previous success markers even when a route stopped intercepting
  // downloads or one run was duplicated to stand in for the other engine.
  const launches=["game file missing once","game file missing twice","style missing once","roads missing once","roads missing three times","nothing missing"];
  const recovery=["chromium","webkit"].flatMap(engine=>launches.map((name,i)=>
    engine+" "+name+" | game there: true | page loads: "+[2,3,2,1,1,1][i]+" | requests: "+[2,3,2,2,4,0][i]+" | road opens | left behind: null"));
  pair("dark-page","recovery-complete",recovery,true);
  pair("dark-page","no-interception",recovery.with(4,recovery[4].replace("requests: 4","requests: 0")));
  pair("dark-page","skipped-recovery",recovery.with(10,recovery[4]));
  // Successful update output from build 371ce4dabf, without multiline page text.
  const updates=read(new URL("./updates.tsv",import.meta.url)).split("\n").map(r=>"ok    "+r.replace("\t"," "));
  updates.push("updates: 58 ok, 0 faults, 0 not finished, 16 scenarios, 212 s");
  pair("updates","all-updates",updates,true);
  const change=(name,marker,edit)=>{
    const n=updates.findIndex(s=>s.includes(marker));
    if(n<0||edit(updates[n])===updates[n])throw Error("fixture "+name);
    pair("updates",name,updates.with(n,edit(updates[n])));
  };
  change("no-new-tab","old window of v06",r=>r.replace("window NEW","window OLD"));
  change("wrong-road","[save-v04] v04, complete",r=>r.replace("40 -> 40","0 -> 0"));
  change("no-balance","[save-v07] v07, a third",r=>r.replace("4321 -> 4321","0 -> 0"));
  change("no-words","[save-v03] v03, complete",r=>r.replace(/\d+ -> \d+, words/,"0 -> 0, words"));
  change("undid-update","middle: game",r=>r.replace("second new","second old"));
  change("missing-armory","middle: armory",r=>r.replace("middle: armory","middle: lesson"));
  change("missing-landscape","[noprogram] side: the sign",r=>r.replace("side:","up:"));
  change("missing-offline","[oldagain] v07",r=>r.replace("v07:","v06:"));

  write("quality/expected/checks.json",{cases,checks:{quick:[],full:Object.keys(cases),deep:[]}});
  write("quality/checks.mjs",'import {checks as base} from '+JSON.stringify(new URL("../../../quality/checks.mjs",import.meta.url).href)+';\n'+
    'export const games=()=>[],roads=()=>[]; export const checks='+JSON.stringify(tests)+'.map(({source,name})=>({...base.find(c=>c.id===source),id:name,cmd:"cat "+name+".txt",mode:"full",uses:[],inputs:[]}));');
  const r=spawnSync(process.execPath,["quality/run.mjs","full","--fresh","--lanes","3"],{
    cwd:dir,encoding:"utf8",env:{...process.env,QUALITY_DIR:join(dir,"work"),QUALITY_CHECKS:"",QUALITY_EXPECTED:"",GITHUB_STEP_SUMMARY:""}});
  const f=r.stdout.trim().split("\n").at(-1);
  if(!f?.endsWith("REPORT.md"))throw Error(String(r.error||r.signal||r.status)+" "+r.stdout+r.stderr);
  const report=JSON.parse(read(join(f,"..","report.json")));
  if(report.results.length!==tests.length)throw Error("missing fixtures");
  for(const t of tests) {
    const result=report.results.find(x=>x.id===t.name);
    const ok=t.pass?result.status==="PASS":result.status==="FAIL"&&result.bad?.length>0;
    console.log(ok?"ok":"BAD",t.name,result.status,result.cases);
    if(!ok)process.exitCode=1;
  }
}finally{fs.rmSync(dir,{recursive:true,force:true});}
