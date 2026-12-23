import {scene} from './scene.ts'
export function houseAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,hit,near,next,gain,win,note,main}=g
 main.shield??=0;main.hints??=0;let track=0,heart=false,stunned=0,blast=0,from=0,to=0,box=2,fuse=0,secret=false,keys=3,lever=0,birds=0,foes=2,cards=0,drop=0,treasure=false,chain=0,perfect=true
 const card=['casa','pan','llave'],icons=['house','bread','key']
 const bird=()=>5+3*Math.sin(track*1.5)
 const enemy=()=>5+4*Math.sin(s.a*2)
 s.sky='#483c69'
 g.logic=dt=>{
  s.score=keys+' llaves';blast-=dt;stunned-=dt
  switch(s.room){
   case 0:
    say(box<4.9?'Empuja la caja a la placa':!birds?'Salta al ave':s.x>6?'¡Sube! · Acción':'Espera a la derecha')
    if(s.x>box-.6&&s.x<box&&box<4.9&&!s.y)box=s.x+.6
    if(box>=4.9||near(5)&&!s.y)track+=dt
    if((box>=4.9||near(5))&&near(bird())&&s.tap)birds=1
    if(birds&&box<4.9){birds=0;note('Deja la caja en peso')}
    if(birds){s.x=bird();s.y=1.8+Math.sin(track*1.5)
     if(s.action){if(s.x>6){next();birds=0}else{birds=0;s.y=0;note('Baja')}}}
    break
   case 1:
    say(!fuse?'Elige una mecha · Acción':'Lanza junto a la grieta · Acción')
    if(s.action){
     if(!fuse&&(near(1)||near(3))){fuse=s.x<2?5:2;s.art='fire'}
     else if(fuse){
      fuse=0;s.art='';from=s.x;to=near(5)?5:near(8,1.4)?8:s.x+s.dir;blast=.4;g.emit('blast',{strike:true})
      if(near(5)&&!heart){heart=true;main.lives++;note('Secreto · vida +1')}
      else if(near(8,1.4)){g.emit('shatter','¡Paso abierto!');next()}else note('Busca otra brasa')
     }
    }
    if(fuse>0){s.score='Mecha '+fuse.toFixed(1);if((fuse-=dt)<=0){
     fuse=0
     s.art=''
     perfect=false
     g.emit('blast',{strike:false})
     note('Se acabó la mecha')
     g.emit('impact','¡Explotó la mecha! · Toma otra bomba')
     hit(1)
    }}
    break
   case 2:
    say(!lever?'Abre la celda · Acción':lever<2?'Mantén Acción junto a la palanca':'Abre la salida · Acción')
    if(lever<2&&s.x>8.34)s.x=8.34
    if(s.action){
     if(near(3.4,.54)&&keys>(lever?1:2)&&!secret){keys--;secret=true;gain(2);main.lives++;note('Refugio · vida +1')}
     if(near(2,.75)&&!treasure&&keys>(lever?1:2)){treasure=true;keys--;gain(5)}
     if(near(5)&&!lever){keys--;lever=.01;note('¡Aguanta!')}
     if(near(9)&&lever<2)note('Libera al músico primero')
     if(lever>=2&&near(9)){keys--;next();lever=0}
    }
    if(lever>0&&lever<2){
     if(s.held&&near(5))lever+=dt;else if(lever>.01)lever=.01
     if(s.a>10&&lever<2){note('Mantén Acción dos segundos');hit(4,'retry');s.a=0;lever=.01;perfect=false}
    }else if(!lever)s.a=0
    if(lever>0&&lever<2)s.score='Rescate '+Math.floor(lever*50)+' %'
    break
   case 3:
    say('Al revés. Ve al arco y gira con Acción contra las sombras.')
    s.x=Math.min(foes?8.28:9.8,Math.max(.2,s.x-8*s.axis*dt))
    if(foes&&s.x>=8.26&&s.action)note(foes===2?'Quedan dos':'Queda uno')
    if(foes&&near(enemy())){
     if(s.strike>0){foes--;s.strike=0;gain();s.a=0}
     else if(!s.y){hit(1);perfect=false}
    }
    if(!foes&&s.x>8.5)next(5)
    break
   case 4:
    say('Sigue las monedas en la caída. Esquiva las vigas.')
    s.y=3;drop+=dt*3
    if(drop>=4){
     drop=0;const target=chain%2?7:3
     if(near(target,1.3))gain(2)
     else{
      hit(5)
      note('Viga · Sigue el hueco')
      g.emit('impact','Viga · Busca las monedas')
      perfect=false
     }
     if(++chain===4)next(5)
    }
    break
   case 5:
    say('Atrapa la carta de '+card[cards]+'.')
    if(s.a>2.6){
     const n=Math.round((s.x-2)/3)
     if(n===cards&&near(2+3*n,1.2)){gain(2);cards++;stunned=.5;g.emit('shatter','¡Aturdido!')}
     else{if(g.reject(card[cards]))return;foes=Math.min(2,foes+1);perfect=false;note('Busca '+card[cards])}
     s.a=0
     if(cards===3){if(keys)main.shield++;if(perfect)main.hints=(main.hints||0)+1;win()}
    }
    if(!s.done&&stunned<=0&&foes&&near(enemy())&&!s.y){if(s.strike>0){s.strike=0;foes--;gain()}else hit(5)}
  }
 }
 g.paint=({icon,rect,label})=>{
  for(let j=0;j<5;j++){rect(j*2,-.1,1.8,6,'#4c3d57');rect(j*2+.3,2,.95,3,'#907680')}
  switch(s.room){
   case 0:rect(2,.2,6,.12,'#ffdc8a');rect(bird()-.7,birds?s.y-.2:0,1.4,.16,'#bb7151');icon('switch',5,0,'peso');icon('crate',box);icon('dove',bird(),birds?s.y:0,bird()>6?'sube':'baja');break
   case 1:
    icon('sparkBomb',1,0,'larga');icon('sparkBomb',3,0,'corta')
    if(!heart){icon('cracked',5);for(let j=0;j<5;j++)rect(5-(j*.4+s.t)%1.7,.4+j*.18,.18,.045,'#fffce1')}
    else icon('heart',5,0,'secreto')
    icon('cracked',8,0,'grieta')
    if(blast>0){const p=1-blast/.4;icon('sparkBomb',from+(to-from)*p,1+Math.sin(p*Math.PI))}
    break
   case 2:if(!secret&&keys>(lever?1:2))icon('door',3.4,0,'refugio');if(!treasure&&keys>(lever?1:2))icon('door',2,0,'tesoro');icon('lever',5,0,lever>=2?'libre':lever?'aguanta':'celda');icon('neighbor',6+lever);icon('violin',6+lever,.84);
    if(lever<2){
     const height=lever*.92
     for(let i=0;i<4;i++)rect(5.65+i*.33,height,.06,1.62,'#3b2e4a')
    }icon('door',9,0,'salida');if(lever&&lever<2)rect(0,4-s.a*.35,10,.4,'#58444f');break
   case 3:label(2,2,'al revés');label(5,4,foes===2?'quedan dos':foes?'queda uno':'¡libre!');icon(foes?'lock':'door',9);break
   case 4:{const x=chain%2?7:3;rect(0,drop-1,x-1.3,.3,'#351f33');rect(x+1.3,drop-1,10,.3,'#351f33');for(let j=0;j<3;j++)icon('coin',x,drop-1-j*.51,j?'':'sigue',.52);break}
   case 5:icon('king',5,3.4,stunned>0?'aturdido':'Intérprete');for(let i=0;i<3;i++){rect(1.32+i*3,5-s.a*1.9,1.36,1.2,'#fff1c2');icon(icons[i],2+i*3,5-s.a*1.9)};break
  }
  if((s.room===3||s.room===5)&&foes)icon('mask',enemy())
 }
 g.measure=()=>cards
 return g
}
