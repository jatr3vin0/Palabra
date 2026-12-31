// Render the live meshes, camera, controls and shaders on the actual simulation.
// This page has no saves, dates, skipped waves, or vocabulary. The separate
// worlds-flight test goes through the whole lesson and the production bundle.
const { chromium, webkit } = require("playwright"),
  { buildSync } = require("esbuild");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const dir = process.env.SHOTS || "/tmp/world-views";
const script = buildSync({
  stdin: {
    contents: `
import {drawAt} from './src/quest/speed'
import {Run} from './src/quest/worlds/run'
import {View} from './src/quest/worlds/view'
import {ids} from './src/quest/worlds/chart'
import {drive} from './scripts/inspect/worlds-input'
const canvas=document.createElement('canvas'),sheet=document.createElement('canvas')
document.body.append(canvas);const ctx=sheet.getContext('2d')
const portrait=[375,647],wide=[667,320]
const frames=[portrait,wide]
window.ids=ids
window.checkResolution=()=>{
 canvas.style.cssText='width:375px;height:647px'
 const v=new View(canvas,new Run('aviones',12))
 try{
  // The previously unbatched first volley stalled desktop Chromium for
  // a quarter second. Check the real renderer, never a wall-clock limit.
  v.showcase(0)
  const programs=()=>v.renderer.info.programs.length
  const ready=programs()
  const cached=[...v.pool.values()].filter(p=>p.batch)
  v.showcase(0.5)
  if(cached.some(p=>p.batch.visible && p.count===0))throw Error('Stray volley in hangar')
  v.run=new Run('aviones',12)
  v.render()
  for(let i=0;i<34;i++)v.run.step(1/30,drive(v.run))
  if(!v.run.danger.length)throw Error('Volley was never fired')
  v.render()
  if(programs()!==ready)throw Error('Compiling shaders during first volley: '+ready+' -> '+programs())
  const widths=[canvas.width]
  for(const [shared,local] of [[1,0],[2,0],[2,3],[0,3],[0,0]]){
   drawAt(shared);v.quality.tier=local;v.render();widths.push(canvas.width)
  }
  return widths
 }finally{v.dispose()}
}
// A toy model can clear the bridge while the selected character loses
// both legs to the deck. Check the foot anchor with the real billboard.
window.checkBridge=()=>{
 const v=new View(canvas,new Run("aventura",1))
 try{
   v.dress=()=>true
   for(const [w,h] of frames){
     canvas.style.cssText='width:'+w+'px;height:'+h+'px'
     v.render()
     const o=v.pool.get('hero').objects[0]
     if(!o.material.map)throw Error('Missing pilgrim')
     const foot=o.position.clone().set(0,-2.7*(.865-.5),0).applyMatrix4(o.matrixWorld)
     const planks=v.pool.get('plank')
     // Compare at the player's projected depth. Far planks are much taller.
     const distance=a=>Math.abs(a.position.z/(9-a.position.y)-o.position.z/(9-o.position.y))
     const deck=planks.objects.slice(0,planks.count).reduce((a,b)=>distance(a)<distance(b)?a:b)
     if(foot.y<deck.position.y+.22*deck.scale.y)throw Error('Boots under the deck '+w+' '+foot.y+' vs '+(deck.position.y+.22*deck.scale.y))
   }
 }finally{v.dispose()}
}
window.shoot=(id,n)=>{
 const s=new Run(id,n),v=new View(canvas,s)
 let max=0,t=0,count=0,pixels=0
 if(n===1){sheet.width=5*470;sheet.height=3*710;ctx.fillStyle='#021323';ctx.fillRect(0,0,sheet.width,sheet.height)}
 const left=(n-1)%5*470,top=Math.floor((n-1)/5)*710
 ctx.fillStyle='white';ctx.font='bold 16px monospace';ctx.fillText(id+' / '+n,left,top+17)
 function snap(row){
  for(let i=0;i<2;i++){
   const [w,h]=frames[i]
   canvas.style.cssText='width:'+w+'px;height:'+h+'px'
   v.render()
   const info=v.renderer.info.render
   max=Math.max(info.calls,max);t=Math.max(info.triangles,t)
   if(!Number.isFinite(info.triangles)||info.triangles<200)throw Error('No visible scene')
   const o=v.pool.get('hero').objects[0],u=o.position.clone().project(v.eye)
   if(!o.visible||Math.abs(u.x)>1.08||Math.abs(u.y)>1.08||!Number.isFinite(u.x+u.y))throw Error('Hero is offscreen '+id+' '+n+' '+row+' '+i)
   const x=left+(i?137:0),y=top+23+row*227
   ctx.drawImage(canvas,x,y,i?328:130,i?158:222)
   const d=ctx.getImageData(x,y,121,144).data
   let lo=255,hi=0
   for(let j=0;j<d.length;j+=16){lo=Math.min(lo,d[j]);hi=Math.max(hi,d[j])}
   if(hi-lo<12)throw Error('Flat image '+id+' '+n+' '+row+' '+i)
   count++;pixels+=w*h
   if(id==='carriles'&&n===10&&row===2&&i===1&&!v.legacy){
    const full=info.triangles
    v.quality.tier=3;v.render()
    const light=v.renderer.info.render.triangles
    v.quality.tier=0;v.render()
    if(light>45000||light>=full*.65)throw Error('Scenery overload '+full+' -> '+light)
    if(v.renderer.info.render.triangles!==full)throw Error('Full detail did not recover')
   }
  }
 }
 try{
 let start=false,intercepted=false
 for(let j=0;j<12400&&!s.ended;j++){
   const u=drive(s);if(u.down)s.trigger(u.x,u.z)
   s.step(1/30,u)
   if(!start&&s.t>3.25){snap(0);start=true}
   if(!intercepted&&s.duel.active&&s.duel.t>.25){snap(1);intercepted=true}
   if(s.boss&&s.age>6.25){snap(2);break}
 }
 if(!s.boss||count!==6)throw Error('No boss '+id+' '+n)
 return {count,max,t,pixels,pic:n===15?sheet.toDataURL('image/jpeg',.90).split(',')[1]:''}
 }finally{v.dispose()}
}
`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  write: false,
  minify: true,
  define: { OffscreenCanvas: "undefined" },
  platform: "browser",
  bundle: true,
}).outputFiles[0].text;
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const browser = await (process.env.WK ? webkit : chromium).launch();
  try {
    // Both controls are ceilings. Applying two multipliers can make the
    // runway unreadable. A speed change must work without rotating the phone.
    const retina = await browser.newPage({ deviceScaleFactor: 2 });
    await retina.setContent("<html><body></body></html>");
    await retina.addScriptTag({ content: script });
    assert.deepEqual(await retina.evaluate(() => window.checkResolution()), [750, 525, 375, 375, 413, 750]);
    await retina.evaluate(() => window.checkBridge());
    await retina.close();
    const p = await browser.newPage({ viewport: { width: 850, height: 710 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 500));
    });
    await p.setContent("<html><body></body></html>");
    await p.addScriptTag({ content: script });
    const ids = await p.evaluate(() => window.ids);
    assert.equal(ids.length, 18);
    for (const id of ids) {
      for (let n = 1; n <= 15; n++) {
        const o = await p.evaluate(([id, n]) => window.shoot(id, n), [id, n]);
        assert.deepEqual(errors, []);
        assert.equal(o.count, 6);
        assert(o.max <= 90, id + " " + n + " too many draws: " + o.max);
        if (o.pic) fs.writeFileSync(path.join(dir, id + ".jpg"), Buffer.from(o.pic, "base64"));
        console.log("ok", id, n, o.count, o.max, o.t);
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
