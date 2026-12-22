const { chromium, webkit }=require("playwright");
const assert=require("node:assert/strict");
const { pathToFileURL }=require("node:url");
const { resolve }=require("node:path");

function trial({mode, pointer}) {
  const q=__quest,c=q.session(),s=c.scene,canvas=q.engine.canvas;
  const state=()=>s.realm().raptor;
  cancelAnimationFrame(q.engine.raf);
  canvas.setPointerCapture=()=>{};
  function tick(){c.tick(1/60);s.update(1/60);c.fx.update(1/60);}
  function until(test,limit,description,drive) {
    for(let i=0;i<limit&&!test()&&!c.over;i++) {
      if(drive&&i%6===0) drive();
      tick();
    }
    if(!test()) throw Error(description+" "+JSON.stringify({lives:c.lives,stage:state()}));
  }
  const solve=()=>s.solve();
  const say=c.say.bind(c);
  const calls=[];
  c.say=(word,...args)=>{if(state())calls.push(word);if(mode!=="silent"||!state())say(word,...args);};
  if(mode==="backlog") {
    const finish=c.finish.bind(c);
    c.finish=won=>{
      if(won&&!state()) for(let i=0;i<12;i++)c.say("mil");
      finish(won);
    };
  }
  until(()=>state()?.time>.05,17500,"native rescue quota must open the Raptor",solve);
  const before={progress:c.progress,correct:c.correct,wrong:c.wrong,lives:c.lives};
  const learned=[...c.practiced.values()].filter(w=>w.right>0).map(w=>w.es);
  if(c.progress!==c.goal) throw Error("Finale opened prematurely");
  const firstOrder=state().word;
  function post(type,x,y) {
    const r=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type,{
      clientX:r.x+r.width*x/720,clientY:r.y+r.height*y/1000,
      pointerId:25,pointerType:pointer,bubbles:true,buttons:type==="pointerup"?0:1,
    }));
  }
  function tap(x,y){post("pointerdown",x,y);post("pointerup",x,y);}
  function steer(x,y) {
    const d=state(), wrap=d.world;
    const delta=((x-d.x+wrap*1.5)%wrap)-wrap/2;
    const horizontal=Math.max(-1,Math.min(1,delta/110));
    const vertical=y-d.y;
    const factor=innerWidth>innerHeight&&innerWidth<1000?innerWidth/(innerHeight*.72):1;
    post("pointerdown",360+horizontal*136/factor,Math.min(869,d.y+35+Math.max(-104,Math.min(104,vertical))));
  }
  function land(marker) {
    const d=state(),gap=Math.abs(((marker.x-d.x+3480)%2320)-1160);
    steer(marker.x,gap>132?511:marker.y);
  }
  function phase(level){until(()=>state().phase===level&&state().time>.15,4500,"earlier physical rescue must finish",solve);}
  function ready(){until(()=>state().ready,260,"the spoken target or fallback never opened");}
  if(mode==="voice"||mode==="backlog") {
    if(state().pulse) tap(610,931);
    window.raptorPhase=next=>{
      phase(next);
      return state().word;
    };
    window.queuePulse=()=>{
      until(()=>state().pulseAt>0,600,"the pulse charge must request the archived line");
      if(state().pulseReady)throw Error("Pulse became ready before its cue");
    };
    window.finishPulse=()=>{
      until(()=>state().pulseReady,620,"the completed recording must arm a physical charge");
      return state().pulse;
    };
  } else if(mode==="wrap"||mode==="rotate") {
    post("pointerdown",527,532);
    until(()=>state().wraps>=1,650,"flight must wrap around the valley",()=>post("pointerdown",527,532));
    if(state().x>600||state().fac!==1) throw Error("Right edge did not wrap to the left");
    const initial=state();
    if(mode==="rotate") window.continueRaptor=()=>{
      if(q.session()!==c||state().x!==initial.x||state().time!==initial.time) throw Error("Rotation lost the valley session");
    };
  } else if(mode==="wrong"||mode==="ring") {
    ready();
    until(()=>state().stage===2,2200,"shoot the carrier and catch the falling passenger",solve);
    const initial=state(), marker=initial.shelters[mode==="wrong"?1-initial.side:initial.side];
    until(()=> mode==="wrong"?state().misses>0:Math.abs(state().x-marker.x)<64&&Math.abs(state().y-marker.y)<48,
      1160,"fly over the ridge then descend to the intended shelter",()=>land(marker));
    post("pointerup",360,520);
    if(mode==="wrong") {
      if(c.lives!==before.lives-1||state().word!==initial.word||state().stage!==2) throw Error("Wrong refuge lost the word or the passenger");
    } else {
      if(state().phase!==0||state().inside||state().landings) throw Error("The high ring could be skipped");
      until(()=>state().phase===1,1900,"cross the real high ring and land",solve);
    }
  } else if(mode==="pulse") {
    phase(1);ready();
    // Wait outside gun range until the carrier has dropped live nets.
    until(()=>state().snares.length>0,480,"visible timed nets must drop");
    if(!state().pulse) until(()=>state().pulse>0,720,"touch the pulse ring",()=>{
      const p=state().aid;steer(p.x,p.y);
    });
    if(!state().net) throw Error("Approach stripped nets before pulsing");
    const carrier=state().carrier;
    until(()=>Math.abs(((state().carrier.x-state().x+3480)%2320)-1160)<440,
      500,"bring pulse within genuine rescue distance",()=>steer(carrier.x,carrier.y-125));
    post("pointerup",360,500);
    tap(610,933);
    if(state().net||state().clears!==1||state().armedBursts!==1) throw Error("Pulso did not clear the actual nets");
    until(()=>state().phase===2,3200,"rescue the second rider after the net break",solve);
  } else if(mode==="missed") {
    ready();
    until(()=>state().stage===1,1700,"shoot down the carrier without collecting a rider",solve);
    post("pointerdown",360,306);
    until(()=>state().recaptures>0,1500,"abandoned traveler must be recaptured",()=>post("pointerdown",360,306));
    post("pointerup",360,306);
    if(state().stage!==0||state().landings||state().catches) throw Error("Abandonment advanced the rescue");
    until(()=>state().stage===2,2100,"the same traveler must be recoverable",solve);
    if(state().word!==calls[0]) throw Error("Recapture changed its order");
  } else if(mode==="climax") {
    phase(2);
    until(()=>state().stage===3,3900,"last rescue must open physical extraction",solve);
    if(c.over||state().won||state().landings!==3||state().hits<12) throw Error("The Raptor did not complete all three rescues");
    const exit=state().exit;
    until(()=>c.over&&c.endWin,1580,"fly to the exit under fire",()=>steer(exit.x,exit.y));
    if(!state().won) throw Error("Victory was granted before reaching the exit");
  } else if(mode==="silent") {
    if(state().ready) throw Error("A listening window should precede silent captions");
    ready();if(state().time<1.78)throw Error("No silent fallback");
    until(()=>state().phase===1,2450,"silent rescue must remain playable",solve);
  } else if(mode==="jump") {
    ready();
    const initial=state();
    tap(103,931);
    if(!state().warpDue)throw Error("Salto did not arm");
    const wanted=initial.side?518:204;
    until(()=>state().jumps>0,520,"resolve a directed Salto",()=>post("pointerdown",wanted,475));
    post("pointerup",360,490);
    if(Math.abs(((state().shelters[initial.side].x-state().x+3480)%2320)-1160)>128 || c.lives!==before.lives)
      throw Error("The called side should warp to its matching refuge");
  }
  return {before,progress:c.progress,correct:c.correct,wrong:c.wrong,calls,learned,firstOrder,stage:state()?.stage};
}

