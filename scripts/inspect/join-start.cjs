// Fresh phone, real touches. Find the star and chest in what was painted, never from game state.
// QUEST_URL=... BROWSER=webkit SHOTS=... node scripts/inspect/join-start.cjs
const assert = require("node:assert/strict"), fs = require("node:fs");
const browser = require("playwright")[process.env.BROWSER || "webkit"];
const sizes = { p:[393,750], l:[741,323], s:[568,260] };
const view = k => ({width:sizes[k][0],height:sizes[k][1]});
async function opening(b, side) {
  const p = await b.newPage({viewport:view(side),hasTouch:true,isMobile:true,serviceWorkers:"block"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(18000);
  const shot = async name => {
    if (!process.env.SHOTS) return;
    fs.mkdirSync(process.env.SHOTS,{recursive:true});
    await p.screenshot({path:process.env.SHOTS+"/"+side+"-"+name+".jpg"});
  };
  await p.addInitScript(()=>{
    window.__palabraQA=true;
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(im,...a){
      if (this.canvas.closest("[data-meet=basics]") && /\/art\/(star|chest)\./.test(im.src)) {
        const [x,y,w,h]=a.slice(-4), r=this.canvas.getBoundingClientRect();
        const pt=this.getTransform().transformPoint({x:x+w/2,y:y+h/2});
        window.aim={x:r.left+pt.x*r.width/this.canvas.width,y:r.top+pt.y*r.height/this.canvas.height,
          when:performance.now(),step:this.canvas.parentElement.dataset.now};
      }
      return draw.call(this,im,...a);
    };
    // Record even sub-second feedback during a slow remote WebKit screenshot.
    window.feedback=[];
    new MutationObserver(()=>{
      for(const k of ["meet-no","meet-yes"]){
        const el=document.querySelector("[data-find]."+k);
        if(el && el.offsetWidth && el.offsetHeight && getComputedStyle(el).visibility==="visible") {
          feedback.push([k,el.dataset.find]);
        }
      }
    }).observe(document,{subtree:true,attributes:true,attributeFilter:["class"]});
    window.voices=[];
    const play=HTMLMediaElement.prototype.play, visited=new WeakSet();
    HTMLMediaElement.prototype.play=function(){
      if (!visited.has(this)){
        visited.add(this);
        for (const event of ["playing","ended","pause"]) this.addEventListener(event,()=>{
          if(this.currentSrc?.includes("voice-clips/")) voices.push([event,this.currentSrc.split("/").pop(),this.currentTime,this.duration]);
        });
      }
      return play.call(this);
    };
  });
  if (side==="s") await p.route(/voice-clips\/.*\.(mp3|wav|m4a|ogg)/,async r=>{
    await new Promise(res=>setTimeout(res,680));await r.continue().catch(()=>{});
  });
  await p.goto(process.env.QUEST_URL);
  await p.locator("[data-pilgrim=girl]").tap();
  const colors=p.locator(".pal-start [aria-pressed]");
  for(let i=0;i<5;i++) {
    await colors.nth(i).tap();
    assert.equal(await colors.nth(i).getAttribute("aria-pressed"),"true");
    assert.equal(await p.locator(".pal-start [aria-pressed=true]").count(),1);
  }
  await shot("title");
  await p.locator(".pal-title .pal-next").tap();
  for (const step of ["derecha","izquierda","salta","abre"]) {
    await p.locator('[data-meet=basics][data-now="'+step+'"]').last().waitFor();
    if (side==="s" && step==="abre") await p.setViewportSize(view("p"));
    await p.waitForTimeout(step==="salta"?1100:300);
    await p.waitForFunction(w=>window.aim?.step===w && performance.now()-aim.when<200,step);
    await shot(step);
    const {x,y}=await p.evaluate(()=>aim);
    await p.touchscreen.tap(x,y);
    if (side==="s" && step==="salta") await p.setViewportSize(view("l"));
  }
  await p.locator("[data-word]").waitFor();
  for(let i=0;i<12;i++){
    const word=await p.locator("[data-word]").first().getAttribute("data-word");
    if(i===0) {await p.waitForTimeout(600);await shot("see")}
    await p.locator("[data-word]").first().tap();
    await p.waitForFunction(w=>document.querySelector("[data-word]")?.dataset.word!==w,word);
    if(await p.locator("[data-find]").count())break;
  }
  const current=()=>p.locator("[data-meet=find]").getAttribute("data-now");
  const w=await current();
  await p.waitForTimeout(350);
  await shot("find");
  const firstWrong=p.locator('[data-find]:not([data-find="'+w+'"])').first();
  const wrong=await firstWrong.getAttribute("data-find");
  await firstWrong.tap();
  await p.waitForFunction(w=>feedback.some(([cls,id])=>cls==="meet-no"&&id===w),wrong);
  await shot("wrong");
  assert.equal(await current(),w);
  const right=p.locator('[data-find="'+w+'"]');
  await right.tap();
  await p.waitForFunction(w=>feedback.some(([cls,id])=>cls==="meet-yes"&&id===w),w);
  await shot("hit");
  await p.waitForFunction(old=>document.querySelector("[data-meet=find]")?.dataset.now!==old,w);
  const clips=await p.evaluate(()=>voices);
  assert.ok(clips.filter(([event])=>event==="ended").length>=4,"opening audio did not complete");
  assert.deepEqual(errors,[]);
  console.log(browser.name(),side,"movement, rotation profile, first mistake and recovery OK",clips.length,"media events");
  await p.close();
}
(async()=>{
  const b=await browser.launch();
  try {for (const side of process.argv.slice(2).join("")||"pls")await opening(b,side)}
  finally {await b.close()}
})();
