// Black-box challenge: real quality CLI, isolated git repository & private case inventory.
// Capture a genuine game transcript once (or supply TRANSCRIPT) and simulate dropped,
// mislabelled and replayed results after the browser finishes.
import fs from "node:fs";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
const root=process.cwd(), d=fs.mkdtempSync(join(tmpdir(),"pal-runner-"));
const write=(f,v)=>{fs.mkdirSync(join(d,f,".."),{recursive:true});fs.writeFileSync(join(d,f),v);};
const run=(cmd,args,opts={})=>{
  const r=spawnSync(cmd,args,{cwd:d,encoding:"utf8",maxBuffer:1e7,...opts});
  if(r.error) throw r.error;
  return r;
};
const cli=(...args)=>run("node",["quality/run.mjs",...args]);
const git=(...args)=>{const r=run("git",args);if(r.status)throw Error(r.stderr);};
const expect=(name,good,detail="")=>{
  console.log(good?"ok":"BAD",name,detail);
  if(!good)process.exitCode=1;
};
try {
  for(const f of ["quality","src/quest/pack.ts","src/quest/engine.ts","scripts/qa/game-contract.cjs"])
    fs.cpSync(f,join(d,f),{recursive:true});
  fs.symlinkSync(resolve("node_modules"),join(d,"node_modules"));
  fs.symlinkSync(resolve("scripts"),join(d,"original"));
  const capture=process.env.TRANSCRIPT ? null :
    run("node",["scripts/qa/game-contract.cjs","conecta"],{cwd:root,env:{...process.env,VIEW:"p",LEVELS:"1-10"}});
  if(capture && capture.status!==0)throw Error(capture.stderr+"\n"+capture.stdout.slice(-500));
  const game=capture ? capture.stdout : fs.readFileSync(process.env.TRANSCRIPT,"utf8");
  const rows=game.split("\n").filter(s=>s.startsWith("{")).map(s=>JSON.parse(s));
  if(rows.length!==80||!rows.every(r=>r.pass))throw Error("Need 80 clean Conecta cases");
  const results={
    clean:rows,
    missing:rows.filter(r=>r.level!==8),
    duplicate:rows.map((r,i)=>i===2?rows[1]:r),
    defeat:rows.map((r,i)=>i? r:{...r,win:false,progress:0,wrong:3}),
    unplayed:rows.map(r=>r.test==="C"?{...r,rounds:0,seconds:0}:r),
    substituted:rows.map(r=>r.lane===2?{...r,lane:1}:r),
    foreign:rows.map(r=>({...r,id:"otra"})),
    incomplete:rows.map((r,i)=>i? r:{...r,ended:false}),
    truncated:rows.map((r,i)=>i? r:{...r,progress:r.goal-1}),
  };
  const cases=Object.fromEntries(Object.keys(results).map(k=>[k,80]));
  for(const [k,rs] of Object.entries(results))write(k+".txt",rs.map(r=>JSON.stringify(r)).join("\n"));
  write("probe.cjs",`(async()=>{const b=await require("playwright").chromium.launch(),p=await b.newPage();await p.setContent("<button>Play</button>");await p.locator("button").click();console.log("ok played");await b.close();if(process.argv[2]==="crash")await p.title();else console.log("ok finished")})()`);
  const sim=run("bun",["scripts/sim-scenarios.ts","journey","8","7"],{cwd:root});
  if(sim.status!==0)throw Error(sim.stderr);
  write("simulation.txt",sim.stdout);
  write("empty.cjs","module.exports = () => console.log('never called');");
  write("quality/fixture.mjs",`import { games as contract, checks as list } from "./checks.mjs";
    export const games=()=>[],roads=()=>[];
    const c=contract(["conecta"])[0];
    const sim=list.find(c=>c.id==="sim-journey");
    export const checks=[
    {...sim,id:"noop",mode:"full",uses:[],cmd:"node empty.cjs"},
    {...sim,id:"sim",mode:"full",uses:[],cmd:"cat simulation.txt"},
    ...${JSON.stringify(Object.keys(results))}.map(id=>({...c,id,cmd:"cat "+id+".txt",uses:[]})),
    ...["crash","finished"].map(id=>({...c,id,cmd:"node probe.cjs "+id,verify:undefined,cases:/^ok /gm,uses:[]}))];`);
  write("quality/fixture/checks.json",JSON.stringify({checks:{quick:[],full:[...Object.keys(cases),"crash","finished","sim","noop"],deep:[]},cases:{...cases,crash:2,finished:2,sim:27,noop:27}}));
  fs.copyFileSync("quality/expected/things.json",join(d,"quality/fixture/things.json"));
  write(".gitignore","node_modules\noriginal\nevidence\n*.txt\nprobe.cjs\nempty.cjs\n");
  git("init","-q");git("add",".gitignore","quality","src","scripts");git("-c","user.email=fixture@example.invalid","-c","user.name=fixture","commit","-qm","fixture");
  const r=run("node",["quality/run.mjs","full","--lanes","2"],{env:{...process.env,NODE_PATH:[resolve("node_modules"),process.env.NODE_PATH].filter(Boolean).join(":"),QUALITY_DIR:join(d,"evidence"),QUALITY_CHECKS:join(d,"quality/fixture.mjs"),QUALITY_EXPECTED:join(d,"quality/fixture")}});
  const report=fs.readdirSync(join(d,"evidence/runs"))[0];
  const rep=JSON.parse(fs.readFileSync(join(d,"evidence/runs",report,"report.json")));
  if(rep.results.length!==Object.keys(results).length+4)throw Error(r.stderr+r.stdout);
  for(const x of rep.results){
    const clean=["clean","finished","sim"].includes(x.id);
    expect(x.id,(x.status==="PASS")===clean && (x.id!=="crash"||/closed|Target/.test(fs.readFileSync(join(d,x.output),"utf8"))),x.status);
  }
  const change=(path,content)=>{write(path,content); const p=cli("quick","--since","HEAD","--plan");if(p.status)throw Error(p.stderr);return (p.stdout.match(/^game-.*-quick\b/gm)||[]).length;};
  expect("paper does not trigger all games",change("docs/note.md","notes")===0);
  const n=change("src/quest/pack.ts",fs.readFileSync("src/quest/pack.ts","utf8").replace("export function gameRoom","export function gameRoomChanged"));
  expect("shared pack triggers game checks",n===55,n);
  expect("shared engine triggers game checks",change("src/quest/engine.ts","// changed")===55);
  const invalid=cli("quick","--since","0000000000000000000000000000000000000000","--plan");
  expect("unknown base widens selection",invalid.status!==0||(invalid.stdout.match(/^game-.*-quick\b/gm)||[]).length===55);
} finally {fs.rmSync(d,{recursive:true,force:true});}
