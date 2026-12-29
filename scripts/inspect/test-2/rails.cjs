// WebKit diagnostic. Compare physical rotate key with the final rendered
// written board, independent of where the answer is supposed to be.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT||'docs/test-evidence-2/rails';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:560},serviceWorkers:'block'});
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;q.closeAll();q.learn(0);q.save().gender='girl';
   const bank=q.words.filter(w=>!w.emoji&&w.es.length<=14&&/^[a-z]{9,11}$/.test(w.en)).slice(0,12);
   if(bank.length<5)throw Error('Missing fixture');
   for(const w of bank)for(let j=0;j<3;j++)q.study(w.id);
   window.startRail=id=>{q.closeAll();q.launch(id,bank,undefined,7,true,false,q.backpack(bank,30))};
  });
  for(const size of (process.env.SIZES||'375x560,360x640,430x790,741x323').split(',')){
   const [width,height]=size.split('x').map(Number);
   await p.setViewportSize({width,height});
   for(const id of ['gemas','pildoras','bloques','columnas']){
    await p.evaluate(id=>startRail(id),id);
    await p.waitForFunction(()=>__quest.ready()&&__quest.plates().length===3);
    await p.waitForTimeout(680);
    const result=await p.evaluate(()=>{
     const cv=__quest.engine.canvas,r=cv.getBoundingClientRect(),a=__quest.plates().slice().sort((a,b)=>a.x-b.x).at(-1);
     const k=r.width/cv.width,j=r.height/cv.height;
     const x=r.left+k*a.x,y=r.top+j*a.y;
     const t=document.querySelector('#arcade-controls [data-dir=up]'),u=t.getBoundingClientRect();
     function covered(w,h){
      let pixels=0;
      for(let px=Math.ceil(x-w);px<=x+w;px+=1)for(let py=Math.ceil(y-h);py<=y+h;py+=1)
       if(px>=u.left&&py>=u.top&&px<=u.right&&py<=u.bottom&&t.contains(document.elementFromPoint(px,py)))pixels++;
      return pixels;
     }
     return {label:a.label,board:a.board&&covered(a.board[0]*k,a.board[1]*j),text:covered(a.w*k/2,a.h*j*.42),
      x:Math.round(x),y:Math.round(y),font:Math.round(a.fs*k),top:Math.round(u.top),left:Math.round(u.left)};
    });
    console.log(JSON.stringify({id,width,height,...result}));
    if(result.board!==0||result.text)process.exitCode=1;
    await p.screenshot({path:out+'/'+id+'-'+width+'.jpg',quality:89});
   }
  }
 }finally{await b.close()}
})();
