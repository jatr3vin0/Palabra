// how much memory the page takes in the iPhone engine: every second, for every page
const pw=require('playwright'),{execSync}=require('child_process');const procs=()=>execSync('ps -eo rss,comm').toString().trim().split('\n').slice(1).map(l=>l.trim().split(/\s+/)).filter(([,c])=>/WPE|WebKit|MiniBr|chrome|headless/i.test(c)).reduce((o,[r,c])=>(o[c]=(o[c]||0)+r/1024,o),{});
const say=(n)=>{const o=procs(),f=execSync('free -m').toString().split('\n')[1].split(/\s+/);console.log(n.padEnd(34),Object.entries(o).map(([k,v])=>k+' '+Math.round(v)).join(', '),'| free',f[6])};
(async()=>{const b=await pw[process.env.ENG||'webkit'].launch();const D=+(process.env.DPR||2);const c=await b.newContext({viewport:{width:393,height:750},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:D}),p=await c.newPage();p.setDefaultTimeout(40000);
say('empty');await p.goto(process.env.QUEST_URL);await p.waitForFunction(()=>window.__quest);say('title');
await p.evaluate(()=>{const q=__quest;q.fresh(20);Object.assign(q.save(),{gender:'girl',stage:3,basics:1});q.closeAll();q.setRoute(40)});
for(const n of ['hub','world','missions','bakery','celeste','shop','camino','league','hub','world']){await p.evaluate(n=>{__quest.closeAll();n==='hub'?__quest.hub():__quest.engage(n)},n);for(const s of [2,4,8,12]){await p.waitForTimeout(s===2?2000:4000);say(`${D}x ${n} after ${s} s`)}}
for(const g of ['carriles','vuela','calle']){await p.evaluate(g=>{const q=__quest;q.closeAll();q.play(g,q.words.filter(w=>w.emoji).slice(0,60),undefined,5)},g);for(const s of [3,8,13]){await p.waitForTimeout(s===3?3000:5000);say(`${D}x game ${g} after ${s} s`)}}
process.exit(0)})().catch(e=>{console.log('END',e.message);process.exit(1)});
