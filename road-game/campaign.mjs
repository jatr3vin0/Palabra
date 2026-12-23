import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {scenes} from './dist/journey-copy.js';
import {STATIONS} from './dist/route.js';
const raw=JSON.parse(read('data/words-1000.json','utf8'));
const codes=read('data/actions.txt','utf8').trim().split('\n').flatMap((line,i)=>{
 const [rank,...a]=line.split(' ');if(+rank!==10*i+1)throw Error(line);return a;
});
const types={
 bridge:[6,scenes[6][3],'Unfold the bridge across water'],
 big:[0,'Salta por la fuerza que rompe las cajas.','Grow and smash the cargo wall'],
 small:[1,'Salta para encogerte y pasar por el túnel.','Shrink and pass under the branches'],
 X:[2,'Recoge con ✦ y vuelve a pulsar ✦ para lanzar.','Lift the object and throw it through a barrier'],
 T:[3,'Usa ✦ para elevar el camino. Sube a la bandera.','Raise a staircase and climb to the pennant'],
 K:[4,'Salta para hacer sonar la señal y abrir la reja.','Ring the overhead signal with a jump'],
 R:[5,'Activa la ruta con ✦ y cruza por las piedras.','Select a crossing and jump its stepping stones'],
 J:[7,'Activa el salto con ✦ y rebota hasta la orilla.','Launch from the spring over water'],
 O:[8,'Elige con ✦ y sube de un salto al transporte.','Call transport and ride the moving deck'],
 W:[9,'Llena el cubo con ✦ en la fuente correcta.','Fill and retain a bucket'],
 E:[10,scenes[10][3],'Douse the blaze with stored water'],
 wind:[11,'Salta hacia la corriente y alcanza la bandera.','Enter an updraft and land on the high ledge'],
 S:[12,'Elige el peso con ✦ y empújalo hasta la placa.','Push the load onto a pressure plate'],
 k:[13,'Salta para recoger la pieza y toca el candado.','Take the fitting to the high lock'],
 H:[14,'Activa el peligro con ✦ y escapa por encima de las cajas.','Awaken a pursuer and vault the cargo'],
 I:[15,'Usa ✦ para congelar el lago. Frena antes del bicho.','Freeze the lake and brake on ice'],
 fly:[16,scenes[16][3],'Glide over the open water'],
 L:[17,'Activa la luz con ✦ para ver los escalones.','Illuminate the concealed stairway'],
 '*':[18,'Salta para recibir protección y cruza los espinos.','Collect a protective aura and cross thorns'],
 V:[19,'Marca el rumbo con ✦ y mantén el salto junto a la cuerda.','Set a bearing and climb the hanging line'],
 Q:[20,'Equípate con ✦ antes de pisar los espinos.','Wear protection that absorbs one hit'],
 P:[21,'Planta con ✦ y rebota sobre las flores.','Plant spring flowers and bounce across water'],
 U:[22,scenes[22][3],'Enter the warm door and thaw the ice'],
 Y:[23,scenes[23][3],'Follow the guide along the high route'],
 D:[24,'Entra con ✦ y salta para alcanzar la estrella.','Enter a building and leap for its release star'],
 A:[7,'Llama con ✦ a tu compañero y salta sobre él.','Call a companion and bounce off its back'],
 F:[0,'Salta por el alimento que te da fuerza para romper cajas.','Eat a strengthening food and smash crates'],
 M:[13,'Salta por el mensaje y llévalo al sello de la torre.','Recover a message and seal it at the tower'],
};
// These layouts have independent success conditions in aventura.ts.
const rooms={
 paint:[25,'Salta hacia el color y luego toca los tres faroles.','Jump through three lanterns to paint them'],
 duet:[26,'Saluda con ✦. Imita los dos saltos de tu amigo.','Echo two jumps with a new friend'],
 rescue:[27,'Elige con ✦. Bajo cada globo, lanza una estrella con ✦.','Launch stars to free two balloon passengers'],
 toss:[28,'Usa ✦ para cargar y lanzar. Apunta al carro desde la franja dorada.','Toss cargo from the gold stripe into a wagon'],
 rest:[29,'Elige con ✦. Descansa bajo el árbol sin moverte.','Rest in the shade until the sun sets'],
 magnet:[30,'Activa el imán con ✦. Atrapa cinco monedas saltando.','Draw five airborne coins into a magnet'],
 count:[31,'Salta contra el bloque del número y rebota sobre los tambores.','Strike the number block and spring over the drums'],
 date:[32,'Ajusta con ✦. Confirma en el engranaje y sube en el ascensor.','Set the calendar and ride a lift to the bell'],
 aid:[33,'Recoge con ✦. Sube al puesto de socorro y entrega con ✦.','Climb to the hillside clinic and deliver aid'],
 post:[34,'Elige con ✦. Lanza con ✦ cuando la paloma pase por el aro.','Time a handoff to the passing courier bird'],
 cart:[35,'Elige con ✦. Salta las dos barreras de la vía.','Ride a runaway cart over two barriers'],
 watch:[36,'Elige con ✦. Cruza con luz verde y quédate quieto con la roja.','Move on green and freeze on red'],
 pair:[37,'Saluda con ✦. Pisa un botón y corre al otro antes de que se apague.','Sprint between switches while a friend holds the first'],
 care:[38,'Recoge con ✦. Mantén ✦ junto al herido hasta llenar el corazón.','Hold to heal the injured traveler'],
 share:[39,'Elige con ✦. Reparte un pan a cada viajero con ✦.','Give bread to two waiting travelers'],
 trail:[40,'Salta por la pista. Sigue de cerca la luz para guiarla al farol.','Escort a firefly through the dark to a lantern'],
};
const rotation={B:['toss','cart'],G:['duet','pair'],N:['rescue','aid','care','share'],M:['post','trail',null],Z:['rest','watch'],'$':['magnet','cart'],C:['paint'],num:['count'],cal:['date']};
const visits={};
function assign(type,r,level){
 const list=rotation[type];
 if(!list)return types[type];
 const key=level+'-'+type;
 const n=visits[key]??0;visits[key]=n+1;
 if([619,486,659,715,966,967].includes(r))return rooms.share;
 if([123,551,590,592,588].includes(r))return rooms.care;
 return rooms[list[n%list.length]]??types[type];
}
const overrides={1:'🏰',2:'🥛',3:'🛢️',4:'🐈',5:'🔵',6:'🌵',7:'🐕',8:'🔴',9:'🏡',10:'🐄',11:'🔊',12:'🏜️',13:'💤',14:'🌛',15:'🌅',16:'🌞',17:'🤝',18:'🛏️',19:'😡',20:'😤',21:'👋',25:'🚪',26:'🪟',47:'🪶',50:'🔥',53:'⬇️',54:'⬆️',55:'⬅️',56:'➡️',69:'🦋',72:'🐻',73:'🦅',75:'🌙',76:'☀️',77:'🌈',79:'❄️',84:'🚲',85:'🏠',93:'🥁',95:'✂️',115:'👑',150:'🍌',311:'🐜',313:'🐘',372:'⬅️',374:'➡️',389:'🥾'};
const visuals={3:'💧',11:'💡',12:'🏞️',53:'⬆️',54:'⬇️',55:'➡️',56:'⬅️',72:'🦁',75:'☀️',79:'🔥',150:'🍎',311:'🐘',313:'🐜',372:'➡️',374:'⬅️',389:'🪽'};
const cues={};
for(const line of read('data/situations.txt','utf8').trim().split('\n')){
 const rank=parseInt(line);line.slice(line.indexOf(' ')+1).split('|').forEach((hint,i)=>{cues[rank+i]=hint;});
}
const groups=Array.from({length:40},()=>[]);
const ranks=new Set();
const rows=[];
const depth=[0,1,4,11,17,19,20,23,26,27,29,34,35,37,38];
let counter=0;
for(const w of raw){
 const r=w.rank;
 if(ranks.has(r)||raw[r-1]!==w)throw Error('rank');ranks.add(r);
 const type=r===85?'bridge':codes[r-1];
 const level=4*(w.tier-1)+counter++%4;
 const [kind,guide,action]=assign(type,r,level);
 if(raw[r]?.tier!==w.tier)counter=0;
 const deck=groups[level],slot=deck.length+1;
 const set=raw.filter(x=>codes[x.rank-1]===type&&x.emoji!==w.emoji&&x.es!==w.es);
 const icon=visuals[r]||w.emoji;
 const foils=set.filter(x=>cues[x.rank]&&cues[x.rank]!==cues[r]&&x.en!==w.en&&x.tier>=3);
 const foil=foils[(r*13)%foils.length];
 let other=overrides[r]||foil?.emoji||set[(r*13)%set.length]?.emoji||'🌵';
 if(icon===other)other='⏳';
 const side=(r*19+Math.floor(r/4)+Math.floor(r/11))%2;
 const number=type==='num'?raw.slice(0,r-1).filter(x=>codes[x.rank-1]==='num').length:type==='cal'?(r<=234?[226,227,228,230,231,232,233,234].indexOf(r)||12:r<=238?r===236?1:r===237?31:24:r-238-(r>241?1:0)-(r>247?1:0)):0;
 const range=type==='num'?21:r>=227&&r<=234?7:r===237?31:r===238?24:12;
 const options=side?[other,icon]:[icon,other];
 if(type==='num'){options[side]=String(number);options[1-side]=String(number===20?19:number+1);}
 const help=type==='cal'?(r===226?'Cuenta los meses de un año.':r===236?'Hoy es el primer día del mes.':r===237?'Marca el último día de enero.':r===238?'Cuenta las horas de un día.':r<235?'El lunes es el día uno.':'Enero es el mes uno.')+' '+guide:guide;
 const pair=cues[r]&&foil&&!overrides[r]?[cues[r],cues[foil.rank]]:[];
 if(side)pair.reverse();
 const entry={r,type,kind,side,number,range,pair,row:[w.es,...options,help]};
 deck.push(entry);
 rows.push([level,Math.floor((slot-1)/5)+1,slot,r,w.es,w.tier,w.band,type,action,help,range&&['num','cal'].includes(type)?number:icon,type==='num'?options[1-side]:type==='cal'?'any other setting':other,pair[side]||'',pair[1-side]||'',kind===22?'Lose one heart and restart here':kind===10?'Refill the bucket':'Feedback and retry here']);
}
if(ranks.size!==976||groups.some(g=>g.length>25||g.length<23))throw Error('deck');
// Space out repeated physical skills while keeping all original ranks in their deck.
for(const [level,deck] of groups.entries()){
 const rem=deck.splice(0);
 while(rem.length){
  const prev=deck.at(-1);
  const weight=x=>rem.filter(y=>y.kind===x.kind).length;
  const candidates=rem.filter(x=>x.type!=='E');
  const peak=Math.max(...candidates.map(weight));
  let pool=candidates;
  for(let gap=4;gap>0;gap--){
   const fresh=candidates.filter(x=>(gap===1||weight(x)>=peak-1)&&!deck.slice(-gap).some(y=>y.kind===x.kind));
   if(fresh.length){pool=fresh;break;}
  }
  const next=prev?.type==='W'&&rem.find(x=>x.type==='E')||(!deck.length?rem[0]:pool.sort((a,b)=>weight(b)-weight(a))[0]||rem[0]);
  deck.push(next);rem.splice(rem.indexOf(next),1);
  const rec=rows.find(a=>a[3]===next.r);
  rec[1]=1+Math.floor((deck.length-1)/5);rec[2]=deck.length;
 }
}
rows.sort((a,b)=>a[0]-b[0]||a[2]-b[2]);
const campaign={groups,depth,names:STATIONS};
const csv=[['stretch','section','slot','fixture_rank','spoken_and_written_es','tier','band','family','action','spoken_prompt','correct','alternative','meaning','other_meaning','wrong_outcome'],...rows];
write('REDESIGN-WORD-CHOICES.csv','\ufeff'+csv.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\n'));
write('dist/campaign.js','export const campaign='+JSON.stringify(campaign)+';\n');
export {campaign,types};
