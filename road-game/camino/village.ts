import {resolveHeartHit,wrongAnswer} from './armor.ts'
import {caption,ink,world,headroom,status,signFilter,safeTop,painter} from './art.ts'
import {robe,stride} from './costume.ts'
import {clamp} from './route.ts'
export function village(main:any,emit:(k:string,v?:any)=>void,finish:()=>void){
 const items=[
  [2,'barrel','pesado'],[4,'pot','ligero'],[8,'jug','agua'],[14,'jar','espejo'],[22,'bread','pan']
 ].map(([x,k,label])=>({x:+x,k:String(k),label:String(label),taken:false}))
 const s={push:0,onRoof:false,mirrorCoins:0,stack:0,x:0,y:0,v:0,dir:1,t:0,gate:false,door:false,fire:[10],carry:'',ash:0,sideAsh:0,key:false,cellarKey:false,cellarChest:false,guardDelay:0,shadowDelay:0,ghost:9,charge:0,mirror:false,cellar:false,hp:2,arena:false,retry:false,queued:false,leaping:false,actionLabel:"",windup:0,ball:0,egg:true,stun:0,shot:'',shotTime:0,sx:0,dx:1,ride:0,gold:0,tip:'',ttl:0,msg:'',done:false,secret:false,high:false,loaf:false,ovenTime:0,flour:false,inv:0,started:false,flames:15}
 const near=(x:number,r=1)=>Math.abs(s.x-x)<r
 const vendor=()=>17+2*Math.sin(s.t*1.7)
 function note(str:string){s.msg=str;s.ttl=1.6;emit('coin')}
 function takeKey(){
  s.carry='key'
  s.ghost=s.x-3
  s.guardDelay=2.5
  note('¡Llave! Corre a la puerta →')
 }
 function hit(){
  if(s.inv>0)return
  s.inv=1.6
  const result=resolveHeartHit(main,emit)
  if(result==='shield'){note('Escudo');return}
  if(result==='ended'){s.done=true;return}
  const lost=s.gold>0;if(lost)s.gold--;s.x=Math.max(0,s.x-2);s.msg=(s.cellar?'Sombra':s.carry==='key'?'Guardián':s.x>25?'Proyectil':'Golpe')+(lost?' · −1 moneda':' · Salta');s.ttl=1.6;emit('bad')
 }
 function attack(){
  s.windup=1.2;s.leaping=false;s.queued=false;s.retry=false
  emit('callout',s.egg?'¡Huevo!':'¡Fuego!')
 }
 function catchEgg(){
  s.ball=0;s.queued=false;s.carry='egg'
  note('¡Atrapado!');emit('callout','Lanza')
 }
 function jump(){
  if(s.arena&&!s.done&&!s.egg&&!s.shot){
   if(s.retry)attack()
   if(!s.leaping)s.queued=true
   return
  }
  if(s.done)return
  if(s.y>.02&&!s.ride)return
  s.v=s.carry==='jug'?5:s.charge>.55?12:8;s.charge=0;s.ride=0;emit('jump')
 }
 function down(){
  if(s.done||s.shot)return
  if(s.arena&&!s.carry){
   if(s.egg){
    if(s.retry)attack()
    if(s.ball&&near(s.ball,1.65))catchEgg()
    else if(s.windup||s.ball)s.queued=true
   }
   return
  }
  if(s.cellar){
   if(near(15)&&s.y>1){
    s.cellar=false
    s.gold+=3
    note('Saliste +3')
   }else if(near(14.45,.72)&&s.y<.65&&!s.cellarChest){
    if(s.cellarKey){
     s.cellarKey=false
     s.cellarChest=true
     s.gold+=5
     note('Cofre abierto · +5')
    }else note('Busca la llave del sótano')
   }
   return
  }
  if(s.mirror){
   if(near(18)){s.mirror=false;s.x=15;note('Mercado')}
   return
  }
  if(s.carry==='key'){
   if(near(21)){s.door=true;s.gold+=3;note('Puerta abierta')}
   else items.push({x:Math.max(1,s.x),k:'key',label:'llave',taken:false})
   s.carry='';return
  }
  if(s.carry==='jug'){
   const i=s.fire.findIndex(x=>near(x,.95))
   if(i>=0){if(i===0&&s.fire.length>1){s.flames=15;note('Foco apagado · 15 s')}if(s.t-s.ovenTime<6&&!s.flour){s.flour=true;main.shield++;note('Pan salvado · escudo')}s.fire.splice(i,1);s.gold+=2;note(s.flour?'Pan salvado · escudo':'Fuego apagado +2')}
   const jug=items.find(it=>it.k==='jug')!;jug.taken=false;jug.x=i>=0?8:s.x;s.carry='';return
  }
  if(s.carry==='bread'&&near(24)&&s.y>1.9){s.x=30;s.loaf=true;s.carry='';note('Atajo del pan');return}
  if(s.carry){
   s.shot=s.carry
   s.shotTime=s.t
   s.sx=s.x
   s.dx=s.shot==='egg'?1:s.dir
   s.carry=''
   if(s.shot==='guard')note('¡Guardia lanzado!')
   return
  }
  if(near(24)&&s.y>1.9){s.x=21.5;note('Falta pan');return}
  const item=items.filter(o=>!o.taken&&near(o.x,1.25)).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0]
  if(item){item.taken=true;if(item.k==='key')takeKey();else{s.carry=item.k;note(item.label)}return}
  const sidePile=near(19.4,.72)
  if(near(12)||sidePile){
   const depth=sidePile?++s.sideAsh:++s.ash
   if(depth>2){
    if(sidePile)s.sideAsh=0
    else s.ash=0
    s.cellar=true;s.shadowDelay=2
    s.x=12
    s.y=1.25
    s.v=-2
    note('¡Se abrió el suelo!')
    emit('callout','¡Sótano!')
   }else if(depth===2&&sidePile&&!s.cellarKey&&!s.cellarChest){
    s.cellarKey=true
    note('Llave del sótano')
   }else if(depth===2&&!sidePile&&!s.key){
    s.key=true
    takeKey()
   }else note('Sigue cavando')
   return
  }
  if(s.ride>0){s.stack=1;s.y=1.98;note('¡Arriba!');return}
  if(near(vendor())&&s.stun<=0){s.carry='guard';s.stun=6;return}
 }
 function step(dt:number,axis:number,held:boolean){
  if(s.done)return
  s.t+=dt;s.inv-=dt;s.ttl-=dt;s.stun-=dt
  const mode=s.mirror||s.cellar
  const tip=s.cellar?'Esquiva la sombra. Salta y pulsa Acción en la salida.':s.mirror?(s.secret?'Vuelve por la puerta de espejo.':'Busca el corazón y vuelve por la puerta de espejo.'):!s.gate?s.carry==='barrel'?'Mira a la derecha y lanza · Acción':s.carry?'Suelta la olla · Acción':'Toma el barril pesado · Acción':s.fire.length?s.carry==='jug'?'Apaga el fuego · Acción':'Recoge agua de la jarra · Acción':!s.door?s.carry==='key'?'Corre hasta la cerradura. Suelta la llave para frenar al guardia.':'Cava dos veces en la ceniza. Lleva la llave a la puerta.':'Ve a pie o salta con pan al tarro'
  if(!s.arena&&s.x<29&&s.tip!==tip){s.tip=tip;emit('speak',tip)}
  if(s.mirror)axis=-axis
  s.push=axis
  if(axis)s.dir=axis>0?1:-1
  if(held&&!s.y)s.charge+=dt;else if(!held)s.charge=0
  s.x=clamp(s.x+axis*dt*(s.carry==='jug'?2.4:4.4),mode?10:s.arena?29:0,s.cellar?16:s.mirror?19:!s.gate?5.3:s.fire.length?11:!s.door?20.7:30.5)
  s.v-=20*dt;s.y=Math.max(0,s.y+s.v*dt)
  if(!mode&&near(24,1.1)&&s.y<=2.1&&s.y-s.v*dt>=2.1&&s.v<=0){s.y=2.1;s.v=0;s.onRoof=true}
  else s.onRoof=false
  if(!s.y)s.v=0
  if(s.cellar){if(s.shadowDelay>0){s.shadowDelay=Math.max(0,s.shadowDelay-dt);return}if(near(13+Math.sin(s.t*3),.4)&&s.y<.6)hit();return}
  if(s.mirror){for(let j=0;j<3;j++)if(near(13+j,.52)&&!(s.mirrorCoins&1<<j)){s.mirrorCoins|=1<<j;s.gold++;note('Espejo +1')}if(near(11)&&!s.secret){s.secret=true;const before=main.lives++;s.gold+=6;note(main.lives>before?'Vida +1':'Espejo +6')}return}
  if(s.shot){
   s.sx+=dt*s.dx*11
   if(s.shot==='pot'&&s.sx>5.7&&!s.gate){
    s.shot='';items.find(item=>item.k==='pot')!.taken=false
    if(wrongAnswer(main,emit,'pesado')){s.done=true;return}
    note('Necesitas el barril')
   }
   if(s.shot==='jar'&&Math.abs(s.sx-s.x)>1){s.mirror=true;s.x=17;s.shot='';return}
   if(s.shot==='barrel'&&s.sx>=6){s.gate=true;s.ovenTime=s.t;s.gold+=2;s.shot='';note('Horno abierto')}
   if(s.shot==='egg'&&s.sx>34&&s.dx>0){s.hp--;s.shot='';s.gold+=4;note('¡Acierto!');s.egg=false}
   if(s.shot&&s.shot!=='guard'&&s.shot!=='egg'&&s.shot!=='jar'&&
      s.stun<=0&&Math.abs(s.sx-vendor())<.5){
    if(s.shot==='bread')items.find(o=>o.k==='bread')!.taken=false
    s.stun=5
    s.shot=''
    note('¡Aturdido!')
   }
   if(s.shot&&(s.sx<0||s.sx>36)){const item=items.find(o=>o.k===s.shot);if(item)item.taken=false;s.shot=''}
  }
  if(s.fire.length&&s.gate&&(s.flames-=dt)<=0){s.flames=15;if(s.fire.length<3)s.fire.push([10,9,8].find(x=>!s.fire.includes(x))!)}
  if(s.carry==='key'){
   if(s.guardDelay>0)s.guardDelay=Math.max(0,s.guardDelay-dt)
   else s.ghost+=Math.sign(s.x-s.ghost)*dt*3*(main.stats.enemySlow||1)
   if(!s.guardDelay&&near(s.ghost,.55)&&s.y<1&&s.inv<=0){s.ghost=9;hit();items.push({x:s.x,k:'key',label:'llave',taken:false});s.carry=''}
  }
  if(s.ride>0){s.ride-=dt;s.x=vendor();s.y=1.1+s.stack*.88;if(s.ride<.55&&s.ride+dt>=.55)emit('callout','¡Fuera!');if(s.ride<=0){if(!s.high){main.hints=(main.hints||0)+1;s.high=true;note('Pista +1')} s.v=6;s.x+=1.2}}
  else if(s.carry!=='guard'&&s.shot!=='guard'&&near(vendor(),.72)&&s.stun<=0&&s.y>.9&&s.y<1.15&&s.v<0){s.ride=2;s.stack=0;s.gold++;s.stun=3}
  if(s.x>=29&&s.hp>0){
   if(!s.arena&&!s.carry&&!s.shot){s.arena=true;s.egg=false}
   if(!s.arena){s.tip='Suelta lo que llevas · Acción';return}
   if(!s.ball&&!s.shot&&!s.carry&&!s.retry){
    if(!s.windup)attack()
    s.windup=Math.max(0,s.windup-dt)
    if(!s.windup)s.ball=34
   }
   if(s.ball){
    const speed=3.7*(main.stats.enemySlow||1)
    s.ball-=dt*speed
    // Keep a correct tap from the warning through contact. Trigger the jump
    // close to impact so a player who reacts to the voice cannot land early.
    const gap=s.ball-s.x
    if(s.queued&&s.egg&&gap<=1.65)catchEgg()
    else if(s.queued&&!s.egg&&gap<=speed*.38){
     s.queued=false;s.leaping=true;s.v=8;s.charge=0;emit('jump')
    }else if(gap<.12){
     s.ball=0
     if(!s.egg&&s.leaping){s.egg=true;attack()}
     else{
      // One consequence per missed attack. Let the player initiate the retry.
      hit();s.x=Math.max(29,s.x);s.retry=true
     }
    }
   }
   s.actionLabel=s.carry==='egg'?'Lanza':s.egg&&!s.shot?'Atrapa':''
   s.tip=s.shot?'¡Huevo en camino!':s.leaping&&!s.retry?'¡Salta!':s.carry?'Huevo · Pulsa Lanza':s.queued?
    (s.egg?'¡Listo para atrapar!':'¡Salto preparado!'):s.egg?'Huevo · Pulsa Atrapa':'Fuego · Pulsa ↑ para saltar'
  }
  if(!s.hp){s.done=true;main.coins+=s.gold;emit('good');finish()}
 }
 return {s,items,vendor,step,jump,down,get tip(){return s.tip},trail:{name:'El mercado'},index:0}
}
export function paintVillage(c:CanvasRenderingContext2D,g:ReturnType<typeof village>,main:any,w:number,h:number){
 const {s,items,vendor}=g,{box,at,draw,text,oval,poly}=ink(c)
 const u=Math.min(w/9,h/7),base=Math.max(h*.71,s.y*u+headroom(w,h,u))
 // The player slides to the left edge when the last fight starts: a camera move, not a cut.
 const view=s as any,lens=s.arena?.31:.43;view.lens=view.lens===undefined?lens:view.lens+(lens-view.lens)*Math.min(1,Math.max(0,s.t-(view.lensTime??s.t))*4);view.lensTime=s.t
 const X=(x:number)=>w*view.lens+(x-s.x)*u*(s.mirror?-1:1)
 box(0,0,w,h,s.cellar?'#363451':s.mirror?'#4c657e':'#f6ca89')
 const room=s.cellar?99:0,land=painter?.back(c,w,h,main.level,room,s.x*u*.25*(s.mirror?-1:1),0)
 if(land&&s.mirror)box(0,0,w,h,'#1c3a6e55')
 if(!land&&!world('backdrop',c,w,h,main.level,s.x,false,true)) for(let i=-2;i<21;i++){
  const a=X(i*2)*.65
  box(a,base-2*u,1.32*u,2*u,i%2?'#ac674e':'#b27157')
  poly('#79423c',a-.1*u,base-2*u,a+.66*u,base-3*u,a+1.4*u,base-2*u)
  box(a+.44*u,base-1.8*u,.4*u,.7*u,'#463546',8)
 }
 if(!painter?.slab(c,-u,base,w+2*u,h,u,main.level,s.x*u*(s.mirror?-1:1),room)){
 world("platform",c,0,base,w,u,u,"#c8884c");box(0,base,w,h,'#593936');box(0,base,w,.2*u,'#e19654')}
 const labels:number[][]=[];(s as any).nearLabel=''
 function put(x:number,k:string,label='',y=0){
  const a=X(x),b=base-y*u
  at(a,b,u*(label==='espejo'?.014:.011),()=>draw(label==='espejo'?'mirror':k,s.t))
  if(label&&Math.abs(x-s.x)<1.2)(s as any).nearLabel=label
  if(label&&caption(label)&&a>=0&&a<=w){
   const cx=clamp(a,37,w-37)
   let cy=b-(s.carry&&Math.abs(s.x-x)<.86?2.85:1.4)*u
   while(labels.some(([x,y])=>Math.abs(cx-x)<75&&Math.abs(cy-y)<23))cy-=24
   if(signFilter)cy=Math.max(cy,safeTop(w,h)+20)
   labels.push([cx,cy])
   if(cy<b-1.4*u) {c.strokeStyle='#fff3c8';c.beginPath();c.moveTo(a,b-u);c.lineTo(cx,cy);c.stroke()}
   if(caption(label)){box(cx-36,cy-15,72,21,'#302743',6);text(label,cx,cy,13)}
  }
 }
 if(s.mirror){for(let j=0;j<3;j++)if(!(s.mirrorCoins&1<<j))put(13+j,'coin');put(18,'door','espejo');if(!s.secret)put(11,'heart','vida')}
 else if(s.cellar){
  put(15,'door','salida',1)
  if(!s.shadowDelay)put(13+Math.sin(s.t*3),'mask')
  if(!s.cellarChest)put(14.45,'chest','cofre')
 }
 else{
  for(const item of items)if(!item.taken)put(item.x,item.k,item.label)
  if(!s.gate){put(6,'cracked','horno');box(X(6)-u*.52,base-u*.12,u*1.04,u*.12,'#562417')}
  for(const a of s.fire)put(a,'fire','fuego')
  const next=[10,9,8].find(x=>!s.fire.includes(x))
  if(s.gate&&s.fire.length&&next!==undefined){if(caption('fuego '+Math.ceil(s.flames)+' s')){const fy=Math.max(base-1.4*u-99,signFilter?safeTop(w,h)+6:0);box(X(next)-42,fy,84,21,'#84222d',6);text('fuego '+Math.ceil(s.flames)+' s',X(next),fy+15,12)}}
  put(12,'mud','ceniza')
  put(19.4,'mud','ceniza')
  if(!s.door)put(21,'door','llave')
  if(s.carry==='key'&&!s.guardDelay)put(s.ghost,'mask')
  if(s.carry!=='guard'&&s.shot!=='guard'){
   put(vendor(),'guard',s.stun>0&&!s.ride?'aturdido':'¡fuera!')
   if(s.stun>0&&!s.ride){
    for(let i=0;i<3;i++){
     const phase=s.t*5+i*2.1
     oval(X(vendor())+Math.cos(phase)*u*.34,base-u*(1.6+Math.sin(phase)*.12),
      u*.05,u*.05,'#ffd26a')
    }
   }
  }
  if(s.ride&&s.stack)put(vendor(),'guard','',1.04)
  for(let j=0;j<5;j++)box(X(24)-u*.7,base-(j+1)*u*.4,u*1.4,u*.37,j%2?'#924431':'#ba6344',3)
  box(X(24)-u,base-2.1*u,2*u,.21*u,'#5b2f32',4)
  if(s.y>1.85&&Math.abs(s.x-24)<1.5)put(24,'jar',s.carry==='bread'?'atajo':'pan',2.1)
  else put(24,'sign','carga',2.1)
  put(34,'guard',s.windup?(s.egg?'¡Huevo!':'¡Fuego!'):'',0)
  if(s.ball)put(s.ball,s.egg?'egg':'fire','',.4)
  if(s.shot){
   const lift=s.shot==='guard' ? .8*Math.sin(Math.PI*clamp((s.t-s.shotTime)/1.4,0,1)) : 0
   put(s.sx,s.shot,'',.7+lift)
  }
 }
 at(X(s.x),base-u*s.y,u*.014,()=>{c.scale(s.dir*(s.mirror?-1:1),1);if(!robe(c,{...main,clock:s.t,v:s.v,ground:!s.y||s.onRoof,vx:stride(s,s.x,s.t,s.push).vx,duck:s.charge>.12&&!s.y},false))draw('runner',s.t)})
 if(s.carry)put(s.x,s.carry==='jar'?'mirror':s.carry,'',s.y+1.9)
 const banner=h*.29
 const warning=s.cellar&&s.shadowDelay?'Sombra en '+Math.ceil(s.shadowDelay)+' s':s.carry==='key'&&s.guardDelay?'Guardia en '+Math.ceil(s.guardDelay)+' s · Corre →':''
 const news=caption(s.arena?s.retry?'Reintenta · '+(s.egg?'Atrapa':'Salta ↑'):'Huevos devueltos  '+(2-s.hp)+' / 2':
  warning||(s.ttl>0?s.msg:s.charge>.55?'¡Salta!':s.gold+' monedas · '+(s.fire.length&&s.gate?'fuego en '+Math.ceil(s.flames)+' s':'mercado')))
 if(signFilter)status(c,w,h,news.replace(/^🪙 \d+\s*/u,''))
 else if(news){const bannerWidth=Math.min(w*.78,Math.max(76,news.length*11+30));if(caption(news)){box((w-bannerWidth)/2,banner,bannerWidth,32,'#292840',12);text(news,w/2,banner+21,14)}}
}
