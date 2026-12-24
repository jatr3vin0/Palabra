// A simulated player walks the whole road (road, then 3 games per stop, 30 min a day) with the app's real reward and learning code. → $S/econ_<miss>.json
const {chromium}=require("playwright"),fs=require("fs");(async()=>{const b=await chromium.launch();await Promise.all([.05,.2].map(async miss=>{const p=await b.newPage({viewport:{width:393,height:750}});await p.addInitScript(()=>{const D=Date.now.bind(Date);window.skew=0;Date.now=()=>D()+skew});await p.goto("http://127.0.0.1:8150/");await p.waitForFunction(()=>window.__quest);
const r=await p.evaluate(async miss=>{const q=__quest,s=q.save();s.gender='boy';s.muted=true;s.gates=1;s.told=Object.fromEntries(q.games.map(g=>[g,9]));q.closeAll();const w=ms=>new Promise(r=>setTimeout(r,ms)),out=[];let today=0,games=0;const spend=ms=>{skew+=ms;today+=ms;if(today>18e5){skew+=82e6;today=0}};
 const t0=performance.now();
 for(let i=0;i<41&&performance.now()-t0<95000;i++){
  if(i){spend(24e4);s.route=i;s.coins+=25+45;const st=Math.random()<1-miss*2?3:2;s.stars['camino-'+i]=st;s.plays['camino-'+i]=1}
  const gs=q.stations[i].games||q.stationGames?.(i)||[];
  for(let n=0;n<3;n++){const id=(gs.length?gs[n%gs.length]:q.games[(games*7)%55]);games++;q.closeAll();q.play(id==='aventura'?'parejas':id,undefined,undefined,1);await w(15);const c=q.session();if(!c){out.push('none '+id);continue}
   for(let k=0;k<c.goal&&!c.over;k++){spend(12e4/c.goal);const rd=c.round(3),x=rd.target||rd.word;if(!x)break;if(Math.random()<miss)c.answer(false,100,100,x);if(!c.over)c.answer(true,100,100,x)}
   if(!c.over)Object.getPrototypeOf(c).finishIn.call(c,.01,true);for(let f=0;f<8;f++)c.tick(.3);await w(15)}
  const S3=Object.entries(s.stars);out.push({i,coins:s.coins,met:Object.values(JSON.parse(localStorage.getItem('palabra.quest.mastery.v1')||'{}')).filter(x=>x.right>0).length,learned:Object.values(JSON.parse(localStorage.getItem('palabra.quest.mastery.v1')||'{}')).filter(x=>x.box>=2).length,plays:Object.values(s.plays).reduce((a,b)=>a+b,0),stars:S3.reduce((a,[,v])=>a+v,0),g3:S3.filter(([k,v])=>v>=3&&!k.startsWith('camino')).length,r3:S3.filter(([k,v])=>v>=3&&k.startsWith('camino')).length})}
 return out},miss);fs.writeFileSync(process.env.S+`/econ_${miss}.json`,JSON.stringify(r));console.log('miss',miss,r.length,JSON.stringify(r[0]),JSON.stringify(r[13]),JSON.stringify(r[26]),JSON.stringify(r[r.length-1]))}));await b.close()})()
