// Evaluate the same new challenges against committed code without checking
// out any branch. Use a full local application or baseline-receipt SHA.
const path=require("node:path"), {execFileSync}=require("node:child_process");
const esbuild=require(require.resolve("esbuild",{paths:[path.resolve("scripts/inspect/independent-b")]}));
const ref=process.argv[2];
if(!/^[0-9a-f]{40}$/.test(ref))throw Error("Use a full local commit id");
const git=(...x)=>execFileSync("git",x,{encoding:"utf8",maxBuffer:8*1024*1024});
const at=rel=>git("show",ref+":"+rel);
const old=!git("ls-tree","--name-only",ref,"src/quest/examForm.ts").trim();
const changed=new Set(git("diff","--name-only",ref,"--","src","scripts/inspect/independent-b").trim().split("\n"));
const suite=process.argv[3]||"challenge";
if(!["challenge","inference","probes","return","scheduling"].includes(suite))throw Error("Unknown learning suite");
const file=path.join(__dirname,suite+".mjs");
process.env.TZ="UTC";
esbuild.build({
  entryPoints:[file],bundle:true,format:"cjs",write:false,platform:"node",alias:{"~":path.resolve("src")},logLevel:"error",
  plugins:[{name:"snapshot",setup(b){
    b.onLoad({filter:/\.(tsx?|mjs)$/},({path:f})=>{
      const rel=path.relative(process.cwd(),f);
      if(old && rel==="src/quest/examForm.ts")
        return {contents:'import data from "./data/exams.json"; export const EXAMS=data,examForm=b=>data[b].items;',loader:"ts"};
      if(changed.has(rel))return {contents:at(rel),loader:f.endsWith("tsx")?"tsx":f.endsWith("ts")?"ts":"js"};
    });
  }}],
}).then(r=>module._compile(r.outputFiles[0].text,file));
