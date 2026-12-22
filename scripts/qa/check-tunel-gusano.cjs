const {chromium,webkit}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");

function test({mode,pointer}) {
  const q=__quest,c=q.session(),s=c.scene,canvas=q.engine.canvas;
  const phase=()=>s.realm().phase,state=()=>s.realm().abyss;
  const voices=[],speak=c.say.bind(c);
  c.say=(line,...args)=>{if(state())voices.push(line);if(mode!=="silent"||!state())speak(line,...args);};
  cancelAnimationFrame(q.engine.raf);
  canvas.setPointerCapture=()=>{};
  function tick(){c.tick(1/60);s.update(1/60);c.fx.update(1/60);}
  function until(check,max,reason,drive){
    for(let i=0;i<max&&!check()&&!c.over;i++){
      if(drive&&i%5===0)drive();
      tick();
    }
    if(!check())throw Error(reason+" "+JSON.stringify({lives:c.lives,state:state()}));
  }
  function guide(){s.solve();}
  if(mode==="backlog"){
    const finish=c.finish.bind(c);
    c.finish=won=>{if(won&&!state())for(let i=0;i<12;i++)c.say("mil");finish(won);};
  }
  until(()=>state()?.t>.05,19500,"the native ten-well course must reach the worm",guide);
  const before={progress:c.progress,correct:c.correct,wrong:c.wrong,lives:c.lives};
  const words=[...c.practiced.values()].filter(w=>w.right>0).map(w=>w.es);
  if(c.progress!==c.goal)throw Error("The worm opened before the Spanish quota");
  const first=state().word;
  function post(type,x,y,id=31){
    const r=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type,{
      pointerType:pointer,pointerId:id,bubbles:true,buttons:type==="pointerup"?0:1,
      clientX:r.x+r.width*x/720,clientY:r.y+r.height*y/1000,
    }));
  }
  function tap(x,y){post("pointerdown",x,y);post("pointerup",x,y);}
  function point(index){return state().points[index%16];}
  function rail(index){const a=point(index);tap(a.x,a.y);}
  function diff(a,b){return ((a-b+24)%16)-8;}
  function ready(){until(()=>state().ready,500,"the spoken call or fallback never enabled the gate");}
  function enter(n){until(()=>phase()===n&&state().t>.1,8500,"previous objectives must finish",guide);}
  if(mode==="vent"||mode==="wrongVent") {
    ready();
    const initial=state(), chosen=mode==="vent"?initial.port:initial.decoy;
    const word=initial.word;
    until(()=>mode==="vent"?state().armed:state().misses===1,320,"park in a vent until it registers",()=>rail(chosen));
    const next=state();
    if(mode==="wrongVent"){
      if(next.armed||before.lives-c.lives!==1||next.word!==word)throw Error("Wrong vent should take one heart and repeat the target");
      ready();
      until(()=>state().armed,430,"same called vent can be recovered",()=>rail(chosen===next.port?next.decoy:next.port));
    } else if(next.plates!==3&&next.centerHits===0)throw Error("Opening a vent awarded a segment hit");
  } else if(mode==="fuel"||mode==="wrongFuel"||mode==="rotate"||mode==="charge"){
    enter(1);
    const initial=state();
    if(mode==="wrongFuel") {
      until(()=>Math.abs(diff(state().lane,initial.decoy))<.32,150,"line up the decoy before the first fuel shot",()=>rail(initial.decoy));
      until(()=>state().misses===initial.misses+1,540,"shoot the actual decoy canister",()=>rail(initial.decoy));
      if(state().charge||before.correct!==c.correct||state().word!==initial.word)throw Error("Wrong fuel awarded a charge or changed the word");
      ready();
    }
    until(()=>state().catches===1,880,"a real centre shot must hit the named fuel",()=>rail(initial.port));
    if(state().charge!==1||state().armed)throw Error("The fuel must reload without clearing the worm");
    if(mode==="rotate"){
      const at=state();
      window.continueAbyss=()=>{
        if(q.session()!==c||state().charge!==1||state().lane!==at.lane||state().t!==at.t)throw Error("Rotation lost the charged rim");
      };
    }
    if(mode==="charge"){
      const key=(type)=>window.dispatchEvent(new KeyboardEvent(type,{key:"ArrowDown",code:"ArrowDown",bubbles:true}));
      if(pointer==="mouse")key("keydown");else post("pointerdown",360,923);
      for(let i=0;i<26;i++)tick();
      if(state().charge!==1||state().heldFor<=0)throw Error("Clear should not fire before the hold threshold");
      until(()=>state().clears===1,195,"a continuous hold should strip the worm's armor");
      if(pointer==="mouse")key("keyup");else post("pointerup",360,923);
      if(!state().armed||state().charge||state().held)throw Error("The stored clear did not release cleanly");
    }
  } else if(mode==="descent"||mode==="thorn"){
    enter(2);
    until(()=>state().diveTime>0,7500,"all eight plates must break before descent",guide);
    if(!state().diveTime||state().plates||c.over)throw Error("Broken jaws should start a separate descent");
    if(mode==="thorn"){
      const initial=state(), blocked=(initial.gap+7)%16;
      until(()=>state().inv>1.02&&state().t>initial.t+.4,210,"steering into a physical thorn hits the hull",()=>rail(blocked));
      if(state().shelf!==0||state().won)throw Error("The hit skipped the blocked shelf");
    }
    until(()=>state().shelf===3,870,"three thorn shelves require proper rim steering",()=>rail(state().gap));
    if(c.over||state().won)throw Error("The exits must remain playable after the third shelf");
    until(()=>c.over&&c.endWin,750,"fly through the named exit",()=>rail(state().port));
    if(!state().won||state().centerHits<26)throw Error("A full campaign needs physical segment hits and exit");
  } else if(mode==="silent"){
    if(state().ready||state().heard)throw Error("A listening window must precede the fallback");
    ready();
    if(state().heard||state().t<1.7)throw Error("Fallback required playback");
    until(()=>state().armed,430,"use the written word to park",()=>rail(state().port));
  } else if(mode==="voice"||mode==="backlog"){
    window.abyssPhase=n=>{enter(n);return state().word;};
    window.abyssHeard=()=>state().heard;
  }
  return {before,progress:c.progress,correct:c.correct,wrong:c.wrong,voices,words,first};
}

