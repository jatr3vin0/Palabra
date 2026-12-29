// Real WebKit companion to plates-clear. Sample eight seconds at a normal clock.
// Capture the worst lettering overlap, and the final settled frame on screen.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT||'docs/test-evidence-2/written';
fs.mkdirSync(out,{recursive:true});
function observe(){
 const q=__quest,canvas=q.engine.canvas;
 const start=performance.now(),rows=[];
 let worst=0,proof;
 return new Promise(resolve=>{
  function check(){
   const elapsed=Math.round(performance.now()-start),a=q.plates();
   if(a.length>=2){
    const k=canvas.getBoundingClientRect().width/canvas.width;
    let f=0,by,cut=0,shift=0,small=100;
    for(const [i,p] of a.entries()){
     if(p.pic||!p.w||!p.h)continue;
     const [l,t,r,b]=[p.x-p.w/2,p.y-p.h*.36,p.x+p.w/2,p.y+p.h*.36];
     cut=Math.max(cut,(-l)/p.w,(r-canvas.width)/p.w);
     shift=Math.max(shift,Math.abs((p.mid??p.x)-p.x)*k);
     small=Math.min(small,(p.fs||100)*k);
     for(const other of a.slice(i+1)){
      const [w,h]=other.board||[other.w/2,other.h/2];
      const area=Math.max(0,Math.min(other.x+w,r)-Math.max(other.x-w,l))*Math.max(0,Math.min(other.y+h,b)-Math.max(other.y-h,t));
      const value=area/((r-l)*(b-t));
      if(value>f){f=value;by=[p.label,other.label]}
     }
    }
    if(f+cut>worst+.03){
     worst=f+cut;
     proof=canvas.toDataURL('image/jpeg',.86).split(',')[1];
    }
    rows.push({elapsed,f,cut,shift,small,by});
   }
   if(elapsed<8000)return setTimeout(check,85);
   resolve({n:rows.length,first:rows[0]?.elapsed,over:rows.filter(r=>r.f>.03).length,cut:rows.filter(r=>r.cut>.03).length,
    low:rows.filter(r=>r.small<9).length,maxShift:Math.round(Math.max(0,...rows.map(r=>r.shift))),peak:rows.sort((a,b)=>b.f+b.cut-a.f-a.cut)[0],proof});
  }
  check();
 });
}
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:640},serviceWorkers:'block'});
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;q.closeAll();q.learn(0);
   Object.assign(q.save(),{gender:'girl',stage:1});
   const plain=q.words.filter(w=>!w.emoji&&w.es.length<=14&&w.en.split(/[,;(]/)[0].length>=9);
   const words=plain.filter((w,i)=>plain.findIndex(x=>w.es===x.es||w.en===x.en)===i).slice(0,24);
   for(const w of words)for(let i=0;i<3;i++)q.study(w.id);
   window.openInk=({id,l})=>{
    q.closeAll();const bank=words.slice(l,l+12);
    q.launch(id,bank,undefined,l,true,false,q.backpack(bank,30));
   };
  });
  for(const [width,height] of [[360,640],[741,323]]) {
   await p.setViewportSize({width,height});
   for(const id of process.argv.slice(2)){
    const l=id==='escuadron'||id==='gemas'?7:4;
    await p.evaluate(a=>openInk(a),{id,l});
    await p.waitForFunction(()=>__quest.ready());
    const {proof,...stats}=await p.evaluate(observe);
    const name=out+'/'+id+'-'+width;
    if(proof)fs.writeFileSync(name+'-peak.jpg',Buffer.from(proof,'base64'));
    await p.screenshot({path:name+'-late.jpg',quality:89});
    console.log(JSON.stringify({id,l,width,...stats}));
   }
  }
 }finally{await b.close()}
})();
