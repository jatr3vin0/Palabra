// Diagnostic WebKit contact sheets. Preserve layout and the loading gate. Advance
// the scene in 40 ms steps, painting at intervals as in plates-clear.cjs.
// Does not solve questions. This measures samples, not playability or latency.
const {webkit}=require('playwright'),fs=require('node:fs'),{roster}=require('../../qa/game-contract.cjs');
const out=process.env.OUT||'docs/test-evidence-2/glass';
const url=process.env.QUEST_URL||'http://127.0.0.1:8212/';
const ids=process.argv.length>2?process.argv.slice(2):roster;
fs.mkdirSync(out,{recursive:true});
async function run(b,view){
 const [width,height]=view==='p'?[360,640]:[741,323];
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 let errors=[];
 p.on('pageerror',e=>errors.push(e.message.slice(0,140)));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(-85))});
 await p.goto(url);
 await p.waitForFunction(()=>window.__quest);
 await p.evaluate(()=>{
   const q=__quest;
   q.closeAll();q.learn(0);
   Object.assign(q.save(),{gender:'boy',stage:1,muted:true});
   const plain=q.words.filter(w=>!w.emoji && w.es.length<=14 && w.en.split(/[,;(]/)[0].length>=9);
   const words=plain.filter((w,i)=>plain.findIndex(x=>w.es===x.es||w.en===x.en)===i).slice(0,24);
   for (const w of words)for(let i=0;i<3;i++)q.study(w.id);
   window.begin=async (id,l)=>{
    q.closeAll();
    const girl=l%2===0, gear=l>=9?8:0;
    Object.assign(q.save(),{gender:girl?'girl':'boy',stage:gear?3:1,gear:Object.fromEntries(['sword','helmet','shoes','belt','shield','breastplate'].map(k=>[k,gear]))});
    const ink=[4,7,10].includes(l)&&id!=='frases', bank=ink?words.slice(l,l+12):q.words.filter(w=>w.emoji).slice(0,60);
    if(id==='aventura')q.pickLevel(Math.floor((l-1)/4),(l-1)%4,bank);
    else if(ink)q.launch(id,bank,undefined,l,true,false,q.backpack(bank,30));
    else q.play(id,bank,undefined,l);
    let e=q.engine,c=q.session(),s=c.scene;
    cancelAnimationFrame(e.raf);
    const wait=n=>new Promise(r=>setTimeout(r,n));
    await wait(35);
    cancelAnimationFrame(e.raf);
    const start=Date.now();
    while(e.gate&&!e.gate.open && Date.now()-start<32000){e.paint(performance.now());await wait(12)}
    if(!e.gate?.open && e.gate)throw Error('stuck gate');
    let now=performance.now(), samples=0, flags=[],count=0;
    // Adapt the luminance thresholds from safari.py to canvas backing pixels.
    const inspect=()=>{
     let g=e.g, cv=g.canvas;
     for(const a of q.plates()){
      const w=Math.round(a.w),h=Math.round(a.h),x=Math.round(a.x-w/2),y=Math.round(a.y-h/2);
      if(w<6||h<5)continue;
      if(x<0||y<0||x+w>cv.width||y+h>cv.height){if(!a.pic)flags.push('edge '+a.label);continue}
      const data=g.getImageData(x,y,w,h).data;let ink=0;
      for(let j=0;j<data.length;j+=4){
       const m=(data[j]*3+data[j+1]*6+data[j+2])/10;
       if(a.pic ? m<215||Math.max(data[j],data[j+1],data[j+2])-Math.min(data[j],data[j+1],data[j+2])>50 : m<130)ink++;
      }
      count++;
      if(ink/(w*h)<(a.pic?.06:.035))flags.push('light '+a.label)
     }
    };
    for(let i=1;i<=210;i++){
     e.t+=.04;now+=40;c.tick(.04);s.update(.04);c.fx.update(.04);
     if(i%10===0){
      e.paint(now);await wait(6);
      if(i>=60&&(q.plates().length>=2||i>=120||['frases','adivina','crucigrama','ahorcado','deletrea','parejas'].includes(id))){
       if(++samples>=2)break;
      }
     }
     if(c.over)break;
    }
    await wait(60);
    for(let j=0;j<2;j++){e.paint(now+j*20);await wait(14)}
    inspect();
    return {id,l,ink,seconds:+(c.t||0).toFixed(2),count,flags,ended:c.over,screen:document.body.dataset.screen,fonts:document.fonts.status};
   }
 });
 for(const id of ids){
  for(let l=1;l<=10;l++){
   const name=out+'/'+id+'-'+view+'-'+l;
   if(fs.existsSync(name+'.jpg'))continue;
   const r=await p.evaluate(([id,l])=>begin(id,l),[id,l]);
   await p.screenshot({path:name+'.jpg',quality:86});
   console.log(JSON.stringify({...r,view,errors:errors.splice(0)}));
  }
 }
 await p.context().close();
}
(async()=>{const b=await webkit.launch();try{await Promise.all(['p','l'].map(v=>run(b,v)))}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
