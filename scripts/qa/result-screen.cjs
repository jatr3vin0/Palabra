// Exercise settlement in both phone orientations. Synthetic histories include
// preview-only cards and duplicate forms. Also drive three complete games per orientation.
const {webkit} = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {play} = require("./game-contract.cjs");
const shots=process.env.SHOTS;
const labels=["¡Casi!","bien","muy bien","¡Excelente!"];
(async()=>{
  const browser=await require("./browser.cjs").launch();
  try {
    if(shots)fs.mkdirSync(shots,{recursive:true});
    for(const [side,width,height] of [["p",393,750],["l",741,323]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:"block"});
      const errors=[];
      page.on("pageerror",e=>{errors.push(e.message);console.error(e.message,e.stack?.slice(0,140))});
      // A successful drawImage call can still paint an empty cached costume.
      await page.addInitScript(()=>{
        const draw=CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
          if(src instanceof HTMLCanvasElement && this.canvas.parentElement?.dataset.stage==="result" && args.length===8 && args[2]===318 && args[3]===382){
            window.costume={src,rect:args.slice(0,4)};
          }
          return draw.apply(this,[src,...args]);
        };
      });
      await page.goto(process.env.QUEST_URL||"http://127.0.0.1:8169/");
      await page.waitForFunction(()=>window.__quest);
      await page.evaluate(()=>{
        const q=window.__quest;
        Object.assign(q.save(),{gender:"boy",stage:2,muted:true});
        q.closeAll();q.play("carriles");cancelAnimationFrame(q.engine.raf);
        q.unlockAll();
        const bank=q.session().pool();
        window.packs={normal:bank.slice(0,100)};
        window.pics=[...new Map(bank.filter(w=>w.emoji).map(w=>[w.es,w])).values()];
      });
      for(const [count,stars] of [[-1,3],[-2,3],[-3,3],[0,0],[1,1],[4,2],[6,3],[8,1],[12,2],[16,3],[20,0],[24,1]]){
        await page.evaluate(count=>{
          if(count===4 && window.costume) {
            const {src}=window.costume;
            src.getContext("2d").clearRect(0,0,src.width,src.height);
          }
          window.costume=null;
        },count);
        if(count<0){
          const result=await page.evaluate(play,{id:["carriles","parejas","frases"][-count-1],test:"A",level:count===-1?1:10,pack:"normal"});
          assert(result.win && result.pass);
        }
        const expected=await page.evaluate(({count,stars})=>{
          const q=window.__quest;
          if(count<0) {
            const c=q.session();
            c.tick(5);
            if (!c.practiced.size) throw Error("Empty real history");
            q.engage("nochest");
            return [...c.practiced.values()].map(w=>w.es);
          }
          if(count===16)q.pickLevel(0,0,window.packs.normal);else q.play("carriles",window.packs.normal);
          const c=q.session();
          const picked=window.pics.slice(0,count);
          if(count>8)picked[count-1]=window.pics.slice(100).filter(w=>w.es.length>=16)[0];
          const practiced=picked.map((w,i)=>({...w,right:1,wrong:i===0?1:0}));
          practiced.push({...window.pics[99],right:0,wrong:0});
          if(count)practiced.push({...practiced[0],id:"another"});
          c.hooks.finish({win:stars>0,stars,correct:count,wrong:1,score:count*10,goal:8,progress:stars?8:1,coins:9,practiced});
          q.engage("nochest");
          return picked.map(w=>w.es);
        },{count,stars});

        // The game driver advances the clock in one browser task. Let the
        // result commit and start its entrance animation on the next paint.
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        try { await page.waitForSelector('[data-stage="result"]',{timeout:6000}); }
        catch(e){
          console.error(side,count,await page.evaluate(()=>[document.body.innerText.slice(0,230),window.__quest.session()?.done,document.querySelector('[data-stage]')?.dataset.stage]));
          throw e;
        }
        await page.waitForTimeout(1250);
        const got=await page.evaluate(()=>{
          const result=document.querySelector('[data-stage="result"]');
          const words=[...result.querySelectorAll("[data-result-word]")],bad=[];
          const costume=window.costume;
          if(!costume || !costume.src.getContext("2d").getImageData(...costume.rect).data.some((n,i)=>i%4===3 && n>55))bad.push(["blank hero"]);
          if(document.querySelector("[data-told]"))bad.push(["caption covers results"]);
          // The mark "again" sits on the corner of a missed word, a little over the edge on purpose. It must lie on the glass; the word itself is measured without it.
          const marks=[...result.querySelectorAll("[data-result-word] > .absolute")];
          for(const m of marks){const b=m.getBoundingClientRect();if(b.x<0||b.y<0||b.right>innerWidth||b.bottom>innerHeight)bad.push(["mark off the glass",b.x,b.y]);m.style.display="none";}
          for(const node of result.querySelectorAll("button,[data-fit],[data-review]")){
            const b=node.getBoundingClientRect();
            if(b.x< -1||b.y< -1||b.right>innerWidth+1||b.bottom>innerHeight+1||b.width===0||b.height===0||node.scrollWidth>node.clientWidth+2||node.scrollHeight>node.clientHeight+3)
              bad.push([node.outerHTML.slice(0,65),b.x,b.y,b.width,b.height,node.scrollWidth,node.clientWidth,node.scrollHeight,node.clientHeight]);
          }
          for(const m of marks)m.style.display="";
          for(const word of words){
            const r=word.getBoundingClientRect();
            if(r.width<40||r.height<40)bad.push(["small",r.width,r.height]);
            const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            if(!word.contains(hit))bad.push(["covered",word.dataset.resultWord,hit?.outerHTML.slice(0,70)]);
          }
          return {said:result.querySelector("[data-line]")?.dataset.line,words:words.map(w=>w.dataset.resultWord),bad};
        });
        if(shots)await page.screenshot({path:shots+"/"+side+count+".jpg",quality:84});
        assert.equal(got.said,labels[stars]);
        assert.deepEqual(got.words.sort(),expected.sort());
        console.log(side,count,stars,got.words.length,JSON.stringify(got.bad.slice(0,2)));
        if(got.bad.length)process.exitCode=1;
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