(async()=>{
  const url=pathToFileURL(resolve(process.argv[2]));url.search="?game=tunel&level=10";
  const sizes=process.env.DESKTOP?[[1280,800]]:[[390,844],[844,390]];
  for(const kind of [chromium,webkit]){
    const browser=await kind.launch();
    try {
      for(const [width,height] of sizes)
        for(const mode of (process.env.MODES||"vent,wrongVent,fuel,wrongFuel,rotate,charge,descent,thorn,silent").split(",")){
          const touch=width<1000;
          const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
          try {
            const errors=[];
            p.on("pageerror",e=>errors.push(e.message));
            const verifyVoice=["voice","backlog"].includes(mode);
            if(verifyVoice)await p.addInitScript(()=>{
              window.wormClips=[];
              window.wormHash=bytes=>{
                let h=2166136261;
                for(const byte of new Uint8Array(bytes))h=Math.imul(h^byte,16777619);
                return h;
              };
              const hashes=new WeakMap(),decode=AudioContext.prototype.decodeAudioData;
              AudioContext.prototype.decodeAudioData=function(bytes,...args){
                const h=wormHash(bytes),out=decode.call(this,bytes,...args);
                out?.then(buffer=>hashes.set(buffer,h),()=>{});
                return out;
              };
              const start=AudioBufferSourceNode.prototype.start;
              AudioBufferSourceNode.prototype.start=function(...args){
                if(window.__quest?.session()?.scene.realm?.()?.abyss&&hashes.has(this.buffer)){
                  const from=this.context.currentTime;
                  wormClips.push({hash:hashes.get(this.buffer),from,until:from+this.buffer.duration/this.playbackRate.value});
                }
                return start.apply(this,args);
              };
            });
            await p.goto(url.href);
            if(touch)await p.tap("#play");else await p.click("#play");
            await p.waitForFunction(()=>__quest?.session()?.level===10);
            if(process.env.PACE)await p.evaluate(pace=>{document.body.dataset.palSpeed=pace;},process.env.PACE);
            const out=await p.evaluate(test,{mode,pointer:touch?"touch":"mouse"});
            assert.equal(out.progress,out.before.progress);
            assert.equal(out.correct,out.before.correct);
            assert.equal(out.wrong,out.before.wrong);
            assert.ok(out.voices.every(w=>out.words.includes(w)),JSON.stringify(out));
            if(mode==="rotate"){
              await p.setViewportSize({width:height,height:width});
              await p.waitForFunction(w=>innerWidth===w,height);
              await p.evaluate(()=>continueAbyss());
            }
            if(verifyVoice){
              async function hash(word){
                return p.evaluate(async text=>{
                  const library=await window.__clipBoot;
                  const file=library.manifest.clips.narrator[text];
                  if(!file)throw Error("Missing worm cue "+text);
                  return wormHash(await(await fetch(library.url(file))).arrayBuffer());
                },word);
              }
              async function recording(word,after){
                const checksum=await hash(word);
                const record=await p.waitForFunction(({checksum,after})=>wormClips.find(c=>c.hash===checksum&&c.from>=after),
                  {checksum,after},{timeout:10000});
                return record.jsonValue();
              }
              const initial=await recording(out.first,0);
              let last=initial;
              assert.ok(await p.evaluate(()=>abyssHeard()));
              out.recordings=[out.first];
              for(const n of [1,2]){
                const word=await p.evaluate(n=>abyssPhase(n),n);
                assert.ok(out.words.includes(word)&&!out.recordings.includes(word));
                last=await recording(word,last.until-.025);
                out.recordings.push(word);
              }
              if(mode==="backlog"){
                const checksum=await hash("mil");
                assert.ok(await p.evaluate(({checksum,first})=>!wormClips.some(
                  c=>c.hash===checksum&&c.from>first),{checksum,first:initial.from}));
              }
            }
            assert.deepEqual(errors,[]);
            console.log("PASS",kind.name(),width,mode,JSON.stringify(out));
          } finally {await p.close();}
        }
    } finally {await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
