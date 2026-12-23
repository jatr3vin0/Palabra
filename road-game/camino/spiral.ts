import {scene} from './scene.ts'
export function spiralAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,main,near,hit,next,gain,win,note,emit}=g
 let lap=0,short=false,wall=0,grip=0,track=0,broken=0,perfect=true,descent=0
 let compression=0,retry=0,brokenSide=0,ledgeFall=0,fallX=0,fallY=0
 const rock=()=>10-(s.a*(4+lap*1.4)*main.stats.enemySlow)%(short?6:10)
 const turns=[2,8,2,2,8]
 s.sky='#735a72'
 g.logic=dt=>{
  compression-=dt;retry-=dt
  s.score='Vuelta '+(lap+1)
  if(s.room===0){
   say(near(1)&&!short?'Atajo · Acción':near(5)?'Refugio · Mantén Acción':'Salta sobre la roca →')
   if(near(1)&&s.action){short=true;note('Atajo · sin premio largo')}
   if(s.y>0)s.x+=Math.sin(s.t*3)*(.36+lap*.6)*dt
   if((near(rock(),.6)||short&&near(rock()-5,.45))&&!s.y&&!(s.held&&near(5))&&s.inv<=0){const protectedHit=main.shield>0;note('¡Roca! Otra vez');hit(Math.max(.5,s.x-2));perfect=false;if(lap&&!protectedHit&&s.x<4){lap=0;brokenSide=1;retry=1.4;s.x=6;short=false}}
   if(s.x>(short?7.5:9)){
    if(!short){if(!brokenSide)gain(2);if(lap===1){main.lives++;note('Ruta larga · vida +1')}else note('Vuelta 1 · +2')}
    if(++lap===2){next(2);s.free=true}
    else{brokenSide=0;s.x=1;short=false;emit('good')}
   }
  }else if(s.room===1){
   say('Toca para cambiar de pared')
   s.score='Pared '+wall+'/5'
   const soot=Math.sin(s.t*4)>.82
   if(s.tap&&!grip&&!ledgeFall){
    if(soot)note('Resbala · espera')
    else{grip=.65;wall++;s.v=8}
   }
   if(ledgeFall>0){
    ledgeFall=Math.max(0,ledgeFall-dt)
    const remaining=ledgeFall/.32,landing=wall%2?8:2
    s.x=landing+(fallX-landing)*remaining
    s.y=wall*.86+(fallY-wall*.86)*(2*remaining-remaining*remaining)
   }else if(grip>0){
    grip=Math.max(0,grip-dt);s.x+=(wall%2?1:-1)*dt*(9+wall*.39*Math.sin(s.t));s.v-=dt*19;s.y+=dt*s.v
    if(!grip){s.x=wall%2?8:2;s.y=wall*.86;broken=0}
   }else if(wall>0&&(broken+=dt)>1){
    wall--;fallX=s.x;fallY=s.y;ledgeFall=.32;broken=0;perfect=false;retry=1.4
    emit('shatter','Otra vez');note('Resbalaste · otra vez')
   }
   if(wall===5&&!grip){next(5);s.free=false}
  }else if(s.room===2){
   say('Salta y cae en el resorte fuerte. Toca la campana del risco.')
   if(s.v<0&&s.y>.1&&s.y<.34&&(near(3)||near(7))){compression=.21;s.v=Math.min(13,-s.v*(near(7)?1.52:1.1))}
   if(s.y>3.65){if(s.v>0)emit('impact','¡Techo!');s.v=-4;perfect=false;note('¡Techo!')}
   if(s.y>2.35&&s.y<=3.65&&s.v<=0&&s.v> -2&&near(7)){next(5);emit('bell');gain(3)}
  }else if(s.room===3){
   say(turns[track]===2?'Vía izquierda':'Vía derecha');s.score='Vía '+(track+1)+'/5'
   if(s.a>1.85){
    if(near(turns[track],1.4)){track++;gain()}
    else{if(g.reject('Vía equivocada'))return;perfect=false;note('Vía equivocada · repite')}
    s.a=0
    if(track===5){next(5);s.pace=1.7;emit('bell');note('Campana · atajo abierto')}
   }
  }else{
   say(turns[descent]===2?'Moneda a la izquierda':'Moneda a la derecha');s.score='Descenso '+(descent+1)+'/5'
   if(s.a>1.1){if(near(turns[descent],1.5))gain(2);else{note('Perdiste la moneda');perfect=false}descent++;s.a=0}
   if(descent>=5){if(perfect)main.shield++;if(s.coins>=17)main.hints=(main.hints||0)+1;win()}
  }
 }
 g.paint=({rect,icon,label})=>{
  if(!s.room){icon('gear',1,0,'corto');icon('door',5,0,'cueva');if(short)icon('gate',7.5,0,'atajo');else icon(lap?'heart':'coin',9,0,'largo');icon('boulder',rock());if(short)icon('rock',rock()-5);icon('flag',3,1,lap?'viento fuerte':'viento',1+lap*.32);label(5,1.65,'refugio')}
  if(retry>0)label(4,2.6,'otra vez')
  if(s.room===1){rect(0,0,1.5,6,'#382831');rect(8.5,0,2,6,'#382831');label(5,4,Math.sin(s.t*4)>.82?'resbala':'¡rápido!');icon('flag',5,2,'viento',.7+wall*.14)
   for(let i=1;i<=5;i++)rect(i%2?7.45:1.45,i*.86-.14,1.1,.14,i===wall&&broken>.6?'#e07151':'#debd84')
   if(Math.sin(s.t*4)>.82)rect(wall%2?8.25:1.4,wall*.86,.38,1.4,'#171624')}
  if(s.room===2){icon('thorn',7,3.85);for(const x of [3,7])icon('spring',x,0,x===3?'suave':'fuerte',compression>0&&near(x)?1-compression*2:1);icon('bell',7,3)}
  if(s.room>=3&&!s.done){
   for(const x of [2,8]){
    rect(x-.6,0,1.2,6,'#64504c')
    const pace=s.room===3?2.1:3.7
    for(let i=0;i<9;i++){
     const y=(i*.65-s.a*pace%5.85+5.85)%5.85
     rect(x-.58,y,1.16,.09,'#a88b72')
    }
   }
   icon(s.room===3?'flag':'coin',turns[s.room===3?track:descent],s.room===3?4-s.a*2:4-s.a*3.5)
   if(s.room===3){icon('wagon',s.x);if(track===4)icon('bell',5,3)}
   else label(5,2,'¡Deslízate!')
  }
 }
 g.measure=()=>track
 return Object.assign(g,{spiralState:()=>({lap,short,wall,rock:rock(),speed:(4+lap*1.4)*main.stats.enemySlow,ledgeFall,compression,track,descent})})
}
