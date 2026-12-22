const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const { chromium, webkit } = require("playwright");

function run({mode, pointer}) {
  const game = __quest, session = game.session(), scene = session.scene, canvas = game.engine.canvas;
  const state = () => scene.realm().dragon;
  cancelAnimationFrame(game.engine.raf);
  canvas.setPointerCapture = () => {};
  const effects = [], calls = [];
  function frame() {
    session.tick(1/60); scene.update(1/60); session.fx.update(1/60);
  }
  function guide() {
    const point = scene.solve();
    if (point) { scene.down(point); if (point.to) scene.move(point.to); scene.up(point.to || point); }
  }
  function until(test, limit, message, move) {
    for (let i=0;i<limit&&!test()&&!session.over;i++) {
      if (move && i%5===0) move();
      frame();
    }
    if (!test()) throw Error(message+" "+JSON.stringify({lives:session.lives,state:state()}));
  }
  const original = session.say.bind(session);
  session.say = (word,...args) => {
    if (state()) calls.push(word);
    if (mode!=="silent" || !state()) original(word,...args);
  };
  if (mode === "backlog") {
    const finish = session.finish.bind(session);
    session.finish = won => {
      if (won && !state()) for (let i=0;i<10;i++) session.say("mil");
      finish(won);
    };
  }
  until(()=>state()?.time>.02,21000,"the native level and quota must finish before the Dragon",guide);
  const before={progress:session.progress,correct:session.correct,wrong:session.wrong,lives:session.lives};
  if (before.progress!==session.goal) throw Error("The Dragon opened before the native quota");
  const learned=[...session.practiced.values()].filter(word=>word.right>0).map(word=>word.es);
  const burst = session.fx.burst.bind(session.fx);
  session.fx.burst=(x,y,color,n)=>{effects.push({color,n});burst(x,y,color,n);};
  function tap(x,y) {
    const box=canvas.getBoundingClientRect();
    const clientX=box.x+x*box.width/720,clientY=box.y+y*box.height/1000;
    for (const type of ["pointerdown","pointerup"]) canvas.dispatchEvent(new PointerEvent(type,{
      clientX,clientY,pointerId:21,pointerType:pointer,bubbles:true,buttons:+(type==="pointerdown"),
    }));
  }
  function ready() { until(()=>state().ready,480,"the called cargo must become active"); }
  function changePhase(phase) { until(()=>state()?.phase===phase && state().time>.1,8100,"finish preceding phase",guide); }
  function catchCargo() {
    ready();
    until(()=>state().gear===1,270,"catch the called cargo by flying into it",()=>{
      const {cargo,called}=state();tap(cargo[called].x-9,cargo[called].y);
    });
  }
  function equip() {
    tap(594,933);
    if (state().gear!==2) throw Error("The equip action did not install the collected cargo");
  }
  if (mode==="wrong") {
    ready();
    const word=state().word;
    until(()=>state().miss===1,230,"a wrong capsule must hit the ship",()=>{
      const {cargo,called}=state();tap(cargo[1-called].x-9,cargo[1-called].y);
    });
    if (state().word!==word || before.lives-session.lives!==1 || !effects.some(e=>e.color==="#ff825e" && e.n>=60))
      throw Error("Wrong cargo must burst, cost one life and repeat the word");
    catchCargo();equip();
  } else if (mode==="shackles") {
    catchCargo();
    for (let i=0;i<40;i++) frame();
    if (state().reserves!==8) throw Error("The unequipped capsule removed armor");
    equip();
    until(()=>state()?.phase===1,2650,"both shackles should break with aimed wing fire",()=>{
      const s=state();
      const lead=553+Math.sin((s.time+.26)*1.25)*119+(s.reserves<=4?121:-121);
      tap(352,lead);
    });
    if (!effects.some(e=>e.n>=50)) throw Error("No visible shackle reward");
  } else if (mode==="rails") {
    changePhase(1);
    catchCargo();equip();
    const rails=[320,799], lane=state().firstRail;
    tap(410,rails[1-lane]);
    for(let i=0;i<45;i++) frame();
    if(state().ventMask||state().launched) throw Error("The unmarked wall accepted the first shot");
    until(()=>state().ventMask===(1<<lane),295,"the first terrain missile must hit the called wall",()=>tap(414,rails[lane]));
    until(()=>state().tether,320,"light the other wall and release the reward",()=>tap(414,rails[1-lane]));
    if (state().ventMask!==3 || state().launched<2 || state().broken) throw Error("Two physical missiles must release a catchable shield");
    until(()=>state()?.phase===2,640,"fly into the fallen shield",()=>{
      const {reward}=state();tap(reward.x-10,reward.y);
    });
  } else if (mode==="breach" || mode==="rotate") {
    changePhase(2);
    catchCargo();equip();
    if (mode==="rotate") {
      const initial=state();
      window.continueDragon=()=>{
        const s=state();
        if (game.session()!==session || s.phase!==2 || s.gear!==2 || s.time!==initial.time)
          throw Error("Rotation did not preserve the loaded ship");
      };
    } else {
      function followHead(x) { tap(x,548+Math.sin((state().time+.17)*1.65)*105); }
      until(()=>state().pilot.x<210,220,"back out of laser range",()=>followHead(168));
      for(let i=0;i<120;i++) { if(i%5===0)followHead(168);frame(); }
      if(state().charges) throw Error("A ranged shot should never damage the core");
      until(()=>state().escapeAt>=0,795,"close on the exposed core and break all four plates",()=>followHead(444));
      if(state().charges!==4||session.over) throw Error("Breaking the heart must start a playable escape");
      until(()=>session.over&&session.endWin,650,"fly through both gaps then reach the rear arch",()=>{
        const s=state(), gap=s.seams[s.seamPass];
        if (!gap) tap(s.arch.x,s.arch.y);
        else tap(gap.x+(Math.abs(s.pilot.y-gap.y)<35?-23:18),gap.y);
      });
      if(state().seamPass!==2) throw Error("Skipped the retreat gates");
    }
  } else if (mode==="silent") {
    if(state().ready||state().heard) throw Error("The ship should start with a listening window");
    catchCargo();equip();
    if(state().heard) throw Error("The no-audio test relied on playback");
  } else if (mode==="retry") {
    until(()=>session.over,16000,"the unpiloted ship must lose");
    if(session.endWin||session.lives) throw Error("No real loss state");
    window.oldDragon=session;
  } else if (mode==="backlog" || mode==="voice") {
    window.advanceDragon=phase=>{
      changePhase(phase);
      return state().word;
    };
    window.dragonHeard = ()=>state().heard;
  }
  scene.draw(game.engine.g);
  return {before,progress:session.progress,correct:session.correct,wrong:session.wrong,calls,learned,order:state()?.word,level:session.level};
}

