// A finger lifted by iOS must not release a shot, make a choice or leave a key held.
const { strict: assert }=require("node:assert");
const engine=require("playwright")[process.env.BROWSER||"webkit"];
async function check(b,id) {
  const errors=[], p=await b.newPage({viewport:{width:393,height:750},isMobile:true,hasTouch:true});
  p.on("pageerror",e=>errors.push(e.message));
  try {
    await p.goto(process.env.QUEST_URL);
    await p.waitForFunction(()=>window.__quest);
    await p.evaluate(id=>{
      const q=__quest;
      q.save().gender="girl";
      q.closeAll();
      q.play(id,undefined,undefined,1);
    },id);
    await p.waitForFunction(()=>__quest.session() && (!__quest.engine.gate || __quest.engine.gate.open) && !document.querySelector("[data-page]"));
    await p.evaluate(()=>{
      const e=__quest.engine, scene=e.scene;
      window.log={downs:0,ups:0,cancels:0};
      for (const k of ["down","up","cancel"]) {
        const original=scene[k];
        if(k==="cancel" && !original)continue;
        scene[k]=function(...args) { log[k+"s"]++; return original?.apply(this,args) };
      }
      window.field=e.canvas;
      field.addEventListener("pointerdown",e=>window.finger=e.pointerId);
    });
    await p.mouse.move(194,370);await p.mouse.down();
    const cancelled=await p.evaluate(()=>{
      field.dispatchEvent(new PointerEvent("pointercancel",{pointerId:window.finger,clientX:320,clientY:560,bubbles:true}));
      return {...log,down:__quest.engine.ptr.down};
    });
    await p.mouse.up();
    await p.keyboard.down("ArrowLeft");
    await p.mouse.down();
    await p.evaluate(()=>window.dispatchEvent(new Event("blur")));
    const blurred=await p.evaluate(()=>({...log,keys:__quest.engine.keys.size,down:__quest.engine.ptr.down}));
    await p.keyboard.up("ArrowLeft");await p.mouse.up();
    await p.mouse.down();
    await p.setViewportSize({width:741,height:323});
    await p.waitForTimeout(400);
    await p.mouse.up();
    const rotated=await p.evaluate(()=>({...log,down:__quest.engine.ptr.down}));
    console.log(engine.name(),id,{cancelled,blurred,rotated});
    assert.equal(cancelled.downs,1);assert.equal(cancelled.ups,0);assert.equal(cancelled.down,false);
    assert.equal(blurred.downs,2);assert.equal(blurred.keys,0);assert.equal(blurred.down,false);
    assert.equal(rotated.downs,3);assert.equal(rotated.ups,0);assert.equal(rotated.down,false);
    // Chaotic touches on the playfield, then a real release must still work.
    for(let i=0;i<20;i++) await p.touchscreen.tap(160+(i*87)%380,95+(i*37)%100);
    const final=await p.evaluate(()=>({...log,down:__quest.engine.ptr.down}));
    assert.ok(final.ups>0 && final.ups<=20);assert.equal(final.down,false);
    await p.reload();
    await p.waitForFunction(()=>window.__quest);
    assert.equal(await p.evaluate(()=>__quest.engine.ptr.down),false);
    assert.deepEqual(errors,[]);
  } finally {await p.close()}
}
(async()=>{
  const b=await engine.launch();
  try {for(const id of process.argv.length>2?process.argv.slice(2):["burbujas","conecta","bandejas","adivina"]) await check(b,id)}
  finally {await b.close()}
})();
