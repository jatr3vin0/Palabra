// THE GENTLE START, PLAYED (bible §12, step 5i): a child who knows no Spanish opens each of the 55 games, in the real app, goes through the lesson and then plays.
//   QUEST_URL=http://127.0.0.1:8160/ node scripts/inspect/taught.cjs <p|l> <part>/<parts> [levels, e.g. 1,5,10] [id,id]
// Must be 0: a word asked that he had never met · a line spoken with a word in it that he had never met (what is said about the word that is asked just now does not count, nor a line that was explained with its picture under the word: games/caption.ts) · a lesson with more than 8 things ·
// a lesson that gets stuck or has an empty picture · Prints one line per game and level: the things the lesson showed, its seconds, the words asked, the lines spoken, FAULTS.
const {chromium}=require("playwright");const [,,O="p",part="0/1",LV="1",only]=process.argv,[a,b_]=part.split("/").map(Number),[W,H]=O==="p"?[393,750]:[741,323],route=+(process.env.ROUTE||0);
(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:1});const p=await x.newPage();const errs=[];let cur="";p.on("pageerror",e=>errs.push(cur+": "+e.message));
// a fast clock (as in games.cjs) and a voice that is done at once; timers of the lesson run eight times as fast
await p.addInitScript(()=>{window.__palabraQA=true;const st=window.setTimeout.bind(window);window.wait_=ms=>new Promise(r=>st(r,ms));window.setTimeout=(f,ms,...a)=>st(f,ms>60?ms/6:ms,...a);let vt=1000,q=[],id=0;performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push([++id,f]);return id};window.cancelAnimationFrame=i=>{q=q.filter(x=>x[0]!==i)};window.frames_=(n,dt=16.7)=>{while(n--){vt+=dt;const c=q;q=[];for(const [,f] of c)f(vt)}};setInterval(()=>{if(!window.manual)frames_(3,33)},16);
 HTMLMediaElement.prototype.play=function(){setTimeout(()=>{this.dispatchEvent(new Event('playing'));setTimeout(()=>{this.onended&&this.onended(new Event('ended'));this.dispatchEvent(new Event('ended'))},20)},2);return Promise.resolve()}});
await p.goto(process.env.QUEST_URL);await p.waitForFunction(()=>window.__quest);const ids=(only?only.split(","):await p.evaluate(()=>[...__quest.games])).filter((_,i)=>i%b_===a);let faults=0,n=0;
for(const id of ids)for(const lv of LV.split(",").map(Number)){cur=id;n++;
 const r=await p.evaluate(async([id,lv,route])=>{const q=__quest,S=q.save(),wait=wait_;
  const c0=q.session();if(c0&&!c0.over)[...document.querySelectorAll('button')].find(e=>e.ariaLabel==='Salir')?.click();await wait(60);
  // a fresh child: nothing met, nothing heard, no lesson told
  q.closeAll();q.fresh(route);manual=false;const log=()=>window.__palabraSpeak||[],n0=(log().at(-1)?.n)??-1,spoken=()=>log().filter(e=>e.n>n0);
  const seen=[],fault=[],t0=performance.now();let asked=[],lines=0,told_=0;q.captions.length=0;let strange=[];
  if(id==='aventura')q.pickLevel(0,lv-1,undefined,false);else q.launch(id,undefined,undefined,lv);await wait(120);
  for(let i=0;i<400;i++){const m=document.querySelector('[data-meet]');if(!m){if(q.session()&&!q.session().over)break;await wait(20);continue}const ph=m.dataset.meet,now=m.dataset.now;const k=ph+':'+now;if(!seen.includes(k)&&(now||ph==='how'))seen.push(k);
   for(const im of m.querySelectorAll('img'))if(im.complete&&!im.naturalWidth)fault.push('empty picture '+im.src.slice(-30));
   if(ph==='basics'){const el=m.querySelector(`[aria-label="${now}"]`);el?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));await wait(60);el?.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))}
   else if(ph==='see')m.querySelector('[data-word]')?.click();else if(ph==='find')m.querySelector(`[data-find="${now}"]`)?.click();else if(ph==='how'){for(const e of m.querySelectorAll('[data-how]'))if(!seen.includes('how:'+e.dataset.how))seen.push('how:'+e.dataset.how);if(i%6===5)m.querySelector('[aria-label="Jugar"]')?.click()}await wait(60)}
  if(document.querySelector('[data-meet]'))fault.push('the lesson never ends: '+document.querySelector('[data-meet]').dataset.meet);
  const secs=Math.round((performance.now()-t0)/1000),lesson=new Set(seen.map(s=>s.split(':')[1]).filter(Boolean)),things=new Set(seen.filter(s=>/^(see|basics)/.test(s))).size;if(things>8)fault.push('a lesson of '+things+' things');
  const c=q.session();if(!c)return {err:'no game',seen,secs};for(let i=0;i<90&&q.ready&&!q.ready();i++)await wait(100);
  const nL=(log().at(-1)?.n)??-1,told=(line)=>lesson.has(line.toLowerCase().replace(/[¡!¿?.,]/g,''));let last=null,upto=nL;const check=()=>{const w=c.cur;if(w&&w!==last){last=w;asked.push(w.es);if(!q.known(w.id)&&!lesson.has(w.es))fault.push('ASKED '+w.es)}
   for(const e of log())if(e.n>upto){upto=e.n;lines++;const t=e.text;if(w&&(t===w.es||t.toLowerCase().includes(w.es.toLowerCase())))continue;if(q.captions.includes(t)){told_++;continue}const un=q.met(t).filter(x=>x[1]===0).map(x=>x[0]);if(un.length&&!told(t))strange.push(t+' ['+un.join('|')+']')}};
  manual=true;for(let f=0;f<900&&!c.over;f++){if(f>20&&f%4===0)try{c.scene.listening?.()&&c.scene.resume();c.scene.solve?.()}catch(e){}frames_(1,33);if(f%5===0)check();if(f%25===0)await wait(12)}await wait(60);check();manual=false;
  return {seen,secs,asked,lines,told_,exp:[...q.captions],strange:[...new Set(strange)],fault:[...new Set(fault)],over:c.over}},[id,lv,route]).catch(e=>({err:e.message.slice(0,200)}));
 const bad=[...(r.fault||[]),...(r.strange||[]).map(s=>'SAID '+s),...(r.err?[r.err]:[])];if(bad.length)faults++;
 console.log(`${id} ${O} level ${lv}: lesson ${r.secs}s ${(r.seen||[]).join(' ')} | asked ${(r.asked||[]).length}: ${[...new Set(r.asked||[])].slice(0,9).join(', ')} | lines ${r.lines}, explained ${r.told_}${r.told_?' ('+[...new Set(r.exp)].join(', ')+')':''}${bad.length?'\n   FAULTS '+bad.join(' · '):''}`)}
console.log(`${n} games x levels, ${faults} with a fault`);if(errs.length)console.log("ERR",[...new Set(errs)].slice(0,6));await b.close()})().catch(e=>console.log("FAIL",e.message.slice(0,300)))
