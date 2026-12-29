// Scene compatibility only. The built-in solver is used to exercise controls,
// never to calculate a learner's score, ability or learning rate.
const {chromium}=require("playwright"), fs=require("node:fs"), assert=require("node:assert/strict");
const out=process.env.LEARNING_OUTPUT;
async function inspect({id,level,seed}){
  const q=__quest;
  q.closeAll();q.fresh(0);
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const words=["derecha","izquierda","salta","abre","casa","pan","rojo","la manzana","agua","árbol","mesa","libro"].map(es=>q.words.find(w=>w.es===es)).filter(Boolean);
  words.forEach(w=>q.study(w.id));
  const pk=q.backpack(words,words.length);
  if(id==="aventura")q.pickLevel(0,0,words);
  if(id==="frases"){
    q.launch(id,undefined,undefined,level,false,true);
    const chosen=q.pack();
    chosen.words.forEach(w=>q.study(w.id));
    q.closeAll();q.launch(id,undefined,undefined,level,true,true,chosen);
  }else q.launch(id,words,undefined,level,true,true,pk);
  const c=q.session(),s=c.scene, g=q.engine.g;
  for (const w of c.pack.words)c.pack.practice(w,true,5);
  const score=()=>c.pack.words.reduce((a,w)=>a+q.card(w.id).right+q.card(w.id).wrong,0);
  const old=score();
  const draw=()=>{g.save();g.resetTransform();s.draw(g);g.restore()};
  let hint=false, contacts=0;
  for(let i=0;i<(id==="carriles"?1800:780) && !c.over && !c.correct && !c.wrong;i++){
    if(i%12===0)draw();
    if(i===30)hint=c.useHint();
    if(i>=36 && i%5===1){
      if(s.listening?.())s.resume?.();
      const point=s.solve?.();
      if(Number.isFinite(point?.x) && Number.isFinite(point?.y)){
        s.down?.(point);s.up?.(point);contacts++;
      }
    }
    c.tick(1/60);s.update(1/60);c.fx.update(1/60);
  }
  draw();
  return {id,level,hint,contacts,answer:c.correct+c.wrong,grade:score()-old,outside:c.pack.outside.length};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME|| (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined)});
 try{
  const rows=[],errors=[];
  for(const view of ["p","l"]){
    const p=await b.newPage({viewport:view==="p"?{width:393,height:750}:{width:741,height:323},hasTouch:true,isMobile:true});
    p.on("pageerror",e=>errors.push(e.message.slice(0,130)));
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8218/");
    await p.waitForFunction(()=>window.__quest);
    await p.waitForTimeout(1200);
    const games=await p.evaluate(()=>__quest.games);
    const sample="frases flipper carrera bandejas aviones aventura parejas conecta deletrea ahorcado simon crucigrama bloques rayo campanas calle carriles gemas burbujas barriles laberinto honda".split(" ");
    for(const id of (view==="p"&&process.env.FULL?games:sample)){
      const levels=["frases","flipper","carrera","bandejas"].includes(id)?[1,5,10]:[view==="l"?1:5];
      for(const level of levels){
        const seed=+(process.env.SEED||311)+games.indexOf(id)*149+level;
        try{rows.push({view,...await p.evaluate(inspect,{id,level,seed})})}
        catch(e){errors.push([id,level,e.message.slice(0,140)])}
      }
    }
    console.log(view,rows.length,errors.length);
    await p.close();
  }
  fs.writeFileSync(out+"render.json",JSON.stringify({rows,errors})+"\n");
  console.log("answered",rows.filter(x=>x.answer).length,"hint",rows.filter(x=>x.hint).length,"errors",errors.slice(0,4));
  assert.equal(errors.length,0);
  assert.equal(rows.length,process.env.FULL?93:60);
  assert(rows.every(x=>x.hint&&x.answer),JSON.stringify(rows.filter(x=>!x.hint||!x.answer)));
  assert(rows.every(x=>!x.grade&&!x.outside),JSON.stringify(rows.filter(x=>x.grade||x.outside).slice(0,4)));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
