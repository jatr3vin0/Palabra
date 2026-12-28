// New saves, real Meet component, real scoring. Speed up presentation timers only.
const { chromium, webkit } = require("playwright");
const { play, roster } = require("./game-contract.cjs");
const fs = require("node:fs");
const path = require("node:path");
const shots = process.env.SHOTS;
async function run() {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const p = await browser.newPage({viewport:{width:393,height:750},hasTouch:true, serviceWorkers:"block"});
    const errors = [];
    p.on("pageerror",e=>errors.push(e.message + " " + e.stack?.slice(0,420)));
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8169/");
    await p.waitForFunction(()=>window.__quest);
    await p.evaluate(shoot=>{
      const q = window.__quest;
      q.closeAll();
      if(shoot) return;
      q.play("carriles");
      cancelAnimationFrame(q.engine.raf);
      window.sessionPrototype=Object.getPrototypeOf(q.session());
      const later = window.setTimeout;
      window.setTimeout=(f,t,...args)=>later(f,window.study ? Math.max(2,t/50) : t,...args);
    },!!shots);
    if (!shots || process.env.SIM) await p.evaluate(()=>{
      // Drive the media completion event. Layout runs above real clips separately.
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function() {
        if (!window.study || !this.src.includes("voice-clips")) return play.call(this);
        const end=this.onended;
        setTimeout(()=>{ if(end && end===this.onended) end.call(this,new Event("ended")); },10);
        return Promise.resolve();
      };
    });
    if (shots) {
      fs.mkdirSync(shots,{recursive:true});
      for (const wide of [false,true]) {
        await p.setViewportSize(wide ? {width:741,height:323}:{width:393,height:750});
        for (const n of [6,1,2,3,4,5]) {
          await p.evaluate(([n,sim])=>{
            const q=window.__quest;
            q.fresh(0); q.save().muted=true;
            window.study=sim;
            q.engage("practice",String(n));
          },[n,!!process.env.SIM]);
          const asked=[];
          for (let i=0;i<n+1;i++) {
            await p.waitForFunction(()=> {
              const card=document.querySelector("[data-word]");
              if (card) card.click();
              return document.querySelector("[data-find]") && !document.querySelector(".meet-yes");
            },null,{timeout:30000});
            const state=await p.evaluate(()=>({
              word:document.querySelector("[data-now]").dataset.now,
              buttons:[...document.querySelectorAll("[data-find]")].map(b=>b.dataset.find)
            }));
            if (new Set(state.buttons).size!==Math.min(i<2?i+2:n,Math.max(n,2)) || !state.buttons.includes(state.word)) throw Error(JSON.stringify(state));
            if (i===n && asked[0]!==state.word) throw Error("Miss did not return");
            asked.push(state.word);
            if (i===Math.min(n-1,2)) {
              await p.waitForTimeout(640);
              const rects=await p.locator("[data-find]").evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().toJSON()));
              if (rects.some(b=>b.width<92||b.height<92||b.x<0||b.y<0||b.right>innerWidthFor(wide)||b.bottom>(wide?323:750))) throw Error(JSON.stringify(rects));
              if (n===6 && new Set(rects.map(b=>Math.round(b.x))).size!==(wide?3:2)) throw Error("columns "+JSON.stringify(rects));
              await p.screenshot({path:path.join(shots,(wide?"l":"p")+n+".jpg")});
            }
            await p.evaluate(wrong=>{
              const word=document.querySelector("[data-now]").dataset.now;
              [...document.querySelectorAll("[data-find]")].find(b=>(b.dataset.find===word)!==wrong).click();
            },!i);
            if (!i) await require("./lesson-miss.cjs")(p, state.buttons.find(w=>w!==state.word), state.word, path.join(shots,(wide?"l":"p")+n));
            await p.waitForFunction(()=>!document.querySelector("[data-meet]") || document.querySelector(".meet-yes"),null,{polling:2,timeout:6000});
            if (!i && !await p.locator(".meet-yes").count() && n>1) throw Error("No correction");
          }
          await p.waitForFunction(()=>!document.querySelector("[data-meet]"));
          if (new Set(asked).size!==n) throw Error(JSON.stringify(asked));
          console.log({wide,n,asked});
        }
      }
    } else {
      const ids=process.argv.slice(2);
      for(const id of ids.length ? ids : roster) for(let level=1;level<=10;level++) {
        try {
          const result=await p.evaluate(play,{id,level,test:"A",lesson:true});
          console.log(JSON.stringify({id,level,...result}));
          if(!result.pass) process.exitCode=1;
        } catch(e) {
          console.log(JSON.stringify({id,level,error:e.message.slice(0,450)})); process.exitCode=1;break;
        }
      }
    }
    if(errors.length) throw Error(errors.slice(0,4).join("\n"));
  } finally {await browser.close();}
}
function innerWidthFor(wide){return wide?741:393;}
run().catch(e=>{console.error(e);process.exitCode=1;});
