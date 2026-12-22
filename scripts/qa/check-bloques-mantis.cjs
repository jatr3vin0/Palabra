const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function fight({blocked,touch}) {
  const q=__quest, c=q.session(), s=c.scene, canvas=q.engine.canvas;
  cancelAnimationFrame(q.engine.raf);
  canvas.setPointerCapture=()=>{};
  function step() {
    c.tick(1/60);
    s.update(1/60);
    c.fx.update(1/60);
  }
  function tap(x,y) {
    const r=canvas.getBoundingClientRect();
    const clientX=r.left+r.width*x/720,clientY=r.top+r.height*y/1000;
    for(const type of ["pointerdown","pointerup"]) canvas.dispatchEvent(new PointerEvent(type,{
      pointerType:touch?"touch":"mouse",pointerId:1,bubbles:true,clientX,clientY,buttons:+(type==="pointerdown"),
    }));
  }
  function guide() {
    const aim=s.solve();
    if(aim) tap(aim.x,aim.y);
  }
  function runUntil(check,max,drive) {
    for(let i=0;i<max&&!check()&&!c.over;i++) {
      if(drive&&i%6===0) drive();
      step();
    }
    if(!check()) throw Error(JSON.stringify({realm:s.realm(),lives:c.lives,progress:c.progress,blocked}));
  }
  runUntil(()=>s.encounter(),13000,guide);
  if(c.progress!==c.goal || s.realm().level!==7) throw Error("Mantis must open after the native workshop");
  const history={correct:c.correct,wrong:c.wrong,progress:c.progress};
  c.lives=1;
  tap(360,615);
  for(let i=0;i<65;i++) step();
  if(!blocked) {
    tap(360,542);
    for(let i=0;i<151;i++) step();
    if(c.over||c.lives!==1) throw Error("The clear route did not survive the first sweep");
    runUntil(()=>c.over&&c.endWin,3500,guide);
  } else {
    runUntil(()=>c.over,720);
    if (c.endWin||c.lives!==0) throw Error("The announced stripe should hit a stationary pilgrim");
  }
  return {history,correct:c.correct,wrong:c.wrong,progress:c.progress,lives:c.lives,endWin:c.endWin};
}
(async()=>{
  const url=pathToFileURL(resolve(process.argv[2]));
  url.search="?game=bloques&level=7";
  for(const type of [chromium,webkit]) {
    const browser=await type.launch();
    try {
      for(const [width,height] of [[1280,800],[390,844],[844,390]])
        for(const blocked of [true,false]){
          const touch=width!==1280;
          const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
          try {
            const errors=[];
            page.on("pageerror",e=>errors.push(e.message));
            await page.goto(url.href);
            if(touch) await page.locator("#play").tap();
            else await page.locator("#play").click();
            await page.waitForFunction(()=>__quest?.session()?.level===7);
            const result=await page.evaluate(fight,{blocked,touch});
            assert.equal(result.lives,+!blocked);
            assert.equal(result.endWin,!blocked);
            assert.equal(result.correct,result.history.correct);
            assert.equal(result.wrong,result.history.wrong);
            assert.equal(result.progress,result.history.progress);
            assert.deepEqual(errors,[]);
            console.log("PASS",type.name(),width,blocked?"absorbed live sweep":"dodged and won",JSON.stringify(result));
          } finally {await page.close();}
        }
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
