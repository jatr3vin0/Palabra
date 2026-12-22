const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function trial({ mode, pointer }) {
  const q=__quest,c=q.session(),s=c.scene,canvas=q.engine.canvas;
  const state=()=>s.realm().garden;
  cancelAnimationFrame(q.engine.raf);
  canvas.setPointerCapture=()=>{};
  const speak=c.say.bind(c),calls=[];
  c.say=(line,...args)=>{if(state())calls.push(line);if(mode!=="silent"||!state())speak(line,...args);};
  if(mode==="backlog"){
    const finish=c.finish.bind(c);
    c.finish=won=>{if(won&&!state())for(let i=0;i<12;i++)c.say("mil");finish(won);};
  }
  function tick(){c.tick(1/60);s.update(1/60);c.fx.update(1/60);}
  const guide=()=>s.solve();
  function until(check,max,memo,steer) {
    for(let i=0;i<max&&!check()&&!c.over;i++){
      if(steer&&i%6===0)steer();
      tick();
    }
    if(!check())throw Error(memo+" "+JSON.stringify({lives:c.lives,state:state()}));
  }
  until(()=>state()?.time>.07,19000,"finish the native garden before its guardian",guide);
  if(c.progress!==c.goal)throw Error("The guardian opened before all native words");
  const before={progress:c.progress,correct:c.correct,wrong:c.wrong,lives:c.lives};
  const first=state().word,words=[...c.practiced.values()].filter(w=>w.right>0).map(w=>w.es);
  function tap(x,y) {
    const b=canvas.getBoundingClientRect();
    const clientX=b.x+x*b.width/720,clientY=b.y+y*b.height/1000;
    for(const type of ["pointerdown","pointerup"])canvas.dispatchEvent(new PointerEvent(type,{
      clientX,clientY,pointerId:31,pointerType:pointer,bubbles:true,buttons:+(type==="pointerdown"),
    }));
  }
  function enter(phase) {
    until(()=>state()?.phase===phase&&state().time>.1,5800,"complete earlier physical objectives",guide);
  }
  function ready(){until(()=>state().ready,420,"the spoken order or fallback must become live");}
  function root(side) {
    const at=state().roots[side];
    tap(at.x,841);
  }
  function correctRoot() {
    until(()=>state().routed,340,"aim an upward shot at the named mushroom",()=>root(state().side));
  }
  if(mode==="split"||mode==="wrong") {
    if(mode==="wrong"){
      const old=state();
      until(()=>state().errors===1,365,"shoot the real decoy root",()=>root(1-old.side));
      if(c.lives!==before.lives-1||state().routed||state().word!==old.word)
        throw Error("Wrong root must cost one heart and repeat the exact order");
    }
    ready();correctRoot();
    if(mode==="split") {
      const initial=state();
      if(initial.branches||initial.cuts)throw Error("Clearing the root split the chain without firing");
      until(()=>state().branches>0,2140,"hit the middle plate and make a second live head",guide);
      if(state().heads.length<2)throw Error("The split did not create two independent bodies");
    }
  } else if(mode==="key" || mode==="rotate" || mode==="reserve"){
    enter(1);ready();correctRoot();
    const initial=state();
    if(initial.keyState!==1||initial.stock)throw Error("The root skipped the falling key");
    until(()=>state().keyState===2,440,"catch the physical key",()=>{
      const p=state().key;tap(p.x,Math.max(744,p.y));
    });
    if(!state().heads.length)throw Error("The falling key defeated the live escort");
    if(mode==="rotate"){
      const at=state();
      window.continueGarden=()=>{
        if(q.session()!==c||state().time!==at.time||state().keyState!==2)throw Error("Rotation lost the carried key");
      };
    } else {
      until(()=>state().phase===2&&state().time>.15,4600,"defeat the escort and reach the bunker",guide);
      if(state().stock!==1||state().got!==1)throw Error("Docking the key did not award a single Clear");
      if(mode==="reserve"){
        if(pointer==="mouse"){
          window.dispatchEvent(new KeyboardEvent("keydown",{key:" ",code:"Space",bubbles:true}));
          window.dispatchEvent(new KeyboardEvent("keyup",{key:" ",code:"Space",bubbles:true}));
        }else tap(623,968);
        if(state().spends!==1||state().stock||state().routed)throw Error("Clear must consume the reserve without skipping the named root");
      }
    }
  } else if(mode==="climax"){
    enter(2);ready();correctRoot();
    until(()=>state().opening,6800,"shoot the exposed head through its toxic descent",guide);
    if(c.over||state().went||state().headHP||!state().poisonTurns)
      throw Error("The last head should open the exit while play continues");
    const p=state().gate;
    until(()=>c.over&&c.endWin,1510,"physically reach the open exit",()=>tap(p.x,p.y));
    if(!state().went)throw Error("Victory must follow reaching the real exit");
  } else if(mode==="silent"){
    if(state().ready||state().heard)throw Error("The game must allow the recorded word to start");
    ready();correctRoot();
    if(state().heard||state().time<1.73)throw Error("Silent play depended on playback");
  } else if(mode==="limits"){
    tap(21,979);
    until(()=>state().x<42 && state().y>930,180,"reach the rear left edge");
    tap(700,755);
    until(()=>state().x>677 && state().y<762,190,"reach the forward right edge");
  } else if(mode==="voice"||mode==="backlog"){
    window.gardenPhase=n=>{enter(n);return state().word;};
    window.gardenHeard=()=>state().heard;
  }
  return {before,progress:c.progress,correct:c.correct,wrong:c.wrong,words,calls,first};
}

