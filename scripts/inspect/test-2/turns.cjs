// Trace actual control decisions made in the stock Serpiente recovery
// contract. Stop for a painting only after the run has already lost a heart.
const {play}=require('../../qa/game-contract.cjs'),{chromium}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT;
fs.mkdirSync(out,{recursive:true});
const start='const debug = () => scene.dbg();',step='const state = debug();';
const decision='const d = scene.plan(!blind && state.spots.length ? state.spots[pick()] : state.food);';
const src=play.toString();
for(const anchor of [start,step,decision])if(!src.includes(anchor))throw Error('Review contract');
// A separate diagnostic only. Turn again when the fruit is replaced by a
// three-picture choice on the very same movement number. Preserve the stock run.
const source=process.env.NOTICE?src.replace('state.moves !== snakeMove || state.ready',
 'state.moves !== snakeMove || state.ready || (state.spots.length && track.recent.at(-1)?.spots.length===0)'):src;
const player=eval('('+source.replace(start,start+`
 while(engine.gate){engine.paint(performance.now());await new Promise(r=>setTimeout(r,25));}
`).replace('scene.draw(engine.g);','engine.paint(performance.now());')
.replace(decision,decision+`
  const opposite=['right','down','up','left'][state.heading]===d&&state.body.length>1;
  const point={t:+c.t.toFixed(2),choice:d,opposite,move:state.moves,
   body:state.body.slice(),dir:state.heading,food:state.food,goal:state.spots.length?state.spots[pick()]:state.food,
   spots:state.spots.slice(),extra:state.extra,zone:state.zone,ready:state.ready};
  track.recent.push(point);if(track.recent.length>6)track.recent.shift();
  if(opposite){track.count++;if(!track.example)track.example=point}
`).replace(step,step+`
 if(!state.dead)track.dead=false;
 if(state.dead&&!track.dead){
  track.dead=true;track.collisions.push({lives:c.lives,t:+c.t.toFixed(2),rocks:state.rocks,recent:track.recent.slice()});
  engine.paint(performance.now());
  track.image=engine.g.canvas.toDataURL('image/jpeg',.88).split(',')[1];
 }
`)+')');
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:393,height:750},serviceWorkers:'block'});
  await p.goto(process.env.QUEST_URL);
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;q.closeAll();Object.assign(q.save(),{gender:'girl',stage:2,muted:true});
   q.play('carriles');cancelAnimationFrame(q.engine.raf);q.unlockAll();
   window.sessionPrototype=Object.getPrototypeOf(q.session());window.packs={normal:q.session().pool().slice(0,100)};
  });
  for(let i=1;i<=+(process.env.REPEAT||20);i++){
   await p.evaluate(()=>window.track={collisions:[],recent:[],count:0});
   const r=await p.evaluate(player,{id:'serpiente',level:8,test:'recover',pack:'normal'});
   const {image,collisions,recent,count,example}=await p.evaluate(()=>track);
   if(image)fs.writeFileSync(out+'/'+i+'.jpg',Buffer.from(image,'base64'));
   console.log(JSON.stringify({i,pass:r.pass,seconds:r.seconds,progress:r.progress,error:r.error,count,example,collisions,...(!r.pass?{recent}:{})}));
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
