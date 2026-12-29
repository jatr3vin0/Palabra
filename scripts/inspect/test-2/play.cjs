// Direct launch, then stock clocks and native touchscreen taps from eyes.cjs.
// Optional diagnostic observer records results only. Never feeds the player.
const browser=process.env.BROWSER||'webkit';
const {[browser]:driver}=require('playwright'),fs=require('node:fs'),eyes=require('./eyes.cjs');
const atlas=require('../../../src/quest/data/pictos-atlas.json');
const words=require('../../../src/quest/data/vocab5000.json');
const dict=words.filter(w=>atlas[w.id]).slice(0,80).map(w=>[w.es,...atlas[w.id]]);
// Ordinary bilingual dictionary for interpreting visible English prompts.
const glossary=[...fs.readFileSync(require.resolve('../../../src/quest/words.ts'),'utf8')
 .matchAll(/id: "ph-[^"]+", es: "([^"]+)", en: "([^"]+)"/g)].map(([,es,en])=>[en,es]);
const env=process.env, out=env.OUT||'docs/test-evidence-2/live';
fs.mkdirSync(out,{recursive:true});
const ids=process.argv.slice(2), levels=(env.LEVELS||'1,5,10').split(',').map(Number);
const queue=env.RETRY?JSON.parse(fs.readFileSync(env.RETRY)):ids.flatMap((id,i)=>levels.map(l=>({id,l,size:({1:i%2?1:0,5:i%2?0:1,10:i%2?1:2})[l]||0})));
function decide(id,seen,mem,legacy){
 const {ask,icons,keys,controls:pad,progress}=seen, now=Date.now();
 const match=icons.find(k=>ask.split('\n').includes(k.word));
 const pick=arr=>arr[(mem.n++)%arr.length];
 if(mem.goal!==progress||mem.ask!==ask){mem.goal=progress;mem.ask=ask;mem.change=now;mem.last=''}
 const idle=now-mem.change;
 if(seen.focus&&id==='misiles'&&!icons.length){
  const sight=seen.markers.find(a=>a.color==='#eefaff');
  if(!sight||!pad.up||mem.sight&&Math.hypot(sight.x-mem.sight.x,sight.y-mem.sight.y)<16)return;
  mem.sight=sight;
  return [pad.up,'moving crosshair'];
 }
 if(seen.focus&&id==='bombas'&&(progress==='4/8'||progress==='8/8')){
  const exit=seen.markers.find(a=>a.color==='#7dffd8');
  if(exit){
   if(now-(mem.door||0)<2750)return;
   mem.door=now;return [exit,'door'];
  }
 }
 if(!legacy&&!seen.focus&&id==='bombas'&&progress==='8/8'){
  const door=seen.markers.find(k=>['#7dffd8','#5cffef','#85ffd3'].includes(k.color));
  if(door&&now-(mem.travel||0)>3000){mem.travel=now;return [door,'escape']}
  if(mem.travel&&now-mem.travel<2900)return;
 }
 if(!legacy&&(!icons.length||id==='bombas'&&progress==='8/8')){
  if(id==='escalada'){
   const ledge=keys.find(k=>k.s==='⇣')||seen.markers.find(k=>k.color==='#ffea89');
   if(ledge)return [ledge,'wind marker'];
   return;
  }
  if(id==='vuelo'){
   const gaps=[];
   for(const top of seen.shapes.filter(k=>k.size<0)){
    const bottom=seen.shapes.find(k=>k.x===top.x&&k.size>0&&k.y>top.y);
    if(bottom)gaps.push({x:top.x,y:(top.y+bottom.y)/2});
   }
   const gap=gaps.filter(k=>k.x>innerWidth*.155).sort((a,b)=>a.x-b.x)[0];
   if(gap){
    if(mem.gap&&gap.x<mem.gap.x+20&&now-mem.gap.at<3900){mem.gap.x=gap.x;return}
    if(gap.x<innerWidth*.265&&mem.gap)return;
    mem.gap={...gap,at:now};return [gap,'through opening'];
   }
   if(mem.gap&&now-mem.gap.at<2100)return;
   const ring=seen.markers.filter(k=>k.color==='#fff2ba'&&k.x>innerWidth*.19).sort((a,b)=>a.x-b.x)[0];
   if(ring&&(!mem.ring||now-mem.ring>740)){mem.ring=now;return [ring,'fly to ring']}
   if(mem.ring&&now-mem.ring<1680)return;
   mem.ring=now;return [{x:innerWidth*.4,y:innerHeight*.5},'flap'];
  }
  if(id==='arcoiris'||id==='laberinto'){
   const up=keys.find(k=>k.s==='⇧');
   if(up)return [up,'ascend'];
   if(id==='arcoiris'){
    const target=keys.find(k=>k.s==='↓');
    if(target)return [target,'aim at guard'];
    if(idle>10500&&mem.n++%2)return [pad.down,'sink bridge'];
    const beam=seen.markers.find(k=>k.color==='#fef7a5');
    if(beam)return;
    return [{x:innerWidth*pick([.55,.43,.62,.38]),y:innerHeight*.46},'cast'];
   }
  }
  if(id==='nieve'||id==='pompas'){
   const frozen=keys.find(k=>k.s==='↔');
   if(frozen)return [frozen,'roll'];
   const creature=seen.shapes.filter(k=>k.y>innerHeight*.26&&k.size>innerHeight*.04&&k.size<innerHeight*.18);
   if(creature.length&&!seen.markers.some(k=>['#87f9ff','#ff7d46'].includes(k.color))){
    if(now-(mem.hunt||0)<2300)return;
    mem.hunt=now;return [pick(creature),'pursue figure'];
   }
  }
  if(id==='bombas'){
   const open=seen.markers.find(k=>k.color==='#7dffd8'||k.color==='#5cffef');
   if(open){
    if(now-(mem.door||0)<2500)return;
    mem.door=now;return [open,'escape'];
   }
   const fuse=seen.markers.find(k=>k.color==='#ff7637'||k.color==='#ffef92');
   if(fuse)return [pad[pick(['right','down','left','up'])],'evade'];
   if(mem.n++%4===0&&pad.act)return [pad.act,'plant'];
   return [{x:innerWidth*pick([.49,.63,.32,.46]),y:innerHeight*pick([.39,.57,.66])},'seek cover'];
  }
  if(id==='excava'){
    if(keys.some(k=>k.s==='↑')&&seen.markers.some(k=>k.color==='#a8ffda'))
      return [seen.markers.find(k=>k.color==='#a8ffda'),'lift'];
    if(seen.markers.some(k=>k.color==='#ffda67'))return;
  }
  const marks={
   barriles:['#78ffdb','#5ff9ef'],laberinto:['#ffda6a'],excava:['#a8ffda','#87ffdd','#ffda67','#74fffe','#9beeff99','#ffd255'],
   serpiente:['#ffdf8a'],piramide:['#fff4a1','#fff693'],hamburguesa:['#ffdc64'],
   defensor:['#ffea66','#ffdc5b','#e4a2ff','#ff3046'],justa:['#ffdf54','#ff8e67','#ffdb66','#ffe077'],
   pompas:['#ff7d46','#87f9ff','#ff9253','#ff633d'],nieve:['#ffa05d','#9be4ff','#ffdf75'],
   neon:['#44ffdc','#ff8cea','#febe53','#84aaff','#f7ff67']
  };
  if(id==='defensor'){
   if(seen.markers.some(a=>a.color==='#61fff6'))return;
   if(now-(mem.fly||0)<1500)return;
   mem.fly=now;
   if(pad['pal-power']&&now-mem.start>12000&&!mem.usedBoost){mem.usedBoost=true;return [pad['pal-power'],'burst']}
  }
  for(const color of marks[id]||[]){
   const visible=seen.markers.filter(a=>a.color===color&&(id!=='neon'||(a.r>10&&a.sweep>6.2)));
   if(id==='barriles'&&color==='#5ff9ef'&&visible.length)mem.cage=visible[0];
   if(visible.length&&(id!=='barriles'||progress==='8/8'))return [visible[0],'marker'];
  }
 }
 if(!legacy&&id==='barriles'&&progress==='8/8'){
  const captive=seen.markers.find(a=>a.color==='#5ff9ef');
  if(captive)return [captive,'rescue'];
  if(mem.cage)return [mem.cage,'rescue traveler'];
  // The top-right platform stays visible after the cage ring is gone.
  const right=innerWidth>innerHeight?.646:.862;
  return [{x:innerWidth*right,y:innerHeight*.355},'top platform'];
 }
 if(!legacy&&id==='buscaminas'&&!match&&!icons.length){
  const echo=seen.markers.find(a=>a.color==='#76ffe4');
  if(echo)return [echo,'safe echo'];
  const beacon=seen.markers.find(a=>a.color==='#6dfff1'||a.color==='#ffda69');
  if(beacon)return [beacon,'beacon'];
  if(window.readMines){
   const choices=readMines(keys);
   if(choices?.length&&idle>2000)return [pick(choices),'count neighbors'];
  }
  if(!mem.began){mem.began=now;return}
  if(now-mem.began>8000&&pad['pal-power']&&!mem.sweep){mem.sweep=1;return [pad['pal-power'],'sonar']}
  const pos=(mem.n++*13)%36;
  const portrait=innerWidth<innerHeight;
  const x=portrait?innerWidth*(.132+pos%6*.1472):innerWidth*(.334+pos%6*.089);
  const y=portrait?innerHeight*(.329+Math.floor(pos/6)*.07):innerHeight*(.35+Math.floor(pos/6)*.107);
  return [{x,y},'probe'];
 }
 if(!legacy&&id==='empuja'){
  if(window.observeDepot&&!icons.length&&ask.includes('▣')){
   const board=observeDepot(keys);
   if(board){

    const key=JSON.stringify(board);
    if(mem.map===key)mem.still++;else mem.still=0;
    mem.map=key;
    if(mem.still>4){mem.still=0;return [board.reset,'restart room']}
    if(mem.stars&&mem.starGoal===progress&&board.stars.length<2&&mem.stars.includes(board.me))board.stars=mem.stars;
    if(board.stars.length===2){mem.stars=board.stars;mem.starGoal=progress}
    const move=crateMove(board);
    if(move)return [pad[move],'route '+move];
   }
  }
  const targets=seen.markers.filter(a=>a.color==='#ffbb46'||a.color==='#56ebef');
  if(icons.length&&targets.length)mem.docks=targets;
  if(!icons.length&&mem.docks?.length){
   const land=seen.markers.find(a=>a.color==='#008f7f');
   if(land)return [land,'push to arrow'];
   const undo=keys.find(k=>k.s==='←'&&k.y>innerHeight*.6);
   if(undo)return [pad.act,'undo'];
   if(now-(mem.push||0)<1350)return;
   mem.push=now;
   if(idle<19000)return [mem.docks[Math.floor(mem.n++/3)%mem.docks.length],'push'];
   return [pad[pick(['left','up','right','up','left','down','right','act'])],'walk'];
  }
 }
 if(!legacy&&id==='pildoras'&&!icons.length&&ask.includes('↓')){
  const signal=keys.find(k=>['⇐','⇒','⇓','↔','↻'].includes(k.s));
  if(signal){
   let dir={'⇐':'left','⇒':'right','⇓':'down','↔':'left','↻':'up'}[signal.s];
   mem.turns=dir==='up'?(mem.turns||0)+1:0;
   if(mem.turns>=4){mem.turns=0;dir='down'}
   return [pad[dir],'dose '+dir];
  }
  const stop=pick([.3,.3,.68,.3,.52,.6,.45,.4]);
  return [{x:innerWidth*.5,y:innerHeight*.415},'drag', {x:innerWidth*stop,y:innerHeight*.415},215];
 }
 if(!legacy&&id==='burbujas'){
  const star=keys.find(k=>k.s==='✦'&&k.y<innerHeight*.7);
  if(star&&(ask.includes('\n')||!icons.length||icons.length===1))return [star,'break seal'];
 }
 if(!legacy&&['bloques','pildoras','gemas','columnas'].includes(id)&&!icons.length&&pad.down){
  const d=pick(['down','left','left','down','right','right','down','up','down']);
  return [pad[d],d];
 }
 if(!legacy&&id==='burbujas'&&!icons.length){
  return [{x:innerWidth*pick([.5,.35,.58,.64,.29]),y:innerHeight*.42},'launch'];
 }
 if(id==='simon'&&now-mem.start<3600)return;
 if(!legacy&&id==='conecta'){
  if(match)return [match,'route',null,1150];
  if(idle<5200)return;
 }
 const spelling=['ahorcado','crucigrama','adivina','deletrea'].includes(id);
 if(match&&(legacy||!spelling)&&(!mem.last||now-mem.last>2900)){
  mem.last=now;return [match,'picture'];
 }
 if(legacy&&id==='conecta'&&idle>4200&&icons.length)return [pick(icons),'try route'];
 if(id==='parejas'&&seen.audible){
  const sounds=icons.filter(a=>a.word==='🔊');
  const pictures=icons.filter(a=>a.word!=='🔊');
  // In a practiced profile the same tile can instead show a printed word.
  // Memorize only matches actually visible together during the preview.
  if(seen.words&&!sounds.length){
   const pairs=pictures.map(p=>[keys.find(k=>k.s.toLowerCase()===p.word.toLowerCase()),p]).filter(a=>a[0]);
   if(pairs.length>1&&(!mem.written||!mem.written.length)&&!mem.nextCard){
    const layout=pairs.map(([k,p])=>[k.s,Math.round(k.x/8),Math.round(p.x/8)]).join(',');
    if(layout!==mem.layout&&now-(mem.lastPair||0)>1800){
     mem.layout=layout;
     mem.written=pairs.slice();
    }
   }
   if(mem.nextCard){
    if(now-mem.firstAt<1080)return;
    const p=mem.nextCard;mem.nextCard=null;mem.lastPair=now;
    return [p,'preview picture'];
   }
   if(mem.written?.length&&now-(mem.lastPair||0)>1100){
    const [k,p]=mem.written.shift();
    mem.firstAt=now;mem.nextCard=p;
    return [k,'preview word'];
   }
  }
  if(!mem.cards||(!mem.cards.length&&!mem.other)){
   if(!sounds.length||sounds.length!==pictures.length||now-(mem.lastPair||mem.start)<1600)return;
   mem.cards=sounds.slice();mem.paint=pictures.slice();
  }
  if(mem.other){
   const heard=seen.heard;
   if(!heard||heard.at<=mem.speaker){
    if(now-mem.speaker<3300)return;
   }
   const dest=mem.paint.find(k=>k.word===heard?.word)||mem.paint[0];
   if(!dest)return;
   mem.paint=mem.paint.filter(k=>k!==dest);
   mem.lastPair=now;mem.other=false;
   return [dest,heard?.word===dest.word?'heard':'try pair'];
  }
  if(now-(mem.lastPair||0)<1400)return;
  const pos=mem.cards.shift();mem.other=true;mem.speaker=now;
  return [pos,'listen'];
 }
 if(id==='parejas'){
  // Alternate speaker and image. Try different pairs when sound is unavailable.
  if(!icons.length&&idle<8500)return;
  if(mem.other){const k=mem.other;mem.other=null;return [k,'pair']}
  if(icons.length){
   mem.other=pick(icons);
   const first=icons[0], p=icons.find(a=>Math.abs(a.x-first.x)>16);
   const dx=p?Math.abs(first.x-p.x):innerWidth/3;
   const slot=pick([0,1,2,3,4,5]);
   return [{x:innerWidth*((slot%3)+.5)/3,y:Math.min(...icons.map(k=>k.y))+Math.floor(slot/3)*Math.min(86,dx)},'try card'];
  }
 }
 if(['deletrea','ahorcado','crucigrama','adivina','frases'].includes(id)){
  const clue=id==='frases'?seen.translated:icons[0]?.word||ask;
  const letters=keys.filter(k=>k.y>innerHeight*(id==='frases'?.55:.38)&&/^[a-záéíóúüñ]+$/i.test(k.s));
  if(!legacy){
   const normalize=s=>s.toLowerCase().replace(/[áéíóúü]/g,c=>'aeiouu'['áéíóúü'.indexOf(c)]).replace(/[^a-zñ]/g,'');
   const word=normalize(clue||'');
   if(!word||!letters.length||(!icons.length&&id!=='frases'))return;
   if(mem.clue!==word||mem.prev!==progress){
    mem.clue=word;mem.prev=progress;mem.i=0;mem.used=[];mem.keyAt=0;mem.consumed=[];
   }
   if(id==='adivina'){
    if(seen.focus){
     if(seen.markers.some(k=>k.color==='#ffce84'))return;
     const slots=letters.filter(k=>k.dial&&k.s.length===1);
     const rows=slots.sort((a,b)=>a.y-b.y).reduce((rows,cell)=>{
      const row=rows.find(a=>Math.abs(a[0].y-cell.y)<innerHeight*.034);
      if(row)row.push(cell);else rows.push([cell]);
      return rows;
     },[]).filter(a=>a[0].y>innerHeight*.47&&a[0].y<innerHeight*.81);
     const cells=rows.flatMap(a=>a.sort((p,q)=>p.x-q.x));
     if(seen.lever){
      if(mem.round!==progress+word){mem.round=progress+word;mem.active=-1}
      if(seen.lever==='wait'||now<(mem.hold||0))return;
      const lever={x:innerWidth*.5,y:innerHeight*.89};
      if(seen.lever==='brake'){
       if(mem.active>=0&&(cells.length!==word.length||normalize(cells[mem.active]?.s||'')!==word[mem.active]))return;
       mem.hold=now+720;
       mem.active=-1;
       return [lever,'pause rolling dials'];
      }
      if(cells.length!==word.length)return;
      const at=cells.findIndex((k,i)=>normalize(k.s)!==word[i]);
      if(at===-1){
       mem.hold=now+1850;
       return [lever,'green lever'];
      }
      mem.active=at;
      mem.hold=now+200;
      return [cells[at],'start dial'];
     }
     if(cells.length!==word.length){
      // If the letters are still rolling, stop the visible wheels with
      // the same lever. Never submit a row inferred from hidden dials.
      if(seen.brake&&slots.length&&now-(mem.braked||0)>2600){
       const visible=slots.map(k=>k.s+Math.round(k.y/4)).join('');
       const motion=mem.rolling&&mem.rolling!==visible;
       mem.rolling=visible;
       if(motion){
        mem.braked=now;
        return [{x:innerWidth*.5,y:innerHeight*.89},'stop moving row'];
       }
      }
      return;
     }
     const diff=cells.find((k,i)=>word[i]!==normalize(k.s));
     if(diff)return [diff,'turn visible dial'];
     return [{x:innerWidth*.5,y:innerHeight*.9},'submit completed row'];
    }
    const dials=letters.filter(k=>k.s.length===1).sort((a,b)=>a.x-b.x);
    const row=dials.filter(k=>Math.abs(k.y-innerHeight*.635)<innerHeight*.055);
    const d=row.find((k,i)=>word[i]&&word[i]!==normalize(k.s));
    if(d&&mem.n++%6!==5)return [d,'dial'];
    return [{x:innerWidth*.5,y:innerHeight*.89},'lever'];
   }
   if(now-mem.keyAt<(id==='deletrea'?1250:460))return;
   const sequence=id==='crucigrama'?word.slice(-7):id==='ahorcado'?[...new Set(word)].join(''):word;
   if(id==='crucigrama'){
    const tiles=letters.filter(k=>k.wheel);
    const next=sequence[tiles.filter(k=>k.on).length];
    const tap=tiles.find(k=>!k.on&&next===normalize(k.s));
    if(!tap)return;
    mem.keyAt=now;return [tap,'wheel'];
   }
   const free=k=>!mem.used.some(u=>u.s===k.s&&Math.hypot(u.x-k.x,u.y-k.y)<12);
   const target=letters.find(k=>free(k)&&sequence.slice(mem.i).startsWith(normalize(k.s))&&normalize(k.s));
   if(target){
    mem.keyAt=now;mem.used.push(target);mem.i+=normalize(target.s).length;
    return [target,'spell'];
   }
   if(now-mem.keyAt>3500&&mem.i>0){mem.i=0;mem.used=[];mem.keyAt=now}
   if(id==='frases'&&idle>6500&&letters.length)return [pick(letters),'wagon'];
   return;
  }
  if(!letters.length)return;
  if(clue!==mem.clue){mem.i=0;mem.clue=clue}
  if(id==='adivina'&&mem.n%4===3){mem.n++;return [{x:innerWidth/2,y:innerHeight*.94},'lever']}
  const word=clue.toLowerCase().replace(/[^a-zñáéíóúü]/g,'');
  if(!mem.i||mem.i>=word.length)mem.i=0;
  const want=letters.find(k=>word.slice(mem.i).startsWith(k.s.toLowerCase()));
  if(want){mem.i+=want.s.length;return [want,'spell']}
  return [pick(letters),'try letter'];
 }
 if(!legacy){
  // Give an already selected picture time to arrive without steering away.
  if(match&&idle<11000)return;
  const travel=(x,y)=>({x:Math.round(innerWidth*x),y:Math.round(innerHeight*y)});
  const playing=!/[a-záéíóúüñ]/i.test(ask)||idle>3800;
  if(!playing)return;
  if(id==='modulo'&&idle<4200)return;
  if(!match&&!icons.length){
   if(id==='selva'&&pad.right&&pad.up){
    const arrow=keys.find(a=>a.s==='↑');
    const code=keys.find(a=>a.s.endsWith('/4'));
    if(code){
     if(keys.some(a=>a.s==='↓'))return [pad.down,'duck',null,740];
     const k=keys.find(a=>a.s===code.s[0]);
     if(!k)return;
     if(seen.pilot){
      const radius=Math.max(14,Math.abs(keys.find(a=>a.s==='⋔')?.x-keys.find(a=>a.s==='━')?.x)*.19||0);
      const dx=k.x-seen.pilot.x;
      if(Math.abs(dx)<radius)return;
      const duration=Math.min(800,Math.max(95,Math.abs(dx)*1700/(innerWidth>innerHeight?365:innerWidth)));
      return [dx>0?pad.right:pad.left,'align under symbol',null,duration];
     }
     const slot=Math.round(((k.x-innerWidth/2)/innerWidth)*3.4);
     if((mem.aim||0)===slot)return;
     const steps=slot-(mem.aim||0);mem.aim=slot;
     return [steps>0?pad.right:pad.left,'line up',null,Math.abs(steps)*480];
    }
    if(arrow&&progress==='3/8'&&!ask){
     const d=arrow.x<innerWidth*.5?-1:1;
     const prev=mem.ledge||0;
     mem.ledge=prev===d?0:d;
     if(d===prev)return [pad.up,'jump',null,300];
     return [d<0?pad.left:pad.right,'climb',pad.up,prev?465:275];
    }
    const other=pad[pick(['up','up','act','up','up','up'])]||pad.up;
    return [pad.right,'cross',other,840];
   }
   if(id==='modulo'){
    if(progress.startsWith('7/')||progress==='8/8')return [travel(.76,.55),'eye'];
    return [travel(.48,.52),'align'];
   }
   if(id==='aventura'&&pad.right&&pad.up)
    return [pad.right,'run',pad.up,mem.n++%3===2?825:670];
   if(['comando','tuberias','barriles','arcoiris','pompas','nieve','hamburguesa'].includes(id)&&pad.right&&pad.up){
    const d=pick(['right','right','up','right','left','left','up','left']);
    const other=pad[d]===pad.up?null:(mem.n%4===0?pad.act||pad.down||pad.up:pad.up);
    return [pad[d],'hold',other,420];
   }
   if(['rayo','capsulas','modulo','campanas','escuadron','aviones','defensor','neon'].includes(id))
    return [travel(pick([.46,.58,.69,.5,.32,.4]),.63),'steer'];
   if(id==='zona')return [travel(.5,.48),'core'];
   if(id==='piramide'&&pad.act)return [pad.act,'diamond'];
   if(['calle','piramide'].includes(id)&&pad.up)return [pad.up,'advance'];
   if(id==='ladrillos'||id==='honda')return [travel(pick([.5,.37,.52,.66]),.42),'aim'];
   if(id==='flipper')return [travel(pick([.32,.68]),.84),'flip'];
   if(id==='vuelo')return [travel(.55,.52),'flap'];
   if(id==='misiles')return [travel(pick([.35,.55,.65,.23]),.53),'intercept'];
  }
 }
 if(!match&&icons.length&&idle>3200&&(!mem.last||now-mem.last>2700)){
  mem.last=now;return [pick(icons),'try picture'];
 }
 if(/[a-záéíóúüñ]/i.test(ask)&&idle<4300)return;
 if(id==='piedras'&&ask.includes('◆'))return [pad.up,'leap'];
 if((id==='aventura'||id==='comando')&&!match&&pad.right){
  const d=pick(['right','up','right','down']);return [pad[d],d];
 }
 if(!match||idle>5200){
  const options=['right','up','right','act','left','up','down','pal-power'].filter(k=>pad[k]);
  if(options.length){
   const d=pick(options);return [pad[d],d];
  }
  if(!icons.length&&idle>2800)return [{x:innerWidth*(.28+.22*(mem.n++%3)),y:innerHeight*.64},'tap board'];
 }
}
async function run(b){
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:560},serviceWorkers:'block'});
 const cd=browser==='chromium'?await p.context().newCDPSession(p):null;
 let errors=[];
 p.on('pageerror',e=>errors.push(e.message.slice(0,130)));
 if(env.HEAR)await p.addInitScript(require('./listen.cjs'),dict.map(d=>d[0]).slice(0,42));
 if(env.SLOT)await p.addInitScript(()=>{window.readHandle=true});
 if(env.LAMP)await p.addInitScript(()=>{window.litInk=true});
 if(env.BRAKE)await p.addInitScript(()=>{window.wideInk=true});
 await p.addInitScript(eyes,dict);
 if(ids.includes('buscaminas')||env.RETRY)await p.addInitScript(require('./mines.cjs'));
 if(ids.includes('empuja'))await p.addInitScript(require('./crates.cjs'));
 await p.goto(env.QUEST_URL||'http://127.0.0.1:8212/');
 await p.waitForFunction(()=>window.__quest);
 await p.evaluate(async()=>{await reference();if(window.learningAudio)await learningAudio();__quest.closeAll();__quest.learn(0)});
 while(queue.length){
  const {id,l,size}=queue.shift(),[width,height]=env.SIZE?env.SIZE.split('x').map(Number):[[375,560],[741,323],[430,790]][size];
  const name=out+'/'+id+'-'+l+'-'+width;
  await p.setViewportSize({width,height});
  await p.evaluate(([id,l])=>{
   const q=__quest;q.closeAll();q.save().gender=l===5?'girl':'boy';
   if(id==='aventura')q.pickLevel(Math.floor((l-1)/4),(l-1)%4);
   else q.play(id,undefined,undefined,l);
   const c=q.session(),log=[];
   let frames=0, maxFrameMs=0, prev=performance.now(),late=0;
   window.reportRun=()=>({frames,maxFrameMs,late,won:c.endWin,time:c.t,score:c.progress,goal:c.goal,correct:c.correct,wrong:c.wrong,log});
   let last;
   const watch=()=>{
    if(q.session()!==c)return;
    const now=performance.now(),gap=now-prev;
    frames++;maxFrameMs=Math.max(maxFrameMs,Math.round(gap));if(gap>50)late++;prev=now;
    const counts=[c.lives,c.progress,c.correct,c.wrong,c.correcting?1:0];
    if(last!==counts.join()){last=counts.join();log.push([+c.t.toFixed(2),...counts])}
    if(!c.over)requestAnimationFrame(watch);
   };
   watch();
  },[id,l]);
  await p.waitForFunction(()=>document.body.dataset.screen==='play');
  const start=Date.now(),actions=[];
  let windowStamp=0,terminal=false,shot=false,lastProgress='',lastTap=0;
  const saved=new Set();
  while(Date.now()-start<+(env.SECONDS||160)*1000){
   await p.waitForTimeout(env.SLOT&&id==='adivina'?105:id==='vuelo'?130:id==='aventura'?145:id==='empuja'?325:id==='defensor'?280:510);
   if(await p.evaluate(()=>document.body.dataset.screen==='result')){terminal=true;break}
   const t=+(0.001*(Date.now()-start)).toFixed(2);
   if(t<1.7)continue;
   const seen=await p.evaluate(id=>readGlass(id),id);
   if(env.HEAR)seen.audible=true;
   if(env.FOCUS)seen.focus=true;
   if(env.BRAKE)seen.brake=true;
   if(env.WORDS)seen.words=true;
   if(id==='frases')seen.translated=glossary.find(([en])=>seen.ask.toLowerCase().includes(en.toLowerCase()))?.[1];
   if(env.BRAKE&&id==='adivina'&&t<8)console.error(JSON.stringify({l,t,clue:seen.icons,cells:seen.keys.map(k=>[k.s,Math.round(k.x),Math.round(k.y),!!k.dial])}));
   if(env.TRACE&&t<10)console.error(id,t,JSON.stringify(seen).slice(0,500));
   if(!shot&&t>3&&env.PHOTO){await p.screenshot({path:name+'-open.jpg'});shot=true}
   if(!seen.progress)continue;
   let action=await p.evaluate(decideForPage,{seen,id,start,legacy:!!env.LEGACY_A});
   // An optional manual sequence is entered only after viewing the current
   // screen. Leave the scene running and continue recognizing vocabulary.
   if(env.MONITOR&&t-(windowStamp||0)>3){
    await p.screenshot({path:env.MONITOR+'/'+id+'.jpg',quality:92});
    fs.writeFileSync(env.MONITOR+'/'+id+'.json',JSON.stringify({t,seen,actions:actions.slice(-3)}));windowStamp=t;
   }
   if(env.HAND&&((id==='empuja'&&seen.ask.includes('▣')&&!seen.icons.length)||
      (['bombas','serpiente'].includes(id)&&seen.icons.length<2&&seen.progress!=='0/8'))){
    const file=env.HAND+'/'+id+l;
    const queue=fs.existsSync(file+'.txt')?fs.readFileSync(file+'.txt','utf8').trim():'';
    if(!saved.has('human')&&((id==='empuja'&&seen.keys.some(k=>k.s==='↔'))||queue.startsWith('!')))saved.add('human');
    if(saved.has('human')){
     const i=actions.filter(a=>a[1]==='manual').length;
     const next=queue.replace(/^!/,'').trim().split(/ +/)[i];
     if(!saved.has('step'+i)){
      await p.screenshot({path:file+'-'+i+'.jpg'});
      fs.writeFileSync(file+'.view',JSON.stringify({i,seen}));
      saved.add('step'+i);
     }
     action=null;
     if(next){
      const [x,y]=next.split(',').map(Number);
      const target=seen.controls[next]||(isFinite(x)&&isFinite(y)?{x,y}:null);
      if(target)action=[target,'manual'];
     }
    }
   }
   if(!env.LEGACY_A){
    const stamp=seen.progress!==lastProgress&&lastProgress?'advance':seen.ask==='↶'?'recover':t>35&&!seen.icons.length?'travel':'';
    if(stamp&&!saved.has(stamp)&&l===10&&env.MOMENTS){
     saved.add(stamp);await p.screenshot({path:name+'-'+stamp+'.jpg',quality:80});
    }
    lastProgress=seen.progress;
    if(t-lastTap>24&&!saved.has('stalled')){
     saved.add('stalled');await p.screenshot({path:name+'-stalled.jpg'});
    }
   }
   if(action){
    const [k,why,second,ms]=action;
    if(k&&k.x>=0&&k.x<width&&k.y>=0&&k.y<height){
     if(cd&&ms){
      const touchPoints=(why==='drag'?[k]:[k,second]).filter(Boolean).map(({x,y},i)=>({id:i+1,x,y}));
      await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
      if(why==='drag'){
       for(let i=1;i<=6;i++){
        await p.waitForTimeout(ms/6);
        await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:k.x+(second.x-k.x)*i/6,y:k.y}]});
       }
      }else await p.waitForTimeout(ms);
      await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     }else await p.touchscreen.tap(k.x,k.y);
     lastTap=t;
     actions.push([t,why,k.word||k.s||'',k.x,k.y,seen.ask,seen.progress,...(ms&&cd?[second,ms]:[])]);
    }
   }
  }
  const data=await p.evaluate(()=>reportRun());
  const result={browser,id,l,width,height,terminal,seconds:+((Date.now()-start)/1000).toFixed(1),...data,errors:errors.splice(0),taps:actions.length};
  if(!terminal||env.PHOTO||env.END)await p.screenshot({path:name+'-end.jpg'});
  fs.writeFileSync(name+'.json',JSON.stringify({...result,actions}));
  console.log(JSON.stringify(result));
 }
 await p.context().close();
}
const decideForPage=new Function('{id,seen,start,legacy}', 'if(window.hand?.start!==start)window.hand={n:0,start,change:start};return ('+decide.toString()+')(id,seen,hand,legacy)');
(async()=>{const b=await driver.launch();
 try{await Promise.all(Array.from({length:+(env.JOBS||1)},()=>run(b)))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