(async()=>{
 const url=pathToFileURL(resolve(process.argv[2]));url.search="?game=ciempies&level=10";
 const desktop=process.env.DESKTOP==="1";
 const sizes=desktop?[[1280,800]]:[[390,844],[844,390]];
 for(const kind of [chromium,webkit]){
  const browser=await kind.launch();
  try{
   for(const [width,height] of sizes)
    for(const mode of (process.env.MODES||"split,wrong,key,rotate,reserve,climax,silent,limits").split(",")){
     const p=await browser.newPage({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop});
     try{
      const errors=[];
      p.on("pageerror",e=>errors.push(e.message));
      const voice=mode==="voice"||mode==="backlog";
      if(voice)await p.addInitScript(()=>{
       window.gardenClips=[];
       window.gardenHash=bytes=>{
        let hash=2166136261;
        for(const byte of new Uint8Array(bytes)) hash=Math.imul(hash^byte,16777619);
        return hash;
       };
       const marks=new WeakMap(), decode=AudioContext.prototype.decodeAudioData;
       AudioContext.prototype.decodeAudioData=function(bytes,...args){
        const hash=gardenHash(bytes),out=decode.call(this,bytes,...args);
        out?.then(buffer=>marks.set(buffer,hash),()=>{});
        return out;
       };
       const start=AudioBufferSourceNode.prototype.start;
       AudioBufferSourceNode.prototype.start=function(...args){
        if(marks.has(this.buffer)&&window.__quest?.session()?.scene.realm?.().garden){
         const from=this.context.currentTime;
         gardenClips.push({hash:marks.get(this.buffer),from,until:from+this.buffer.duration/this.playbackRate.value});
        }
        return start.apply(this,args);
       };
      });
      await p.goto(url.href);
      if(desktop)await p.click("#play");else await p.tap("#play");
      await p.waitForFunction(()=>__quest?.session()?.level===10);
      if(process.env.PACE)await p.evaluate(v=>{document.body.dataset.palSpeed=v;},process.env.PACE);
      const result=await p.evaluate(trial,{mode,pointer:desktop?"mouse":"touch"});
      assert.equal(result.progress,result.before.progress);
      assert.equal(result.correct,result.before.correct);
      assert.equal(result.wrong,result.before.wrong);
      assert.ok(result.calls.every(w=>result.words.includes(w)));
      if(mode==="rotate"){
       await p.setViewportSize({width:height,height:width});
       await p.waitForFunction(w=>innerWidth===w,height);
       await p.evaluate(()=>continueGarden());
      }
      if(voice){
       async function hash(word){
        return p.evaluate(async word=>{
         const library=await window.__clipBoot;
         const file=library.manifest.clips.narrator[word];
         if(!file)throw Error("Missing garden recording "+word);
         return gardenHash(await(await fetch(library.url(file))).arrayBuffer());
        },word);
       }
       async function sample(word,after){
        const h=await hash(word);
        const handle=await p.waitForFunction(({h,after})=>gardenClips.find(clip=>clip.hash===h && clip.from>=after),{h,after},{timeout:11000});
        return handle.jsonValue();
       }
       const first=await sample(result.first,0);
       let last=first;
       assert.ok(await p.evaluate(()=>gardenHeard()));
       result.recordings=[result.first];
       for(const phase of [1,2]){
        const word=await p.evaluate(n=>gardenPhase(n),phase);
        assert.ok(result.words.includes(word)&&!result.recordings.includes(word));
        last=await sample(word,last.until-.025);
        result.recordings.push(word);
       }
       if(mode==="backlog"){
        const h=await hash("mil");
        assert.ok(await p.evaluate(({h,at})=>!gardenClips.some(clip=>clip.hash===h&&clip.from>at),{h,at:first.from}));
       }
      }
      assert.deepEqual(errors,[]);
      console.log("PASS",kind.name(),width,mode,JSON.stringify(result));
     }finally{await p.close();}
    }
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
