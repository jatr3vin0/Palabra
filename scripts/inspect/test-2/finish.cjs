// Diagnostic only. Extract the installed contract player in memory. Preserve
// its assertions, clock, hardware and level initialization. Measure a missed
// final call separately from a deliberate pause in a physical encounter.
const {play}=require('../../qa/game-contract.cjs'),{chromium}=require('playwright');
const fs=require('node:fs');
const out=process.env.OUT||'docs/test-evidence-2/finish';
fs.mkdirSync(out,{recursive:true});
function encounter(id,s,c){
 switch(id){
  case 'aventura':return (s.guardian&&s.x>=s.lair-260)||([5,10].includes(c.level)&&c.progress>=c.goal-2);
  case 'zona':return c.progress>=7&&s.scroll>1930&&s.guard>0;
  case 'rayo':return s.t>=s.arrival;
  case 'capsulas':return s.distance===s.end;
  case 'modulo':return s.stage===s.total;
  case 'comando':case 'ladrillos':case 'escuadron':return !!s.boss;
  case 'selva':return s.boss.stage>0&&s.boss.hp>0;
  case 'arcoiris':return s.crabs.some(a=>a.guard&&!a.dead);
  case 'justa':return s.dragon>=0;
  case 'misiles':return s.wave===4&&c.progress===c.goal-1;
  case 'nieve':return s.foes.some(a=>a.max===6&&!a.gone);
  case 'laberinto':return s.duel>0&&s.floor===3;
  case 'campanas':return s.owl>0&&c.progress>=c.goal-1;
  default:return c.progress===c.goal-1;
 }
}
// Separate exposure trials. A loss of armor is tracked independently
// from a heart, which can be restored by the next clean streak.
function protection(id,s){
 switch(id){
  case 'rayo': return s.hull;
  case 'capsulas': return s.armor;
  case 'nieve':case 'campanas': return Number(s.shield);
  default: return null;
 }
}
function extended(id,s,c,revision){
 switch(id){
  case 'aventura': return s.guardian&&s.x>=s.lair-260;
  case 'pompas': return s.hp>0;
  case 'invasores': return s.shellCount>0&&!s.loading;
  case 'arcoiris': return !s.cache&&s.crabs.some(a=>a.guard&&!a.dead&&Math.abs(a.bar.h-s.hero.h)<100);
  case 'nieve': return !s.supply&&s.foes.some(a=>a.max===6&&!a.gone&&Math.abs((revision?a.ice.y:a.y)-s.hero.y)<120);
  case 'neon': return !s.live&&!s.unlocked&&c.progress===c.goal-1;
  case 'bombas':return revision?s.stage===2&&s.masks.length>0&&!s.call:!s.call&&s.masks.length>0&&c.progress>=c.goal-1;
  case 'ciempies':return !s.live&&c.progress===c.goal-1;
  case 'comecocos':return !s.fruit.length&&c.progress===c.goal-1;
  default: return undefined;
 }
}
const inject=`
      const m=window.trial, ordinary=(${encounter.toString()})(id,state,c);
      const liveBoss=m.extended?((${extended.toString()})(id,state,c,m.revision)??ordinary):ordinary;
      const marker=()=>[+(frames/60).toFixed(2),c.progress,c.lives,c.wrong,
        Math.round(state.hero?.x??state.x??state.plane?.x??0),Math.round(state.hero?.y??state.y??state.plane?.y??0)];
      if(m.extended){
        const n=(${protection.toString()})(id,state);
        if(m.inFight&&m.prior&&c.lives<m.prior)m.inside.push(marker());
        if(m.inFight&&n!==null&&m.previousArmor>n)m.armor.push([marker(),m.previousArmor,n]);
        m.previousArmor=n;
        if(liveBoss)m.active++;
      }
      if(liveBoss&&!m.inFight){m.inFight=true;m.phases.push([marker()]);}
      if(!liveBoss&&m.inFight){m.phases.at(-1).push(marker());m.inFight=false;}
      if(m.phases.length&&m.prior&&c.lives<m.prior)m.hits.push(marker());
      m.prior=c.lives;
      if(m.usePower&&id==='laberinto'&&m.hits.length&&!state.dead&&!state.wait){
        const key=document.querySelector('#pal-power:enabled');
        if(!m.used&&key){key.click();m.used=[frames,state.me,state.duel];}
        if(state.me!==m.route.at(-1)?.[1])m.route.push([frames,state.me,state.duel]);
      }
      if(c.wrong&&!m.miss)m.miss=marker();
      if(m.mode==='pause'&&liveBoss&&m.hits.length===0&&m.idle<60*(m.extended?32:10)){
        if(!m.idle&&m.paint){
          for(let i=0;i<3;i++){engine.paint(performance.now());await new Promise(r=>setTimeout(r,45));}
          engine.paint(performance.now());m.image=engine.g.canvas.toDataURL('image/jpeg',.85).split(',')[1];}
        m.idle++;engine.dpadHeld.clear();engine.keys.clear();
        c.tick(1/60);scene.update(1/60);engine.dpadHeld.seen();engine.keys.seen();c.fx.update(1/60);
        continue;
      }
`;
const source=(process.env.DIRECT?require('./miss.cjs')(play,true):play).toString();
if(!source.includes('const state = debug();')||!source.includes('c.progress === 2 && !c.wrong'))throw Error('contract changed');
const gate=`
      if(window.trial.paint){
        const end=performance.now()+35000;
        while(engine.gate&&performance.now()<end){
          engine.paint(performance.now());await new Promise(r=>setTimeout(r,20));
        }
        if(engine.gate)throw Error("Image gate stuck");
      }
`;
const driver=eval('('+source.replace("const debug = () => scene.dbg();",gate+"const debug = () => scene.dbg();")
 .replace('scene.draw(engine.g);','if(window.trial.paint)engine.paint(performance.now());else scene.draw(engine.g);')
 .replace('const state = debug();','const state = debug();'+inject)
 .replace('c.progress === 2 && !c.wrong','c.progress === c.goal - 1 && !c.wrong')+')');
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:393,height:750},serviceWorkers:'block'});
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{
   const q=__quest;q.closeAll();
   Object.assign(q.save(),{gender:'boy',stage:2,muted:true});
   q.play('carriles');cancelAnimationFrame(q.engine.raf);q.unlockAll();window.sessionPrototype=Object.getPrototypeOf(q.session());
   window.packs={normal:q.session().pool().slice(0,100)};
  });
  const ids=process.argv.slice(2);
  for(const id of ids)for(const level of (process.env.LEVELS||(id==='aventura'?'4,8,10':'5,10')).split(',').map(Number)){
   for(const mode of (process.env.MODE||'pause,miss').split(',')){
    await p.evaluate(([mode,paint,extra,power])=>window.trial={mode,idle:0,hits:[],phases:[],paint,
      ...(power?{usePower:true,route:[]}:{}),
      ...(extra?{extended:true,revision:extra==='2',armor:[],inside:[],active:0}:{})},[mode,!!process.env.PAINT,process.env.EXPOSURE,!!process.env.POWER]);
    const r=await p.evaluate(driver,{id,level,test:mode==='miss'?'recover':'A',pack:'normal'}).catch(e=>({error:e.message.slice(0,240)}));
    const {image,...m}=await p.evaluate(()=>trial);
    if(image&&level>=8)fs.writeFileSync(out+'/'+id+'-'+level+'.jpg',Buffer.from(image,'base64'));
    console.log(JSON.stringify({id,level,mode,ok:!!r.pass,win:r.win,ended:r.ended,progress:r.progress,seconds:r.seconds,wrong:r.wrong,penalties:r.penalties,...m,error:r.error}));
   }
  }
 }finally{await b.close()}
})();
