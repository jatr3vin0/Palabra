// QUEST_URL=... node scripts/inspect/size-life.cjs output-directory [game ids...]
// Capture real phone frames. Use the same save, vocabulary seed and simulated time for comparisons.
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
const [, ,dir,...only]=process.argv;
fs.mkdirSync(dir,{recursive:true});
async function capture(b){
  const profile={viewport:{width:393,height:750},hasTouch:true,isMobile:true,serviceWorkers:"block"};const p=await b.newPage(profile);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const init=()=>{
    let t=0,n=0,q=new Map();
    performance.now=()=>t;
    window.requestAnimationFrame=f=>{q.set(++n,f);return n};
    window.cancelAnimationFrame=i=>q.delete(i);
    window.advance=()=>{
      const old=q;q=new Map();t+=1000/60;
      for(const f of old.values())f(t);
    };
    setInterval(()=>{if(!window.manual)advance()},16);
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(im,...a){
      if(window.bounds && this.canvas.isConnected && a.length>=4){
        const m=this.getTransform(),r=this.canvas.getBoundingClientRect(),[x,y,w,h]=a.slice(-4);
        const name=(im.src||'canvas').split('/').slice(-3).join('/');
        bounds.push([name,Math.round(Math.hypot(m.c,m.d)*h*r.height/this.canvas.height),Math.round((m.e+m.a*(x+w/2)+m.c*(y+h/2))*r.width/this.canvas.width+r.left),Math.round((m.f+m.b*(x+w/2)+m.d*(y+h/2))*r.height/this.canvas.height+r.top)]);
      }
      return draw.call(this,im,...a);
    };
  };
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  const games=await p.evaluate(()=>__quest.games);
  assert.equal(new Set(games).size,55);
  let next=0;
  const queue=(only.length?only:games).flatMap(g=>[1,5,10].map(l=>[g,l]));
  async function worker(){
    while(next<queue.length){
      const [id,level]=queue[next++];
      const tab=await b.newPage(profile);await tab.addInitScript(init);
      tab.on("pageerror",e=>errors.push(id+" "+e.message));
      await tab.goto(process.env.QUEST_URL);
      await tab.waitForFunction(()=>window.__quest);
      await tab.evaluate(([id,level])=>{
        const q=__quest,s=q.save();
        let seed=1097+level;
        Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
        Object.assign(s,{gender:"boy",stage:2,muted:true});
        q.closeAll();for(let k=0;k<4;k++)q.learn(k);
        if(id==="aventura")q.pickLevel(Math.floor((level-1)/4),(level-1)%4);
        else q.play(id,undefined,undefined,level);
      },[id,level]);
      await tab.waitForFunction(id=>__quest.session()?.def.id===id && __quest.ready(),id);
      if(id==="frases") await tab.waitForFunction(()=>!document.querySelector('[data-meet=sentence][open]'),null,{polling:100});
      const measured=await tab.evaluate(async id=>{
        window.manual=true;
        for(let k=0;k<(["simon","carriles","invasores","zona"].includes(id)?46:24);k++){for(let j=0;j<8;j++)advance();await new Promise(r=>setTimeout(r,12))}
        window.bounds=[];advance();
        return bounds;
      },id);
      const file=dir+"/"+id+"-"+level;
      fs.writeFileSync(file+".json",JSON.stringify(measured));
      await tab.screenshot({type:"jpeg",quality:91,path:file+".jpg"});
      await tab.close();console.log(id,level);
    }
  }
  await Promise.all(Array.from({length:4},worker));
  assert.deepEqual(errors,[]);
  fs.writeFileSync(dir+"/games.json",JSON.stringify(games));
}
(async()=>{const b=await chromium.launch();try{await capture(b)}finally{await b.close()}})();
