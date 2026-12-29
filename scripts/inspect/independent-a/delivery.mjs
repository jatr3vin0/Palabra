// Real renders and real quality runner. All alterations are confined to this disposable site and reference table.
import fs from "node:fs";
import { join,resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
const d=fs.mkdtempSync(join(tmpdir(),"pal-site-"));
const site=join(d,"site"), source=resolve(process.env.BUILD||"dist-quest");
const write=(path,s)=>fs.writeFileSync(join(d,path),s);
const tool=(args,env={})=>{
  const r=spawnSync("node",args.split(" "),{encoding:"utf8",cwd:d,env:{...process.env,...env,QUALITY_DIR:join(d,"out"),OUT:d,SIZE:"393x750",NAMES:"title"},timeout:210000});
  if(r.error) throw r.error;
  return {code:r.status,text:r.stdout+r.stderr};
};
const expect=(name,ok,out)=>{ console.log(ok?"ok":"BAD",name,String(out).replace(/\s+/g," "));if(!ok)process.exitCode=1; };
try {
  fs.mkdirSync(site); fs.cpSync("quality",join(d,"quality"),{recursive:true});
  for(const f of ["src","package.json","tsconfig.json","vite.quest.config.ts","bun.lock","quest.html",".gitignore"])
    fs.cpSync(f,join(d,f),{recursive:true});
  for(const f of ["scripts","node_modules","public","docs"])fs.symlinkSync(resolve(f),join(d,f));
  for(const f of fs.readdirSync(source)) if(f!=="index.html")fs.symlinkSync(join(source,f),join(site,f));
  const html=fs.readFileSync(join(source,"index.html"),"utf8");
  const inject=s=>write("site/index.html",html.replace("</head>",s+"</head>"));
  // Child processes need a separate server process. Use the permanent server in the child itself.
  write("host.mjs",`import {serve} from "./quality/lib.mjs"; import {spawn} from "node:child_process";
    const s=await serve(process.cwd()+"/site",0);
    const c=spawn("node",process.argv.slice(2),{stdio:"inherit",env:{...process.env,QUEST_URL:"http://127.0.0.1:"+s.port+"/"}});
    c.on("exit",code=>{s.close();process.exit(code??1)});`);
  for(const fault of [false,true]){
    inject(fault?"<style>[data-stage=daily]::after{content:'';position:fixed;inset:0;z-index:2147483647;pointer-events:auto}</style>":"");
    const r=tool("host.mjs scripts/inspect/way-out.cjs daily");
    expect("covered exit "+fault,fault?r.code===1&&/daily/.test(r.text):r.code===0&&/1 pages/.test(r.text),r.text.trim().slice(-160));
    inject(fault?"<style>body{filter:invert(1)!important}</style>":"");
    const s=tool("host.mjs quality/screens.cjs check p");
    expect("artwork "+fault,fault?s.code===3&&/LOOK/.test(s.text):s.code===0,s.text.trim().slice(0,120));
  }
  // A served build may still show a title and pass its smoke test after an unrelated source update.
  // Use the CLI's --site option and compare a good copy against a stale program.
  // Build the control in the same fixture: Tailwind also scans repository
  // files outside src, so an otherwise good external site may differ here.
  fs.rmSync(site,{recursive:true});
  const expected=JSON.parse(fs.readFileSync(join(d,"quality/expected/checks.json")));
  // This fixture deliberately captures just the title.
  const things=JSON.parse(fs.readFileSync(join(d,"quality/expected/things.json")));
  write("quality/expected/things.json",JSON.stringify({...things,games:[],fixedScreens:["title"]}));
  expected.cases["screens-p"]=1;
  write("quality/expected/checks.json",JSON.stringify(expected));
  const cli=()=>tool("quality/run.mjs full --only screens-p --site site");
  const expired=join(d,"out/sites/abc1234567890def");
  fs.mkdirSync(expired,{recursive:true});
  fs.writeFileSync(expired+".json",JSON.stringify({program:"obsolete"}));
  fs.utimesSync(expired+".json",1,1);
  const control=tool("quality/run.mjs full --only screens-p");
  if(control.code!==0)throw Error(control.text);
  expect("expired generated build reclaimed",!fs.existsSync(expired)&&!fs.existsSync(expired+".json"),"after fresh build");
  const sites=join(d,"out/sites"), built=fs.readdirSync(sites).find(x=>!x.endsWith(".json"));
  fs.cpSync(join(sites,built),site,{recursive:true});
  let r=cli();
  expect("current build",r.code===0,r.text.trim().slice(0,155));
  const table=fs.readFileSync(join(d,"quality/approved/screens.tsv"),"utf8");
  write("quality/approved/screens.tsv",table.replace(/^title-p\t.*$/m,""));
  r=cli();expect("withdrawn approval",r.code===3&&/REVIEW/.test(r.text),r.text.trim().slice(0,155));
  write("quality/approved/screens.tsv",table);
  r=cli();expect("restored screen approval",r.code===0,r.text.trim().slice(0,155));
  const approved=join(d,"quality/approved/screens/title-p.webp");
  const original=fs.readFileSync(approved);
  fs.unlinkSync(approved);
  r=cli();expect("removed approved image",r.code===3&&/REVIEW/.test(r.text),r.text.trim().slice(0,155));
  fs.writeFileSync(approved,original);
  write("quality/approved/screens.tsv",table.replace(/^title-p\t.*$/m,row=>row+"\n"+row));
  r=cli();expect("ambiguous screen approval",r.code===3&&/REVIEW/.test(r.text),r.text.trim().slice(0,155));
  write("quality/approved/screens.tsv",table);
  const page=fs.readFileSync(join(site,"index.html"),"utf8");
  write("site/index.html",page.replace(/shell-[0-9a-f]{10}/,"shell-a1b2c3d4e5"));
  r=cli();expect("mixed deployment",r.code!==0&&/build|site|version/i.test(r.text),r.text.trim().slice(0,170));
  write("site/index.html",page);
  const file=fs.readFileSync(join(site,"index.html"),"utf8").match(/\/assets\/quest-[\w-]+\.js/)[0];
  fs.appendFileSync(join(site,file),"\nwindow.__staleBuild=1;\n");
  r=cli();expect("mismatched program",r.code!==0&&/build|site|version/i.test(r.text),r.text.trim().slice(0,170));
} finally {fs.rmSync(d,{recursive:true,force:true});}
