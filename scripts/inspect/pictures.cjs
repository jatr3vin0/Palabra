// THE INSPECTOR for "more pictures than words" (owner, 24 Dec): asks the word engine for hundreds of rounds at stops along the whole route, with words at every stage of learning.
//   QUEST_URL=http://127.0.0.1:8150/ node scripts/inspect/pictures.cjs
// A word that has a picture must be answered with pictures (or, now and then, picture -> written Spanish) and never show English beside its picture. FAULT lines must be 0.
const {chromium}=require("playwright");
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:393,height:750}});p.on("pageerror",e=>console.log("ERR",e.message));
await p.addInitScript(()=>{HTMLMediaElement.prototype.play=()=>Promise.resolve()});
await p.goto(process.env.QUEST_URL||"http://127.0.0.1:8150/");await p.waitForFunction(()=>window.__quest,null,{timeout:40000,polling:50});let faults=0;
for(const [route,stage] of [[0,0],[0,3],[3,2],[6,1],[6,4],[12,5],[25,4],[40,5]]){
 const r=await p.evaluate(async([route,stage])=>{const q=__quest,s=q.save();s.route=route;s.gates=1;q.closeAll();for(let j=0;j<Math.ceil(stage/2);j++)for(let i=0;i<=route;i++)q.learn(i);q.play("ladrillos",2);for(let i=0;i<60&&!q.session?.();i++)await new Promise(f=>setTimeout(f,50));
  const c=q.session(),o={n:0,pic:0,modes:{},bad:[]};let last=null;const sp=c.setPrompt;c.setPrompt=function(x){last=x;return sp.call(this,x)};
  for(let i=0;i<300;i++){last=null;const x=c.round(3,{speak:false});if(!x)break;const t=x.target;o.n++;o.modes[x.mode]=(o.modes[x.mode]||0)+1;if(t.emoji){o.pic++;if(x.mode==="w2e"||x.mode==="e2w")o.bad.push(t.es+" asked with words: "+x.options.map(w=>w.es+w.emoji).join(" / "));else if(last&&(last.sub||last.en&&x.mode==="p2w"))o.bad.push(t.es+" shows English beside its picture")}}
  c.setPrompt=sp;return o},[route,stage]);
 faults+=r.bad.length;console.log(`stop ${route} stage ${stage}: ${r.n} rounds, ${Math.round(100*r.pic/r.n)}% about a word with a picture`,JSON.stringify(r.modes),r.bad.length?"FAULT "+r.bad.length+" "+[...new Set(r.bad)].slice(0,4).join(" | "):"ok")}
console.log("faults:",faults);await b.close()})().catch(e=>{console.log("FAIL",e.message.slice(0,300));process.exit(1)});