(async()=>{
  const url=pathToFileURL(resolve(process.argv[2])); url.search="?game=defensor&level=10";
  const devices=process.env.DESKTOP?[[1280,800]]:[[390,844],[844,390]];
  for(const kind of [chromium,webkit]) {
    const browser=await kind.launch();
    try {
      for(const [width,height] of devices)
        for(const mode of (process.env.MODES||"wrap,rotate,wrong,ring,pulse,missed,climax,silent,jump").split(",")) {
          const touch=width<1000;
          const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
          try {
            const errors=[];
            page.on("pageerror",error=>errors.push(error.message));
            const verifyVoice=mode==="voice"||mode==="backlog";
            if(verifyVoice) await page.addInitScript(()=>{
              window.raptorClips=[];
              window.raptorHash=bytes=>{
                let h=2166136261;
                for(const b of new Uint8Array(bytes)) h=Math.imul(h^b,16777619);
                return h;
              };
              const hashes=new WeakMap(),decode=AudioContext.prototype.decodeAudioData;
              AudioContext.prototype.decodeAudioData=function(bytes,...args){
                const h=raptorHash(bytes), out=decode.call(this,bytes,...args);
                out?.then(buf=>hashes.set(buf,h),()=>{});
                return out;
              };
              const start=AudioBufferSourceNode.prototype.start;
              AudioBufferSourceNode.prototype.start=function(...args){
                const h=hashes.get(this.buffer);
                if(h!==undefined&&window.__quest?.session()?.scene.realm?.().raptor){
                  const from=this.context.currentTime;
                  window.raptorClock=this.context;
                  raptorClips.push({h,from,until:from+this.buffer.duration/this.playbackRate.value});
                }
                return start.apply(this,args);
              };
            });
            await page.goto(url.href);
            if(touch)await page.tap("#play");else await page.click("#play");
            await page.waitForFunction(()=>__quest?.session()?.level===10);
            if(process.env.PACE) await page.evaluate(p=>{document.body.dataset.palSpeed=p;},process.env.PACE);
            const r=await page.evaluate(trial,{mode,pointer:touch?"touch":"mouse"});
            assert.equal(r.progress,r.before.progress);
            assert.equal(r.correct,r.before.correct);
            assert.equal(r.wrong,r.before.wrong);
            assert.ok(r.calls.every(w=>w==="Pulso"||r.learned.includes(w)));
            if(mode==="rotate"){
              await page.setViewportSize({width:height,height:width});
              await page.waitForFunction(w=>innerWidth===w,height);
              await page.evaluate(()=>continueRaptor());
            }
            if(verifyVoice){
              async function hash(word){
                return page.evaluate(async word=>{
                  const library=await window.__clipBoot;
                  const file=library.manifest.clips.narrator[word];
                  if(!file)throw Error("Missing speech "+word);
                  return raptorHash(await(await fetch(library.url(file))).arrayBuffer());
                },word);
              }
              async function clip(word, after=0){
                const h=await hash(word);
                const handle=await page.waitForFunction(({h,after})=>raptorClips.find(c=>c.h===h&&c.from>=after),{h,after},{timeout:11000});
                return handle.jsonValue();
              }
              const first=await clip(r.firstOrder);
              const second=await page.evaluate(()=>raptorPhase(1));
              assert.notEqual(second,r.firstOrder);
              let last=await clip(second,first.until-.025);
              await page.evaluate(()=>queuePulse());
              last=await clip("Pulso",last.until-.025);
              await page.waitForFunction(until=>raptorClock.currentTime>=until,last.until);
              assert.equal(await page.evaluate(()=>finishPulse()),0,"the pilot must still collect the charge");
              const final=await page.evaluate(()=>raptorPhase(2));
              assert.ok(![r.firstOrder,second].includes(final));
              await clip(final,last.until-.025);
              r.recordings=[r.firstOrder,second,"Pulso",final];
              if(mode==="backlog"){
                const h=await hash("mil");
                assert.ok(await page.evaluate(({h,mark})=>!raptorClips.some(c=>c.h===h&&c.from>mark),{h,mark:first.from}));
              }
            }
            assert.deepEqual(errors,[]);
            console.log("PASS",kind.name(),width,mode,JSON.stringify(r));
          } finally {await page.close();}
        }
    } finally {await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
