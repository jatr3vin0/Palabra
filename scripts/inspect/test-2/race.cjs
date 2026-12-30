// Late-lap regression. Seed the goal counter only. Tap two actual fuel
// pictures at normal speed with the diagnostic observer from tap-check.
// Inspect both painted comparison lines once the next lap starts.
const fs = require('node:fs');
const { webkit } = require('playwright');
const { observe } = require('../../qa/touch-observe.cjs');
const out = process.env.OUT;
fs.mkdirSync(out, {recursive:true});
(async () => {
  const browser = await webkit.launch();
  try {
    for (const [width,height] of [[320,525],[375,560],[360,640],[430,790],[667,300],[741,323]]) {
      const page = await browser.newPage({isMobile:true,hasTouch:true,serviceWorkers:'block',viewport:{width,height}});
      await page.addInitScript(() => {
        const proto = CanvasRenderingContext2D.prototype;
        const lineTo = proto.lineTo;
        window.lines = {};
        proto.lineTo = function(x,y) {
          if ((y===915||y===930) && this.lineWidth===9 && this.canvas.isConnected) {
            const m=this.getTransform(), c=this.canvas, b=c.getBoundingClientRect();
            const px = v => b.left+(m.a*v+m.e)*b.width/c.width;
            const py = v => b.top+(m.d*v+m.f)*b.height/c.height;
            lines[y]={left:px(230),right:px(x),top:py(y-4.5),bottom:py(y+4.5),edge:b.bottom};
          }
          return lineTo.apply(this,arguments);
        };
      });
      const url = process.env.QUEST_URL;
      if (process.env.BASE_HTML) await page.route(url, r=>r.fulfill({path:process.env.BASE_HTML,contentType:'text/html'}));
      await page.goto(url);
      await page.waitForFunction(()=>window.__quest);
      await page.evaluate(observe,{id:'carrera',level:7,gender:'girl',armor:true});
      await page.waitForFunction(()=>__quest.ready() && window.W && W.pos[W.t] && lines[930]);
      await page.waitForTimeout(700);
      const {x,y} = await page.evaluate(()=>{
        const s=__quest.session();
        s.progress=5;
        s.pushHud();
        return W.pos[W.t];
      });
      await page.touchscreen.tap(x,y);
      // The Spanish prompt holds the race until a new lane has been
      // chosen. The rival advances again only after leaving this preview.
      await page.waitForFunction(()=>W.ans.length===1 && __quest.session().scene.dbg().split===6 && W.pos[W.t]).catch(async e=>{console.error('STUCK',width,JSON.stringify(await page.evaluate(()=>({ans:W.ans,t:W.t,pos:W.pos,race:__quest.session().scene.dbg(),over:__quest.session().over,ready:__quest.ready(),hidden:document.hidden}))),'tapped',x,y);throw e});
      const next=await page.evaluate(()=>W.pos[W.t]);
      await page.touchscreen.tap(next.x,next.y);
      await page.waitForFunction(()=>lines[930].right-lines[930].left>innerWidth*.1,null,{timeout:35000}).catch(async e=>{
        console.error(await page.evaluate(()=>({lines,t:__quest.session().t,ans:W.ans,race:__quest.session().scene.dbg()})));
        await page.screenshot({path:out+'/timeout-'+width+'.jpg'});
        throw e;
      });
      await page.waitForTimeout(350);
      const result = await page.evaluate(()=>{
        const keys=[...document.querySelectorAll('#arcade-controls button,#pal-power')];
        const blocked=[];
        for(const [y,b] of Object.entries(lines)){
          if(b.bottom>Math.min(b.edge,innerHeight)) blocked.push(y+' cropped');
          for(const el of keys){
            const k=el.getBoundingClientRect();
            if(k.width && k.height && b.right>k.left && b.left<k.right && b.bottom>k.top && b.top<k.bottom)
              blocked.push(y+' behind '+(el.dataset.dir||el.id));
          }
        }
        return {answers:W.ans,lines,blocked};
      });
      console.log(JSON.stringify({width,height,...result}));
      if(result.blocked.length || result.answers.length!==1 || !result.answers[0]) process.exitCode=1;
      await page.screenshot({path:out+'/race-'+width+'.jpg',quality:91});
      await page.close();
    }
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