(async () => {
  const url=pathToFileURL(resolve(process.argv[2])); url.search="?game=capsulas&level=10";
  const desktop=process.env.DESKTOP==="1";
  const sizes=desktop?[[1280,800]]:[[390,844],[844,390]];
  for (const lib of [chromium,webkit]) {
    const browser=await lib.launch();
    try {
      for (const [width,height] of sizes)
        for (const mode of (process.env.MODES||"wrong,shackles,rails,breach,rotate,silent,retry").split(",")) {
          const page=await browser.newPage({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop});
          try {
            const errors=[];
            page.on("pageerror",error=>errors.push(error.message));
            const checkVoice=mode==="voice" || mode==="backlog";
            if (checkVoice) await page.addInitScript(() => {
              window.dragonClips = [];
              window.dragonHash = bytes => {
                let hash = 2166136261;
                for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte,16777619);
                return hash;
              };
              const hashes=new WeakMap(), decode=AudioContext.prototype.decodeAudioData;
              AudioContext.prototype.decodeAudioData=function(bytes,...args) {
                const hash=dragonHash(bytes), result=decode.call(this,bytes,...args);
                result?.then(buffer=>hashes.set(buffer,hash),()=>{});
                return result;
              };
              const start=AudioBufferSourceNode.prototype.start;
              AudioBufferSourceNode.prototype.start=function(...args) {
                if (hashes.has(this.buffer) && window.__quest?.session()?.scene.realm?.().dragon) {
                  const from=this.context.currentTime;
                  dragonClips.push({hash:hashes.get(this.buffer),from,
                    until:from+this.buffer.duration/this.playbackRate.value,at:performance.now()});
                }
                return start.apply(this,args);
              };
            });
            await page.goto(url.href);
            if(desktop) await page.click("#play");
            else await page.tap("#play");
            await page.waitForFunction(()=>__quest?.session()?.level===10);
            if(process.env.PACE) await page.evaluate(p=>{document.body.dataset.palSpeed=p;},process.env.PACE);
            const out=await page.evaluate(run,{mode,pointer:desktop?"mouse":"touch"});
            assert.equal(out.progress,out.before.progress);
            assert.equal(out.correct,out.before.correct);
            assert.equal(out.wrong,out.before.wrong);
            assert.ok(out.calls.every(word=>out.learned.includes(word)),JSON.stringify(out));
            assert.deepEqual(errors,[]);
            if(mode==="rotate") {
              await page.setViewportSize({width:height,height:width});
              await page.waitForFunction(w=>innerWidth===w,height);
              await page.evaluate(()=>continueDragon());
            }
            if(mode==="retry") {
              await page.getByRole("button",{name:"Retry",exact:true}).last().click();
              await page.waitForFunction(()=>__quest.session()!==oldDragon && __quest.session()?.level===10);
            }
            if(checkVoice) {
              async function hashFor(word) {
                return page.evaluate(async text=>{
                  const library=await window.__clipBoot;
                  const file=library.manifest.clips.narrator[text];
                  if(!file) throw Error("Missing dragon word "+text);
                  return dragonHash(await (await fetch(library.url(file))).arrayBuffer());
                },word);
              }
              async function sample(word,after) {
                const hash=await hashFor(word);
                const record=await page.waitForFunction(({hash,after})=>dragonClips.find(
                  clip=>clip.hash===hash && clip.from>=after),{hash,after},{timeout:11000});
                return record.jsonValue();
              }
              let last=await sample(out.order,0);
              const first=last;
              assert.ok(await page.evaluate(()=>dragonHeard()),"the dragon did not acknowledge the started audio");
              out.recordings=[out.order];
              for(const phase of [1,2]) {
                const word=await page.evaluate(n=>advanceDragon(n),phase);
                assert.ok(out.learned.includes(word) && !out.recordings.includes(word));
                last=await sample(word,last.until-.025);
                out.recordings.push(word);
              }
              if(mode==="backlog") {
                const score=await hashFor("mil");
                assert.ok(await page.evaluate(({score,first})=>!dragonClips.some(
                  clip=>clip.hash===score && clip.from>first),{score,first:first.from}));
              }
            }
            assert.deepEqual(errors,[]);
            console.log("PASS",lib.name(),width,mode,JSON.stringify(out));
          } finally { await page.close(); }
        }
    } finally { await browser.close(); }
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
