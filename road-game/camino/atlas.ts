import {ink,caption} from './art.ts';
type Journal={pulley?:boolean,siding?:boolean,supply?:boolean,walkway?:boolean,balcony?:boolean,ridge?:boolean,stars:number[],coins:number,rope:boolean,ferry:boolean,cottage:boolean,bag:string[],use:string,seen:number}
function readJourney():Journal{
 const blank={stars:[],coins:0,rope:false,ferry:false,cottage:false,bag:[],use:'',seen:-1};
 try{return {...blank,...JSON.parse(localStorage.getItem('elCamino.v2')||'{}')}}catch{return blank}
}
export const journal=readJourney();
export function saveJourney(){
 try{localStorage.setItem('elCamino.v2',JSON.stringify(journal))}catch{}
}
export function journeyStars(s:any,total:number){
 if(s.engaged)return s.seals===5?3:s.seals>=3?2:1
 return s.shards===3&&s.deaths<=1?3:s.pickedCoins>=total*.7?2:1
}
export function winJourney(id:number,s:any,total:number){
 const stars=journeyStars(s,total);
 journal.stars[id]=Math.max(journal.stars[id]||0,stars);
 journal.coins+=s.settled??Math.max(0,s.coins-(s.spent||0));journal.seen=id;
 if(!id&&!journal.ferry)journal.rope=true;
 saveJourney()
}
let animationMarker=0;
export function atlas(target:HTMLElement,entries:{world:string,name:string,id:number}[],focus:number){
 const el=(id:string)=>document.getElementById(id)!;
 const open=(id:number)=>{for(let j=0;j<id;j++)if(!journal.stars[j])return false;return true};
 animationMarker++;const chapter=Math.floor(focus/5);
 const nodes=chapter===7?[[94,341],[258,142],[451,336],[675,332],[839,152]]:chapter===6?[[112,349],[297,154],[472,329],[673,394],[831,148]]:chapter===5?[[111,362],[281,135],[470,127],[655,382],[861,213]]:chapter===4?[[107,349],[262,153],[476,274],[698,154],[855,367]]:chapter===3?[[130,158],[315,301],[521,147],[743,340],[898,232]]:chapter===2?[[127,395],[377,350],[551,167],[756,295],[875,115]]:chapter===1?[[171,246],[285,401],[563,242],[752,403],[793,111]]:[[145,377],[325,321],[513,355],[612,135],[815,217]];
 const k=focus%5;
 const note=(msg:string)=>el('atlasHint').textContent=msg;
 function paint(){
  const map=el('land') as HTMLCanvasElement,c=map.getContext('2d')!;
  const {oval,line,box,at,draw,text,poly}=ink(c);
  c.setTransform(2,0,0,2,0,0);
  if(chapter===7){
   box(0,0,960,500,'#9cc982');
   for(let i=0;i<51;i++)at((i*83)%644,(i*173)%493,.78,()=>draw(i%4?'pine':'flower'));
   line('#eedba5',164,650,-60,732,234,603,530);line('#3694ae',131,650,-60,732,234,603,530);
   for(let i=0;i<4;i++){const [x,y]=nodes[i],[a,b]=nodes[i+1];line('#543f44',26,x,y,a,b);line(open(36+i)?'#ffd475':'#997a69',14,x,y,a,b)}
   line('#ffe8bb',9,94,341,224,432,451,336);
   for(const [i,[x,y]] of nodes.entries())at(x,y-41,i===4?1.45:.96,()=>draw(['pine','flower','apple','boat','castle'][i]));
   if(journal.stars[39])text('¡Bienvenido!',839,58,27,'#443331')
  }else
  if(chapter===6){
   box(0,0,960,500,k<2?'#87b2cb':'#e6ac79');
   for(let j=0;j<7;j++){poly('#536183',j*176-220,500,j*176,61+(j%2)*122,j*176+233,500);if(k<2)poly('#deecfc',j*176-48,159+(j%2)*122,j*176,61+(j%2)*122,j*176+54,159+(j%2)*122)}
   for(let i=0;i<4;i++){const [x,y]=nodes[i],[a,b]=nodes[i+1];line('#41394a',26,x,y,a,b);line(open(31+i)?'#ffe197':'#a28279',14,x,y,a,b)}
   for(const [i,[x,y]] of nodes.entries())at(x,y-39,.91,()=>draw(['castle','sheep','scope','grave','net'][i]));
   if(journal.pulley){line('#543333',6,297,154,831,148);at(559,220,.78,()=>draw('lift'))}
   at(200,414,.68,()=>draw(journal.stars[30]?'bigKey':'lock'))
  }else
  if(chapter===5){
   box(0,0,960,500,'#c9cd8a');oval(247,89,368,221,'#746778');oval(634,513,464,189,'#499996');
   for(let i=0;i<4;i++){const [x,y]=nodes[i],[a,b]=nodes[i+1];line('#514147',25,x,y,a,b);line(open(i+26)?'#ffdf9d':'#bba585',15,x,y,a,b)}
   for(let j=0;j<20;j++)at(490+j*17,270+36*Math.cos(j),.7,()=>draw('palm'));
   for(const [i,[x,y]] of nodes.entries())at(x,y-38,.95,()=>draw(['hotel','wagon','crystal','raft','flower'][i]));
   if(journal.siding)line('#633b2e',10,281,135,375,232,470,127);
   at(724+Math.sin(performance.now()/800)*67,451,.92,()=>draw('boat'))
  }else
  if(chapter===4){
   box(0,0,960,500,'#333852');
   for(let j=0;j<10;j++)oval(70+j*90,400+Math.cos(j)*100,142,175,'#575978');
   for(let i=0;i<4;i++){
    const [x,y]=nodes[i],[a,b]=nodes[i+1];
    line(open(21+i)?'#f9cc75':'#73758b',15,x,y,a,b);
    at(x,y-42,1,()=>draw(['lamp','grotto','hotel','shop'][i]))
   }
   if(journal.supply)line('#ffc868',9,476,274,531,436,698,154);
   at(531,436,.8,()=>draw('chest'));
   at(855,367,1,()=>draw('castle'));
   const v=nodes[1+journal.stars.slice(20,25).filter(Boolean).length%3];at(v[0]+66,v[1],.94,()=>draw('neighbor'));
   for(let i=0;i<5;i++)if(!open(20+i))oval(nodes[i][0],nodes[i][1],119,105,'#8891a4a2')
  }else
  if(chapter===3){
   box(0,0,960,500,'#d0ad76');
   oval(499,366,584,214,'#739164');oval(820,481,358,132,'#529cb6');
   for(let j=0;j<7;j++)at(515+60*j,284+Math.cos(j)*27,.94,()=>draw('pine'));
   for(let i=0;i<4;i++){
    const [x,y]=nodes[i],[a,b]=nodes[i+1];
    line('#443b39',22,x,y,a,b);line(open(16+i)?'#ffeaad':'#aa9069',13,x,y,a,b);
    if(i===0)for(let j=1;j<12;j++)line('#875630',5,x+(a-x)*j/12-6,y+(b-y)*j/12+8,x+(a-x)*j/12+6,y+(b-y)*j/12-8)
   }
   if(journal.walkway)line('#ffe89c',13,315,301,743,340);
   at(130,138,.94,()=>draw('house'));at(743,319,1.5,()=>draw('castle'));at(521,115,1,()=>draw('lion'));
   at(872,103,1,()=>draw('shield'));at(300,276,1.12,()=>draw(journal.stars[16]?'gear':'maul'))
  }else
  if(chapter===2){
   box(0,0,960,500,'#81cacf');oval(710,84,51,51,'#ffeab2');
   for(let j=0;j<5;j++)poly('#578481',j*260-235,500,j*260+10,36+j%2*90,j*260+270,500);
   poly('#a6bb5b',0,239,242,178,330,292,579,89,752,216,901,60,960,95,960,500,0,500);
   box(0,0,250,500,'#48394a');for(let i=0;i<6;i++)for(let j=0;j<11;j++)box(i*54-25*(j%2),j*46,51,43,'#624a50',4);
   for(let i=0;i<4;i++){const [x,y]=nodes[i],[a,b]=nodes[i+1];line('#573f34',23,x,y,a,b);line(open(11+i)?'#ffe2a0':'#91806a',15,x,y,a,b)}
   at(124,300,1.4,()=>draw('gear'));at(390,319,1.34,()=>draw('mill'));at(551,137,.95,()=>draw('cross'));at(759,270,1.25,()=>draw('bed'));
   if(journal.ridge){line('#684126',24,377,350,756,295);for(let j=0;j<27;j++)line('#ffc686',9,377+j*14,340-j*2,380+j*14,360-j*2)}
   at(855,397,.93,()=>draw('house'))
  }else if(chapter===1){
   box(0,0,960,500,'#62aaa8');
   oval(128,79,50,50,'#ffd380');
   box(0,170,960,330,'#563541');
   for(let j=0;j<2;j++)for(let i=0;i<8;i++){
    const x=i*121,y=184+j*160;
    box(x+6,y,107,125,'#aa6041',39);
    box(x+15,y+10,89,119,j?'#34283c':'#e8a45e',33);
   }
   for(let y of [162,320,480])box(0,y,960,15,'#ffcc75');
   for(let [x,y,k] of [[106,320,'house'],[226,478,'broom'],[628,320,'portal'],[820,477,'fire'],[681,161,'fountain'],[368,161,'lever']] as [number,number,string][])at(x,y,.78,()=>draw(k));
   for(let x of [418,495,870,922])line('#6b3f33',9,x,69,x,479);
   for(let y=100;y<476;y+=21)line('#dfaa69',8,872,y,922,y);
   at(456,nodes[k][1]+43,.75,()=>draw('lift'));
   if(journal.stars[5])for(let i=0;i<7;i++)box(205+i*25,304-i*22,28,16,'#ffd883');
  }else{
  box(0,0,960,500,'#4096a0');
  for(let j=0;j<150;j++)line('#68b6b1',3,j*131%960,j*71%500,j*131%960+9,j*71%500);
  for(let j=0;j<2;j++){
   c.save();c.translate(0,14-j*14);
   for(const [x,y,r,h] of [[190,306,187,161],[317,219,152,174],[544,213,215,193],[770,204,169,149],[501,345,174,111]])oval(x,y,r,h,j?'#abc064':'#8f6944');
   c.restore()
  }
  for(let i=0;i<55;i++){
   const x=110+i*271%699,y=155+i*81%220;
   oval(x,y,5,2,'#819e49')
  }
  for(let i=0;i<20;i++)oval(308+Math.sin(i*13)*59,297+Math.cos(i*53)*85,47,25,'#539d87');
  for(let i=0;i<8;i++){
   let x=418+i*34,y=100+i%3*21;
   poly('#84644b',x-49,y+30,x,y-62,x+55,y+30);
   poly('#c59262',x,y-62,x+11,y+24,x+55,y+30);
   poly('#fff1ca',x-17,y-30,x,y-62,x+18,y-29,x,y-37)
  }
  for(let [x,y] of [[124,232],[91,264],[221,199],[239,215],[731,292],[758,313],[850,267],[466,432],[587,407],[689,240]])at(x,y,.63,()=>draw('pine'));
  const path=(ready:boolean,...p:number[])=>{line('#766243',18,...p);line(ready?'#ffdda0':'#a59a71',12,...p)};
  path(true,42,319,145,377);path(open(1),145,377,230,354,325,321);path(open(2),325,321,416,362,513,355);
  path(open(3),513,355,548,267,458,229,549,197,612,135);path(open(4),612,135,706,180,815,217);
  path(open(1),325,321,311,214,324,143);
  if(journal.ferry)path(true,145,377,245,414,374,414,513,355);
  for(let j=0;j<7;j++)line('#795136',6,249+j*11,336-j*4,255+j*11,356-j*4);
  at(325,139,.73,()=>draw('house'));
  at(527,333,.81,()=>draw('city'));at(814,210,.93,()=>draw('castle'));
  at(114,349,.79,()=>draw('wheat'));at(315,413,.52,()=>draw('boat'));
  }
  for(const [i,[x,y]] of nodes.entries()){
   const id=focus-k+i;
   oval(x,y,33,33,'#5d472e');oval(x,y-4,30,30,i===k?'#ffca5c':open(id)?'#fff3c5':'#685e59');
   text((id+1).toString(),x,y+5,27,open(id)||i===k?'#4d3221':'#e8e1cf');
   if(journal.stars[id]){if(caption('★'.repeat(journal.stars[id]))){box(x-35,y+25,70,25,'#263f36',12);text('★'.repeat(journal.stars[id]),x,y+44,18,'#ffce63')}}
   if(i===k)at(x,y-35,.83,()=>draw('boy'))
  }
 }
 function card(){
  paint();
  el('arrive').textContent=entries[focus].name;
  (el('enter') as HTMLButtonElement).disabled=!open(focus);
  el('enter').textContent=open(focus)?'Jugar': 'Sigue el camino';
  el('stash').textContent='● '+journal.coins+'   ·   Bolsa '+journal.bag.length+'/3';
  el('pouch').textContent=journal.use?'Burbuja equipada':journal.bag.length?'Equipar burbuja':'Comprar burbuja · 30';
  el('dock').textContent=journal.ferry?'Regresar al embarcadero':'Usar cuerda en la barca';
  el('hut').textContent=journal.cottage?'Cabaña abierta':'Explorar la cabaña'
 }
 target.hidden=false;card();
 const next=(chapter+1)%Math.floor(entries.length/5);
 el('atlasName').textContent=['I','II','III','IV','V','VI','VII','VIII'][chapter]+' · '+entries[5*chapter].world.toUpperCase();
 el('otherWorld').textContent=entries[next*5].world;
 el('otherWorld').onclick=()=>atlas(target,entries,next*5);
 el('workshop').hidden=chapter===0;
 el('workshop').textContent=chapter===2?'Prueba del molino':'Taller';
  el('land').onclick=e=>{
  const r=el('land').getBoundingClientRect(),x=(e.clientX-r.left)*960/r.width,y=(e.clientY-r.top)*500/r.height;
  if(!chapter&&Math.hypot(x-325,y-104)<64){el('hut').click();return}
  if(!chapter&&Math.hypot(x-315,y-411)<42){el('dock').click();return}
  const i=nodes.findIndex(([a,b])=>Math.hypot(x-a,y-b)<76);
  if(i>=0)atlas(target,entries,focus-k+i);
 };
 note(open(focus)?'Elige una parada del mapa.':'Completa las paradas anteriores para abrir esta ruta.');
 el('hut').onclick=()=>{
  if(!open(1))return note('Cruza el campo para llegar a la cabaña.');
  if(journal.cottage)return note('La cabaña está vacía. Vuelve a la calzada.');
  if(journal.bag.length>=3)return note('La bolsa está llena.');
  journal.cottage=true;journal.bag.push('bubble');note('Encontraste una burbuja. Equípala para ganar una vida de reserva.');saveJourney();card()
 };
 el('dock').onclick=()=>{
  if(journal.ferry){atlas(target,entries,open(2)?2:1);return}
  if(!journal.rope)return note('Consigue la cuerda al completar el campo.');
  journal.rope=false;journal.ferry=true;saveJourney();card();note('Embarcadero abierto. La barca te llevará al mercado al cruzar el pantano.')
 };
 if(chapter===1){
  el('hut').textContent='Elevador · Cambiar planta';
  el('dock').textContent='Escalera de servicio';
  el('hut').onclick=()=>atlas(target,entries,[9,5,9,7,6][k]);
  el('dock').onclick=()=>atlas(target,entries,[6,7,8,9,5][k]);
  el('workshop').onclick=()=>{
   if(!journal.stars[5])return note('Abre el pestillo del patio para subir al taller.');
   if(k!==4){atlas(target,entries,9);return}
   location.search='?nivel=5&taller=1'
  };
 }
 if(chapter===2){
  el('hut').textContent=journal.ridge?'Cruzar puente':'Bajar puente';
  el('dock').textContent='Paso de la cresta';
  el('hut').onclick=()=>{
   if(!journal.stars[13])return note('Llega primero al otro lado en la Hondonada.');
   if(!journal.ridge&&k!==3)return note('Baja el puente desde la Hondonada.');
   journal.ridge=true;saveJourney();atlas(target,entries,k===3?11:13)
  };
  el('dock').onclick=()=>journal.stars[13]?atlas(target,entries,k===4?13:14):note('Despeja la Hondonada para cruzar.');
  el('workshop').onclick=()=>{
   let hits=0;const start=performance.now();
   note('Pulsa la rueda tres veces en cuatro segundos.');
   el('land').onclick=e=>{
    const r=el('land').getBoundingClientRect();
    if(performance.now()-start>4000){atlas(target,entries,11);note('Prueba otra vez.');return}
    if(Math.hypot((e.clientX-r.left)*960/r.width-124,(e.clientY-r.top)*500/r.height-245)>88)return;
    note(++hits+' / 3');
    if(hits===3){atlas(target,entries,11);note('En la Colina, busca bajo el primer carrete y en la ventana de la chimenea.')}
   }
  }
 }
 if(chapter===3){
  el('dock').textContent=journal.walkway?'Pasarela':'Contrapeso';
  el('dock').onclick=()=>{
   if(!journal.stars[18])return note('Abre la pasarela desde el palacio tras visitarlo.');
   journal.walkway=true;saveJourney();atlas(target,entries,k===3?16:18)
  };
  el('workshop').textContent='Balcón · Practicar';
  el('workshop').onclick=()=>{
   if(!open(16))return note('Llega al Cenador para practicar.');
   note('Toca el león cuando pase por el círculo dorado.');
   el('land').onclick=e=>{
    const r=el('land').getBoundingClientRect();
    if(Math.abs(Math.sin(performance.now()/770))>.24||Math.abs((e.clientX-r.left)*960/r.width-511)>58)return note('Espera al león en el círculo.');
    journal.balcony=true;saveJourney();note('Escudo listo para el próximo tramo del mapa.');el('land').onclick=null
   }
  };
  el('hut').textContent='Paso fijo';
  el('hut').onclick=()=>journal.stars[16]?atlas(target,entries,k===1?17:16):note('Supera al gigante para abrir el paso.');
  const node=el('land');
  const animate=()=>{
   if(target.hidden||animationMarker!==marker)return;
   paint();const c=(node as HTMLCanvasElement).getContext('2d')!,{line,oval,draw,at}=ink(c);
   line('#574442',8,321,419,708,419);oval(511,413,48,23,'#ffdf6c');at(511+185*Math.sin(performance.now()/770),417,.7,()=>draw('lion'));requestAnimationFrame(animate)
  };
  const marker=animationMarker;requestAnimationFrame(animate);
 }
 if(chapter===4){
  el('dock').textContent='Ruta de suministros';el('hut').textContent='Encender farol';el('workshop').textContent='Pista · 5 monedas';
  el('dock').onclick=()=>{
   if(!journal.stars[22])return note('Visita la posada antes de recoger suministros.');
   if(!journal.supply){journal.supply=true;journal.coins+=10;saveJourney()}
   atlas(target,entries,k===3?22:23)
  };
  el('hut').onclick=()=>atlas(target,entries,20+Math.min(4,journal.stars.slice(20,25).filter(Boolean).length));
  el('workshop').onclick=()=>{
   if(journal.coins<5)return note('El mercader pide cinco monedas.');
   journal.coins-=5;saveJourney();card();note(['Busca la joya en el arco antes de la crecida.','Mira bajo la primera repisa.','Salta sobre los dos sacos.','Encadena los tres saltos en la galería.','Sube la escalera tras el tercer golpe.'][k])
  }
 }
 if(chapter===5){
  el('hut').textContent='Cambiar aguja';el('dock').textContent='Barca del huerto';el('workshop').textContent='Carrera de vagonetas';
  el('hut').onclick=()=>{if(!open(27))return note('Primero completa la mina.');journal.siding=!journal.siding;saveJourney();atlas(target,entries,journal.siding?27:26)};
  el('dock').onclick=()=>{if(!open(29))return note('Cruza el río para reunir las orillas.');atlas(target,entries,k===4?28:29)};
  el('workshop').onclick=()=>{if(open(26))location.search='?nivel=26&carrera=1';else note('Visita la casa de Mnasón.')};
 }
 if(chapter===6){
  el('hut').textContent='Paso inferior';el('dock').textContent='Polea';el('workshop').textContent='Sendero de las tumbas';
  el('hut').onclick=()=>open(31)?atlas(target,entries,k===0?31:30):note('Abre la cerradura con la llave de la promesa.');
  el('dock').onclick=()=>{
   if(!open(34))return note('Primero completa las dos laderas.');
   journal.pulley=true;saveJourney();atlas(target,entries,k===4?31:34)
  };
  el('workshop').onclick=()=>open(33)?atlas(target,entries,k===3?31:33):note('Completa la travesía del precipicio.')
 }
 if(chapter===7){
  el('hut').textContent='Bosque';el('dock').textContent='Cruzar el río';el('workshop').textContent='Mirador del jardín';
  el('hut').onclick=()=>atlas(target,entries,35);
  el('dock').onclick=()=>open(38)?atlas(target,entries,k===3&&open(39)?39:38):note('Primero llega a la orilla.');
  el('workshop').onclick=()=>open(37)?atlas(target,entries,k===2?35:37):note('Completa la subida al jardín.')
 }
 el('pouch').onclick=()=>{
  if(journal.use)journal.use='';
  else if(journal.bag.length)journal.use='bubble';
  else if(journal.coins>=30){journal.coins-=30;journal.bag.push('bubble');journal.use='bubble'}
  else return note('Se necesitan treinta monedas.');
  saveJourney();card();note(journal.use?'Una vida de reserva en el próximo tramo.':'La burbuja vuelve a la bolsa.')
 };
 el('enter').onclick=()=>{if(open(focus))location.search='?nivel='+focus+'&mapa=1'}
}
