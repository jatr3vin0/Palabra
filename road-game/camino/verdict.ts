import {scene} from './scene.ts'
import {clamp} from './route.ts'

const benches=[1.12,3.62,6.91]
const ends=[2,8]
const verdictWords=['inocente','culpable']

export function verdictAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,near,gain,hit,main,win,next,emit,note}=g
 let timer=64,guardCount=0,friend=1.12,bench=1.12,called=false,escortPause=0,decoy=false,trapped=false
 let gavelCycle=-1,slammed=false,retreated=0,verdict=0,verdictCall=-1,load=0,placed=[0,0],balance=0,rider=-1,doorPaid=false
 let evidence=0,evidenceX=0,evidenceFrom=0,evidenceDir=1,rescued=0,sinking=0
 let transfer=false,dismounted=false,pattern=0,fault=false,phaseCall=-1,clean=true,passes=0
 const appeals=new Set<number>()
 const phase=()=>s.a%3.4
 const wave=()=>phase()>=.56&&phase()<2.79?10-(phase()-.56)*4.46:-10
 const benchX=()=>2+3*(1-Math.cos(s.a*Math.PI/2.14))
 const benchY=()=>.53+Math.sin((benchX()-2)*Math.PI/6)*1.15
 const safe=()=>Math.sin(s.a*2.06)<0?8:2
 const ready=()=>benchX()<2.64&&safe()===2
 const leftHeight=()=>1.04+balance
 const rightHeight=()=>1.04-balance
 const top=(side:number)=>side===0?leftHeight():rightHeight()
 const guardX=(i:number)=>4.75+2.83*Math.sin(s.t*(.89+i*.23)+i*2.4)
 s.sky='#644153'

 function strike(message:string,x:number){
  clean=false;hit(x);note(message)
 }
 function doGavel(){
  const cycle=Math.floor(s.a/3.4)
  if(cycle!==gavelCycle){gavelCycle=cycle;slammed=false;emit('callout','¡Orden!')}
  if(!slammed&&phase()>=.56){slammed=true;emit('wood')}
 }
 function advance(x=1){
  next(x);gavelCycle=-1
 }
 function beginPattern(){
  phaseCall=-1;fault=false;s.a=0
 }
 g.logic=dt=>{
  timer-=dt;s.score='Veredicto '+Math.ceil(timer)+' s'+(s.room===1?' · Pruebas '+verdict+'/2':'')
  if(timer<=0){timer=28;strike('Tiempo · Reintenta sin premio perfecto',s.room===3?5:1)}
  if(s.room<2&&near(1.05,.51)&&s.action&&!appeals.has(s.room)){
   appeals.add(s.room);guardCount++;timer+=12;emit('bell');note('Apelación · +12 s y un guardia')
  }
  if(s.room<2){
   for(let i=0;i<guardCount;i++)if(near(guardX(i),.38)&&s.y<.24&&s.inv<=0)strike('Guardia de apelación · Salta',s.room===1?3.43:1.05)
  }
  if(s.room===0){
   doGavel();escortPause=Math.max(0,escortPause-dt)
   say(called?wave()>0?'¡Orden! El testigo espera.':'Acompaña al testigo hasta la puerta.':'Busca al testigo. Acción · Ven.')
   if(!decoy&&s.x>3.25){decoy=true;emit('callout','¡Por aquí!');note('Una voz señala la entrada oscura')}
   if(s.action&&near(6,.47)&&s.y<.35&&!trapped){
    trapped=true;strike('¡Testigo falso!',1.13);return
   }
   const callPoint=[2.22,4.15,7.24].some(x=>near(x,.67))
   if(s.action&&callPoint&&Math.abs(s.x-friend)<3.3&&Math.abs(s.x-wave())>.77){
    called=true;escortPause=1.53;emit('callout','La verdad · A la derecha');note('Ven · El testigo te sigue')
   }
   if(called&&(wave()<0||escortPause>0)){
    const step=dt*2.11
    friend+=clamp(s.x-.42-friend,-step,step)
    for(const x of benches)if(Math.abs(friend-x)<.39&&x>bench)bench=x
   }
   const witnessHit=called&&wave()>0&&Math.abs(friend-wave())<.43&&escortPause<=0
   const playerHit=near(wave(),.42)&&s.y<.34&&s.inv<=0
   if(playerHit)strike('Onda del mazo · Salta tras ¡Orden!',1.13)
   const sheltered=benches.some(x=>Math.abs(friend-x)<.3)
   if(called&&!sheltered&&escortPause<=0&&(playerHit||witnessHit&&Math.abs(s.x-friend)>.81)){
    called=false;friend=bench;retreated++;note('El testigo retrocedió al banco · Ven')
   }
   if(s.x>8.55){
    if(friend>7.46)advance()
    else{s.x=8.55;if(s.ttl<=0)note('Espera al testigo junto a la puerta')}
   }
  }else if(s.room===1){
   doGavel()
   say(verdict<2?'El juez llama: '+verdictWords[verdict]+' · Lanza la prueba.':rescued?'Contrapeso a la derecha · Libera al segundo.':'Primero, el cautivo de la derecha.')
   if(verdict<2&&verdict!==verdictCall){verdictCall=verdict;emit('callout',verdictWords[verdict])}
   if(near(wave(),.39)&&s.y<.34&&s.inv<=0){rider=-1;strike('Onda del mazo · Salta',3.45)}
   if(rider>=0&&(!near(ends[rider],.67)||s.tap)){if(s.tap)s.v=8;rider=-1}
   if(rider<0&&s.v<=0){
    const i=ends.findIndex((x,i)=>near(x,.64)&&s.y>=top(i)-.13&&s.y<=top(i)+.16)
    if(i>=0)rider=i
   }
   const walkingWeight=rider===1?.68+load*.25:rider===0?-.68-load*.25:0
   const rescueWeight=rescued===1?-.79:0
   const target=clamp((placed[1]-placed[0]+walkingWeight+rescueWeight)*.165,-.67,.62)
   balance+=(target-balance)*Math.min(1,dt*6)
   if(rider>=0){s.y=top(rider);s.v=0}
   s.pace=load===2?.66:1
   if(s.action){
    if(load){
     const side=ends.findIndex(x=>near(x,.78))
     if(side>=0&&!placed[side]){placed[side]=load;load=0;s.art='';note('Contrapeso colocado')}
     else if(near(5,.75)){load=0;s.art='';note('Peso devuelto al soporte')}
    }else if(s.art==='book'){
     evidence=dt;evidenceFrom=s.x;evidenceX=s.x;evidenceDir=s.dir;s.art='';emit('wood');note('Lanzó el libro')
    }else if(verdict>=2&&rescued===0&&near(8,.71)){
     rescued=1;sinking=0;gain(2);note('Primero libre · Vigila al segundo')
    }else if(verdict>=2&&rescued===0&&near(2,.71)&&placed[1]<2){
     note('Primero a la derecha · Usa un contrapeso')
    }else if(rescued===1&&near(2,.71)&&placed[1]>=2){
     rescued=2;gain(2);advance(1.5);note('¡Dos rescates!');return
    }else if(near(2,.71)&&rider===0&&placed[1]>=2&&leftHeight()>1.18&&!doorPaid){
     doorPaid=true;gain(2);note('Puerta alta · +2')
    }else if(placed[1]&&near(8,.65)||placed[0]&&near(2,.65)){
     const side=s.x<5?0:1
     load=placed[side];placed[side]=0;s.art=load===2?'rock':'stone'
    }else if(near(4.47,.34)&&!placed.includes(1)){
     load=1;s.art='stone';note('Ligero')
    }else if(near(5.54,.34)&&!placed.includes(2)){
     load=2;s.art='rock';note('Pesado')
    }else if(near(3.08,.6)&&verdict<2&&!evidence){
     s.art='book';note('Prueba en mano · Lanza a '+verdictWords[verdict])
    }
   }
   if(evidence){
    evidence+=dt;evidenceX=evidenceFrom+evidenceDir*6.12*evidence
    if(evidence>.58){
     const side=ends.findIndex(x=>Math.abs(x-evidenceX)<.83)
     if(side===verdict){verdict++;gain(2);emit('bell');note(verdictWords[side]+' · Prueba aceptada')}
     else if(side>=0){if(g.reject(verdictWords[verdict]))return;verdict=Math.max(0,verdict-1);timer-=4;clean=false;note(verdictWords[side]+' · Prueba rechazada')}
     else note('Falló el lanzamiento · Recoge otro libro')
     evidence=0
    }
   }
   if(rescued===1&&placed[1]<2){
    sinking+=dt
    if(sinking>3.75){rescued=0;sinking=0;emit('shatter','¡Pinchos!');note('¡Pinchos! · Usa el contrapeso');clean=false}
   }else sinking=0
  }else if(s.room===2){
   say(ready()?'¡Ahora! Salta al banco.':'Espera · Busca la marca seguro.')
   if(transfer){
    s.x=benchX();s.y=benchY();s.v=0
    if(s.tap&&s.x>7.42){transfer=false;dismounted=true;s.v=8.25;note('Salta al otro lado')}
   }else{
    if(s.tap&&near(2,.55)){
     if(ready()){transfer=true;note('Banco en marcha')}
     else{strike('Tarde · Espera el próximo banco',1.3);s.y=s.v=0}
    }
    const unsafe=safe()===2?8:2
    if(near(unsafe,.62)&&s.y<.34&&s.inv<=0)strike('Fuego · Cambió el refugio seguro',dismounted?7.24:1.27)
    if(!dismounted&&s.x>2.94&&s.x<7.14&&s.y<.16&&s.inv<=0)strike('Foso · Sube al banco',1.52)
    if(dismounted){
     if(s.x>8.64){gain(2);advance(5);beginPattern()}
     else if(s.y===0&&s.x<7.2){dismounted=false;strike('Foso · Salta más tarde',1.52)}
    }
   }
  }else{
   const plan=['¡Suelo! Salta la onda.','¡Libros! Apártate del centro.','¡Balanza! Equilibra el centro.']
   if(pattern<3){
    if(phaseCall!==pattern){phaseCall=pattern;s.tip=plan[pattern];emit('callout',plan[pattern])}
    if(pattern===0&&s.a>.53&&s.a<2.66&&near(10-(s.a-.53)*4.38,.47)&&s.y<.38&&!fault){
     fault=true;strike('Suelo · Salta la onda del mazo',5)
    }
    if(pattern===1&&s.a>1.25&&s.a<1.93&&near(5,1.36)&&s.y<1.18&&!fault){
     fault=true;strike('Libros · Sal del centro',5)
    }
    if(pattern===2){
     s.x=clamp(s.x+dt*1.43,.2,9.8)
     if(s.a>2.65&&!near(5,1.03)){fault=true;strike('Balanza · Regresa a la franja dorada',5)}
    }
    if(s.a>2.72){
     if(!fault){pattern++;passes++;gain(2);emit('bell');note('Ataque superado')}
     emit('wood');beginPattern()
    }
   }else{
    say('Inclina la balanza · Acción en el platillo.')
    if(s.action&&near(6.65,.68)){
     gain(3);emit('bell');note('¡Balanza inclinada! Veredicto justo')
     if(!guardCount)main.shield=(main.shield||0)+1
     if(clean)main.hints=(main.hints||0)+1
     win()
    }
   }
  }
 }
 g.paint=({icon,rect,label,line,oval,X,Y,u})=>{
  if(s.room<2){
   if(!appeals.has(s.room))icon('bell',1.03,0,'apelación')
   for(let i=0;i<guardCount;i++)icon('guard',guardX(i))
   icon('king',9.1,2.6)
   const hammerY=phase()<.55?3.74:phase()<.84?2.75:3.58
   line('#684736',6,X(8.63),Y(hammerY+.38),X(9.34),Y(hammerY))
   rect(9.2,hammerY-.09,.47,.23,'#b17047')
   if(wave()>0){
    oval(X(wave()),Y(.12),u*.6,u*.15,'#f7b069')
    icon('gust',wave(),.21,'',.58)
   }
  }
  if(!s.room){
   icon('mask',6,0,'por aquí')
   for(const x of benches)icon('stool',x,0,'',.6)
   icon('neighbor',friend,0,called?'la verdad':'ven')
   icon('door',9,0,'verdad')
  }else if(s.room===1){
   for(const [i,x] of ends.entries()){
    const y=top(i)
    const upper=2.9+(i===0?balance:-balance)
    rect(x-.72,y-.14,1.44,.18,'#db9c52')
    line('#8d6855',3,X(x-.51),Y(y+.2),X(x-.25),Y(upper))
    line('#8d6855',3,X(x+.51),Y(y+.2),X(x+.25),Y(upper))
    if(placed[i])icon(placed[i]===2?'rock':'stone',x+.32,y,'',.55)
    label(x,3.56,verdict<2?verdictWords[i]:i?'primero':'segundo')
    if(i===0&&rescued<2||i===1&&!rescued){
     const h=y-(i===0?Math.min(.86,sinking*.24):0)
     icon('neighbor',x,h)
     for(let j=-2;j<=2;j++)line('#6c4749',2,X(x+j*.16),Y(h-.11),X(x+j*.16),Y(h+1))
     line('#d29975',3,X(x-.39),Y(h+.94),X(x+.39),Y(h+.94))
    }
   }
   line('#a37852',7,X(2),Y(2.9+balance),X(8),Y(2.9-balance))
   icon('thorn',2,-.31)
   if(!placed.includes(1)&&load!==1)icon('stone',4.47,0,'ligero')
   if(!placed.includes(2)&&load!==2)icon('rock',5.54,0,'pesado')
   if(placed[1]>=2)icon('door',1.81,1.46,'alto')
   if(evidence)icon('book',evidenceX,1.08+.82*Math.sin(Math.PI*evidence/.58))
   else if(verdict<2&&s.art!=='book')icon('book',3.08,0,'prueba')
  }else if(s.room===2){
   rect(2.87,-.75,4.26,.85,'#281724')
   const angle=s.a*2.06
   for(const x of ends){
    const lit=x!==safe()
    rect(x-.56,0,1.12,.17,lit?'#88474b':'#4a8b79')
    const fireX=x+Math.cos(angle)*.71,y=.61+Math.sin(angle)*.44
    line(lit?'#ef7548':'#714654',5,X(x),Y(.61),X(fireX),Y(y))
    if(lit)icon('fire',fireX,y,'',.51)
    label(x,2.34,lit?'fuego':'seguro')
   }
   line('#ad8468',4,X(5),Y(4.28),X(benchX()),Y(benchY()))
   icon('stool',benchX(),benchY(),ready()?'¡ahora!':'espera')
  }else{
   icon('king',5,3)
   if(pattern===0&&s.a>.53)oval(X(10-(s.a-.53)*4.38),Y(.16),u*.61,u*.12,'#ffb760')
   if(pattern===1){
    rect(3.64,0,2.72,.13,'#ee5544')
    for(let i=0;i<3;i++)icon('book',4.2+i*.77,Math.max(0,4.27-s.a*2.87-i*.32))
   }
   if(pattern===2){
    line('#a87c4d',9,X(1),Y(s.x*.12),X(9),Y(1.2-s.x*.12))
    rect(4,0,2,.18,'#c99147');label(5,1.61,'balanza')
   }
   if(pattern===3){rect(5.96,0,1.37,.18,'#c99147');icon('switch',6.65,0,'inclina')}
  }
 }
 g.measure=()=>rescued
 return Object.assign(g,{courtState:()=>({
  timer,guardCount,friend,bench,called,escortPause,retreated,wave:wave(),verdict,load,placed:placed.slice(),balance,rider,doorPaid,
  rescued,sinking,evidence,evidenceX,transfer,benchX:benchX(),benchY:benchY(),safe:safe(),ready:ready(),dismounted,pattern,passes,fault
 })})
}
