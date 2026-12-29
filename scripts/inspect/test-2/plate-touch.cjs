// Reuse the real-clock contact launch policy, sampling the full reported
// picture/text rectangle. Verify the browser's actual hit target for every
// pixel where a key bounding box could intersect the answer. Count centers
// separately. Save every flagged view for inspection.
const {webkit}=require('playwright'), {roster}=require('../../qa/game-contract.cjs'), fs=require('node:fs');
const env=process.env, out=env.OUT,ids=process.argv.length>2?process.argv.slice(2):roster;
fs.mkdirSync(out,{recursive:true});
function look(){
 const q=window.__quest, c=q.engine.canvas, r=c.getBoundingClientRect(), sx=r.width/c.width,sy=r.height/c.height;
 const buttons=[...document.querySelectorAll('#arcade-controls button,#pal-power,#pal-thumbs button')].map(b=>[b,b.getBoundingClientRect()]);
 return q.plates().map(a=>{
  const x=r.left+a.x*sx,y=r.top+a.y*sy,w=a.w*sx/2,h=a.h*sy/2,hit=document.elementFromPoint(x,y);
  const stolen=[];
  for(const [b,u] of buttons){
   if(u.right<x-w||u.left>x+w||u.bottom<y-h||u.top>y+h)continue;
   let count=0,point;
   for(let i=Math.ceil(Math.max(u.left,x-w));i<=Math.min(u.right,x+w);i++)
    for(let j=Math.ceil(Math.max(u.top,y-h));j<=Math.min(u.bottom,y+h);j++){
     if(b.contains(document.elementFromPoint(i,j))){
      if(!point || Math.hypot(i-x,j-y)<Math.hypot(point[0]-x,point[1]-y))point=[i,j];
      count++;
     }
    }
   if(count)stolen.push({key:b.dataset.dir||b.id,count,point,center:b.contains(hit)});
  }
  return {label:a.label,pic:a.pic,x:Math.round(x),y:Math.round(y),w:Math.round(2*w),h:Math.round(2*h),stolen};
 });
}
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({viewport:{width:375,height:560},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  p.on('pageerror',e=>{console.error(e);process.exitCode=2});
  await p.goto(env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;q.closeAll();q.learn(0);q.save().gender='girl';
   // Existing words with multiple short lines and no painting.
   window.bank=q.words.filter(w=>!w.emoji&&w.es.length<=14&&w.en.split(/[,;(]/)[0].trim().split(/\s+/).length>=3).slice(0,18);
   for(const w of bank)for(let j=0;j<3;j++)q.study(w.id);
  });
  for(const size of (env.SIZES||'375x560').split(',')){
   const [width,height]=size.split('x').map(Number);
   await p.setViewportSize({width,height});
   for(const id of ids)for(let rep=1;rep<=Number(env.REPEAT||1);rep++)for(const kind of (env.KIND||'photo,ink').split(',')){
    await p.evaluate(([id,kind])=>{
     const q=__quest;q.closeAll();
     const words=kind==='ink'&&id!=='frases'?window.bank:q.words.filter(w=>w.emoji).slice(0,60);
     if(id==='aventura')q.pickLevel(1,4,words);
     else if(kind==='ink'&&id!=='frases')q.launch(id,words,undefined,8,true,false,q.backpack(words,30));
     else q.play(id,words,undefined,8);
    },[id,kind]);
    await p.waitForFunction(()=>__quest.ready()&&__quest.session(),null,{timeout:32000});
    await p.waitForTimeout(Number(env.DELAY||1250));
    const plates=await p.evaluate(look),flag=plates.some(a=>a.stolen.length);
    const result={id,size,rep,kind,plates,flag};
    if(flag||env.PHOTO)await p.screenshot({path:out+'/'+[id,size,kind,rep].join('-')+'.jpg',quality:92});
    if(flag)process.exitCode=1;
    console.log(JSON.stringify(result));
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
