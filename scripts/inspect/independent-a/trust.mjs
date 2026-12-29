// Exercise the real quality command on a copy of the checks, never on
// anybody's approval records, commits or cached results.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const dir = fs.mkdtempSync(join(tmpdir(),"pal-verdict-"));
const at = f => join(dir,f);
const read = f => fs.readFileSync(at(f),"utf8");
const write = (f,s) => {
  fs.mkdirSync(join(at(f),".."),{recursive:true});
  fs.writeFileSync(at(f),typeof s==="string"?s:JSON.stringify(s));
};
const run = (options,extra={}) => {
  const r = spawnSync(process.execPath,["quality/run.mjs",...options.split(" ")],{
    cwd:dir, encoding:"utf8", timeout:60000, env:{...process.env, QUALITY_DIR:at("work"),
      QUALITY_EXPECTED:at("quality/expected"),QUALITY_CHECKS:"",GITHUB_STEP_SUMMARY:"",...extra}
  });
  if(r.error)throw r.error;
  return {status:r.status,text:(r.stdout+r.stderr).trim()};
};
function check(label,r,code,must) {
  const pass = r.status===code && must.test(r.text);
  console.log(pass?"ok":"BAD",label,"exit",r.status);
  if(!pass){console.log(r.text.slice(-400));process.exitCode=1;}
}
const file="quality/expected/checks.json";
try {
  fs.cpSync("quality",at("quality"),{recursive:true});
  for(const f of ["node_modules","src","public","tsconfig.json","package.json"])
    fs.symlinkSync(resolve(f),at(f));
  const table="quality/approved/words.tsv", approved=read(table);
  const row=approved.split("\n").find(line=>line.startsWith("Dios\t"));
  if(!row)throw Error("missing approval control");
  const words=()=>run("quick --only approved-words");
  check("original approvals",words(),0,/GREEN/);
  check("unchanged approvals reuse evidence",words(),0,/same version, checked/);
  write(table,approved.replace(row+"\n",""));
  check("withdrawn approval invalidates a warm result",words(),3,/Dios/);
  write(table,approved.replace(row,row.split("\t").slice(0,3).join("\t")+"\t\t"));
  check("a fingerprint without a reviewer is not approval",words(),3,/Dios/);
  write(table,approved+row+"\n");
  check("duplicate approval is ambiguous",words(),3,/Dios/);
  write(table,approved);
  check("reinstated approval",words(),0,/GREEN/);

  // The real shell launcher chooses files by expanding a variable. Replace
  // just its workers with a tiny exercise, preserving that dispatch.
  const suite="scripts/inspect/learning", launcher=suite+"/check.sh";
  write(launcher,fs.readFileSync(launcher,"utf8"));
  const tests=read(launcher).match(/for test in (.+?); do/)[1].split(" ");
  write("scripts/inspect/independent-b/run.cjs",'require(process.argv[2]+".cjs")');
  for(const test of tests)write(suite+"/"+test+".cjs",'if(!Number.isFinite(17))throw Error("trial")');
  // Exercise the normal quick planner as well as forced execution.
  write(".gitignore","work/\n");
  for (const args of [["init","-q"],["add","."],["-c","user.name=fixture","-c","user.email=fixture@example.invalid","commit","-qm","fixture"]]) {
    const git=spawnSync("git",args,{cwd:dir,encoding:"utf8"});
    if(git.status!==0)throw Error(git.stderr);
  }
  const plan=()=>run("quick --since HEAD --plan");
  const unchanged=plan();
  check("clean planner leaves the learning suite out",unchanged,0,/^(?![\s\S]*learning-evidence )[\s\S]*checks/);
  const learning=()=>run("quick --only learning-evidence");
  check("shell selection control",learning(),0,/GREEN/);
  write(suite+"/"+tests[0]+".cjs",'throw Error("missed saved answer")');
  check("planner follows a worker behind a loop",plan(),0,/^learning-evidence +/m);
  check("changed worker behind a loop invalidates evidence",learning(),1,/missed saved answer|FAIL/);

  // A command editing its own source after checking it races the verdict.
  const fixture=at("quality/probe.mjs");
  write("quality/probe.mjs",'export const games=()=>[],roads=()=>[];export const checks=[{id:"real",area:"tests",uses:[],when:["always"],mode:"quick",cmd:"node trial.cjs",limit:20}]');
  write(file,{games:[],checks:{quick:["real"],full:[],deep:[]},cases:{real:1}});
  write("trial.cjs",'console.log("ok observed");require("node:fs").appendFileSync(__filename,"\\n// changed");');
  const trial=()=>run("quick --only real",{QUALITY_CHECKS:fixture});
  check("edited during execution",trial(),2,/NOT COMPLETE/);
  write("trial.cjs",'console.log("ok observed")');
  check("unchanged trial",trial(),0,/GREEN/);

  write(file,{games:[],checks:{quick:["real"],full:[],deep:[]},cases:{real:0}});
  write("trial.cjs",'module.exports=()=>console.log("ok never called")');
  check("a zero minimum cannot pass a silent command",trial(),2,/NOT COMPLETE/);

  // A partial run on a machine without WebKit does not imply that this
  // particular test had a second browser in the first place.
  const minimum=JSON.parse(fs.readFileSync(file,"utf8"));
  const accept=(row,id="full-phone",changedMeanwhile=false)=>{
    write(file,minimum);
    write("prior/report.json",{changedMeanwhile,results:[{id,seconds:8,bad:[],version:{webkit:false},...row}]});
    const result=run("accept cases "+id+" --from prior");
    const before=minimum.cases[id], after=JSON.parse(read(file));
    const same=before===after.cases[id] && minimum.chromiumOnly?.[id]===after.chromiumOnly?.[id];
    return {...result,text:(same?"unchanged ":"weakened ")+result.text};
  };
  const count=minimum.cases["full-phone"];
  check("missing final line cannot set a new browser floor",accept({status:"INCOMPLETE",cases:count/2,why:"ended with 0 before its last line"}),0,/^unchanged/);
  check("older passing totals cannot reduce the minimum",accept({status:"PASS",cases:count-1,version:{webkit:true}}),0,/^unchanged/);
  check("zero-result report cannot disable an assertion",accept({status:"PASS",cases:0,version:{webkit:true}}),0,/^unchanged/);
  check("results invalidated during the run cannot change a floor",accept({status:"PASS",cases:count+2,version:{webkit:true}},"full-phone",true),0,/^unchanged/);
  check("a complete report can still be recorded",accept({status:"PASS",cases:count,version:{webkit:true}}),0,/^unchanged 1 numbers written/);
} finally {fs.rmSync(dir,{recursive:true,force:true});}
