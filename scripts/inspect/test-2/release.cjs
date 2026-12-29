// Run the project's full release CLI once in each phone orientation. Share
// a single browser between its two independent pages. No changes to cases,
// player, assertions, retry policy or the game's code.
const {chromium}=require('playwright');
const {roster}=require('../../qa/game-contract.cjs');
const fs=require('node:fs');
const file=require.resolve('../../qa/game-contract.cjs');
const source=fs.readFileSync(file,'utf8');
const entry='if (require.main === module)\n  (async () => {';
if(!source.includes(entry))throw Error('Review contract entry');
const main=new Function('module','require','process','console',source.replace(entry,'return (async () => {'));
const selected=process.argv.slice(2);
const ids=selected.length?selected:roster;
const root=process.env.OUT;
if(!root||new Set(ids).size!==ids.length||ids.some(id=>!roster.includes(id)))throw Error('Check OUT and game list');
fs.mkdirSync(root,{recursive:true});
async function run(browser,view){
 const module={exports:{}};
 let context;
 const pool={
  newPage:async opts=>{
   context=await browser.newContext(opts);
   return context.newPage();
  },
  close:async()=>{await context?.close()}
 };
 const load=Object.assign(name=>name==='playwright'?{chromium:{launch:async()=>pool}}:require(name),{main:module});
 const cli={argv:['node',file,...ids],env:{QUEST_URL:process.env.QUEST_URL,LEVELS:'1-10',VIEW:view},exitCode:0};
 const output=root+'/'+view+'.jsonl';
 fs.writeFileSync(output,'',{flag:'wx'});
 const write=s=>fs.appendFileSync(output,s+'\n');
 const emit=msg=>{console.error(view,msg);fs.appendFileSync(root+'/'+view+'.err',String(msg)+'\n')};
 await main(module,load,cli,{log:write,error:emit});
 if(cli.exitCode)process.exitCode=1;
 const rows=fs.readFileSync(output,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
 const normal=rows.filter(x=>x.test==='A'&&x.pack==='normal'&&x.pass);
 const complete=new Set(normal.map(x=>x.id+'/'+x.level)).size;
 console.log(JSON.stringify({view,total:rows.length,pass:rows.filter(x=>x.pass).length,completed:complete,exit:cli.exitCode}));
 if(complete!==10*ids.length)process.exitCode=1;
}
(async()=>{
 const browser=await chromium.launch();
 try{
  const results=await Promise.allSettled(['p','l'].map(view=>run(browser,view)));
  for(const result of results)if(result.status==='rejected')throw result.reason;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
