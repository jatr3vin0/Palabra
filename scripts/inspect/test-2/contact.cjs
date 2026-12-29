// WebKit, real clock. Observer only: project the painted plates onto the CSS
// viewport and check what would receive an actual tap. No answer key or solver.
// OUT=... REPEAT=3 node scripts/inspect/test-2/contact.cjs aventura
const {webkit}=require('playwright'), {roster}=require('../../qa/game-contract.cjs'), fs=require('node:fs');
const env=process.env, out=env.OUT||'docs/test-evidence-2/contact';
const ids=process.argv.length>2?process.argv.slice(2):roster;
const levels=(env.LEVELS||'8').split(',').map(Number);
const sizes=(env.SIZES||'741x323').split(',').map(x=>x.split('x').map(Number));
fs.mkdirSync(out,{recursive:true});
function look(){
 const q=window.__quest, c=q.engine.canvas, r=c.getBoundingClientRect(), sx=r.width/c.width,sy=r.height/c.height;
 const plates=q.plates().map(a=>{
  const x=r.left+a.x*sx,y=r.top+a.y*sy,hit=document.elementFromPoint(x,y);
  const block=hit?.closest('#arcade-controls button,#pal-power,#pal-thumbs button');
  return {x:Math.round(x),y:Math.round(y),w:Math.round(a.w*sx),h:Math.round(a.h*sy),
    ...(block?{control:block.dataset.dir||block.id||'button'}:{})};
 });
 return {plates,screen:document.body.dataset.screen};
}
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({viewport:{width:741,height:323},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  p.on('pageerror',e=>{console.error(e);process.exitCode=1});
  await p.goto(env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0);__quest.save().gender='girl'});
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   for(const id of ids)for(const l of levels)for(let rep=1;rep<=+(env.REPEAT||1);rep++){
    await p.evaluate(([id,l])=>{
     const q=__quest; q.closeAll();
     const bank=q.words.filter(w=>w.emoji).slice(0,60);
     if(id==='aventura')q.pickLevel(Math.floor((l-1)/4),(l-1)%4,bank);
     else q.play(id,bank,undefined,l);
    },[id,l]);
    await p.waitForFunction(()=>__quest.ready()&&__quest.session());
    await p.waitForTimeout(+(env.DELAY||2300));
    const data=await p.evaluate(look);
    const blocked=data.plates.some(a=>a.control);
    if(blocked||env.PHOTO)await p.screenshot({path:out+'/'+[id,l,width,height,rep].join('-')+'.jpg',quality:92});
    console.log(JSON.stringify({id,l,width,height,rep,...data,blocked}));
    if(blocked||data.screen!=='play'||(id==='aventura'&&data.plates.length!==3))process.exitCode=1;
   }
  }
 }finally{await b.close()}
})();
