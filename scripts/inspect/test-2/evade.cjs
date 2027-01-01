// Diagnostic. Navigate the relays with an observer then deliberately miss the
// exposed final one. Does the first clear-air tap actually steer the plane?
// Uses a stock WebKit clock, no session writes or answer injection.
const {webkit}=require('playwright'),fs=require('node:fs');
const out=process.env.OUT||'docs/test-evidence-2/evade';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await webkit.launch();
 try{
  const p=await browser.newPage({viewport:{width:375,height:560},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0)});
  const assess=()=>p.evaluate(()=>{
   const q=__quest,c=q.session(),s=c.scene.dbg(),cv=q.engine.canvas,r=cv.getBoundingClientRect();
   const {signal,guard,sector,scroll,plane,dest,cycle}=s;
   const plates=q.plates();
   let tap;
   if(signal&&plates.length===3){
    let lane=signal.options.indexOf(signal.target);
    if(c.progress===7&&!c.wrong)lane=(lane+1)%3;
    const a=plates[lane];tap=[r.left+r.width*a.x/cv.width,r.top+r.height*a.y/cv.height];
   }
   return {t:+c.t.toFixed(2),tap,x:Math.round(plane.x),y:Math.round(plane.y),dest:Math.round(dest.x),hp:c.lives,
     guard,sector,scroll:Math.round(scroll),cycle:+cycle.toFixed(2),cruising:c.cruising,progress:c.progress,wrong:c.wrong,correcting:c.correcting,over:c.over};
  });
  const fire=p.locator('#arcade-controls [data-dir=up]');
  // The simulated pilot sometimes loses his hearts before the moment that is measured (slow computer). Such a flight says nothing about the steering: fly again, three times at most.
  for(let i=1,flights=1;i<=Number(process.env.REPEAT||1);i++,flights++){
   await p.evaluate(()=>{
    const q=__quest;q.closeAll();q.play('zona',q.words.filter(w=>w.emoji).slice(0,36),undefined,10);
   });
   await p.waitForFunction(()=>__quest.ready()&&__quest.plates().length===3,null,{timeout:120000});
   const shots=async stage=>p.screenshot({path:out+'/'+i+'-'+stage+'.jpg',quality:90});
   let last,trail=[],moved=false,miss=false;
   const start=Date.now();
   // Keep the original wall budget for reaching and measuring the final
   // relay. Exclude only observed free play, at most seven 16 s windows
   // at half speed. A stalled flight is still bounded by the outer check.
   let sampled=start,playing=false,freeMs=0;
   while(Date.now()-start<132000+Math.min(freeMs,7*32000)){
    await p.waitForTimeout(160);
    const s=await assess();
    const now=Date.now();
    if(playing&&s.cruising)freeMs+=now-sampled;
    sampled=now;playing=s.cruising;
    if(s.over){trail.push(s);break}
    if(s.correcting){if(!miss){await shots('error');miss=true}continue}
    if(s.wrong&&s.progress===7&&!s.guard&&!s.tap&&s.scroll>1930){
     await shots('released');
     const x=s.x<360?325:50;
     const clear=await p.evaluate(x=>document.elementFromPoint(x,300)===__quest.engine.canvas,x);
     if(!clear)throw Error('obstructed point');
     trail.push({x,y:300},s);
     await p.touchscreen.tap(x,300);
     for(let f=0;f<60;f++){ // half a second of the GAME's clock: a busy computer paints that in several seconds
      await p.waitForTimeout(110);const v=await assess();trail.push(v);
      if(v.over||(f>4&&v.t-s.t>=.5))break;
      if(f===3)await shots('response');
     }
     const v=trail.at(-1);
     moved=!v.over&&(x<188?v.x<235&&v.dest<155:v.x>485&&v.dest>565);
     break;
    }
    if(s.tap&&s.t-last<1.55)continue;
    if(s.tap){await p.touchscreen.tap(...s.tap);last=s.t;trail.push(s)}
    else if(s.guard&&s.scroll>1930&&s.cycle>=1.2){
     const btn=await fire.boundingBox();
     if(btn)await p.touchscreen.tap(btn.x+btn.width/2,btn.y+btn.height/2);
    }
   }
   const measured=trail.some(s=>s.y===300);
   if(!measured&&flights<3){console.log('not measured, flight '+flights);i--;continue}
   console.log(JSON.stringify({i,miss,moved,measured,trail}));
   if(!miss||!moved)process.exitCode=1;
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
