import {coachFixed,coachShort} from './coach-lines.ts'
// THE COACH: what to do now, as one short sentence that is always SPOKEN, and the button that does it.
// Rule of the house: nothing is written on the screen that the player cannot hear. Many players cannot read Spanish yet.
// The levels keep their own notes ("Hierro · Salta y pulsa Slam."); this file turns them into clean spoken Spanish.
export type Press='left'|'right'|'up'|'down'|'hold'
export type Cue={es:string,press:Press[],grip:string}
const coachSaid:Record<string,string>={
 'Avanza':'Sigue adelante.','Corre a los techos ↑':'Corre a los techos.','Pisa el tinte rojo':'Pisa el color rojo.','Pulsa Acción para despedirte':'Di adiós con la mano.','Pulsa Acción para saludar':'Saluda con la mano.',
 'Llévala al fuego':'Lleva la olla al fuego.','Salta por la uva':'Salta para tomar la uva.','Písala en el barril':'Pisa la uva en el barril.','Salta al norte, hacia la N':'Salta hacia el norte.','Pisa el tinte amarillo':'Pisa el color amarillo.',
 'Sigue la paloma':'Sigue a la paloma.','Sigue al ave':'Sigue a la paloma.','Salta por la estrella':'Salta para tomar la estrella.','Pulsa Acción ante el rey':'Saluda al rey.','Pulsa Acción en la palanca':'Tira de la palanca.','Pulsa Acción junto al guardia':'Saluda al guardia.',
 'Llévala al pozo':'Lleva el agua al pozo.','Alcanza la orilla':'Llega a la orilla.','Pide pan por favor':'Pide pan, por favor.','Llévalo sin saltar':'Lleva el huevo sin saltar.','Llévalo al molino':'Lleva el trigo al molino.','Huye hasta la maceta':'Corre hasta la maceta.','Toca la E':'Toca la letra E.',
 'Exprímela en la jarra':'Exprime la naranja en la jarra.','Alimenta a la vaca':'Dale hierba a la vaca.','Toma la llave de flecha':'Toma la llave con la flecha.',
 'Rescata al otro':'Libera el otro globo.','Suelta el otro':'Libera el otro globo.','Salta el otro':'Salta el otro tronco.','vecina|Salta el otro':'Salta el otro arroyo.','Salta al segundo':'Salta al segundo farol.','Salta al tercero':'Salta al tercer farol.','Ajusta el cinturón':'Ponte el cinturón.',
 'Nos levantamos. Activa el verde':'Nos levantamos. Toca el verde.','Camina al atardecer':'Camina hacia el atardecer.','Dale pan':'Dale pan al enfermo.','Entrega en la clínica':'Lleva la venda a la clínica.','Corre al sol':'Corre hacia el sol.','Lanza al carro':'Lanza las cobijas al carro.','Alcanza la bandera':'Llega a la bandera.',
 'Fuego. Ve a la izquierda':'¡Fuego! Ve a la izquierda.','Onda. Salta':'Salta la onda.','Alas':'¡Agáchate!',
 // the big challenges of paths 1, 3 and 20
 'Mantén Gira para romper las cajas':'Gira para romper las cajas.','Caja. Mantén Gira':'Gira para romper las cajas.','Roca. Mantén Gira':'Gira para desviar la roca.','¡Explota! Gira o esquiva':'Gira o esquiva la bomba.','Hierro. Salta y pulsa Slam':'Salta y cae con fuerza sobre el hierro.',
 'Gira en punto. Cae con fuerza sobre la losa dura':'Salta y cae con fuerza sobre la losa.','Salta al arco de salida. Entrada te devuelve al pozo':'Salta al arco de salida.','Rojo. Mantén Slide':'Deslízate por debajo.','Centro. Recoge la pluma':'Recoge la pluma del centro.','¡Corre! Mantén Slide y salta al borde del hueco':'Corre y salta el hueco.',
 'Esquiva la sombra. Salta y pulsa Acción en la salida':'Esquiva la sombra y salta hacia la salida.','Mira a la derecha y lanza':'Mira a la derecha y lanza el barril.','Corre hasta la cerradura. Suelta la llave para frenar al guardia':'Corre a la puerta con la llave.','Cava dos veces en la ceniza. Lleva la llave a la puerta':'Cava en la ceniza y busca la llave.','Ve a pie o salta con pan al tarro':'Sigue adelante.',
 'Huevo. Pulsa Lanza':'Lanza el huevo.','Huevo. Pulsa Atrapa':'Atrapa el huevo.','Fuego. Pulsa ↑ para saltar':'Salta sobre el fuego.','¡Huevo en camino!':'','¡Listo para atrapar!':'','¡Salto preparado!':'','¡Salta!':'',
 'Elige un sello. Cura en el centro':'Elige un sello.','Derecha → Moneda':'Moneda a la derecha.','← Izquierda. Moneda':'Moneda a la izquierda.',
 // bonus rooms
 'Mantén Acción sobre el brote para sacar la raíz':'Saca la raíz.','Atrapa al primer duende con Acción. Lánzalo al segundo con otro toque':'Atrapa al primer duende y lánzalo al segundo.','Cae sobre el resorte para alcanzar la estrella':'Cae sobre el resorte y alcanza la estrella.','Salta y golpea la caja de la pregunta desde abajo':'Golpea la caja desde abajo.','Mantén Acción junto al tallo para hacerlo crecer y subir':'Haz crecer el tallo y sube.','Salta hasta la bandera y deslízate con Acción':'Salta hasta la bandera.',
 'Abre el cofre con Acción':'Abre el cofre.','Compra una vida en la tienda con Acción por tres monedas':'Compra una vida en la tienda.','Usa Acción en el taller para mejorar la espada. Rompe el sello con Acción':'Mejora la espada y rompe el sello.','Gana la carrera al león. Salta la barrera':'Gana la carrera contra el león.','Monta con Acción y salta las dos vallas':'Monta y salta las dos vallas.','Busca la salida secreta por encima de la puerta. Usa Acción':'Busca la salida secreta.',
 'Recoge el orbe y usa Acción junto al muro agrietado':'Recoge el orbe y rompe el muro.','Corre delante de la roca y salta la valla':'Corre delante de la roca.','Toma el orbe violeta y usa Acción para despejar la roca':'Toma el orbe y rompe la roca.','En la línea dorada pulsa Acción para engancharte. Salta al otro lado':'Engánchate y salta al otro lado.'
}
/** Chapters: the big challenge of a path, announced before the scene changes. */
/** One easy sentence at the start of each road's big scene. At most seven words: a beginner hears it before he has to act. */
export const chapters:{es:string,art:string[],/** what stands beside the hero: things of the roads, ! = as tall as he is, !! = taller, !!! = a monster behind him; cast:fiel = somebody of the story */by:string}[]=[
 {es:'Corre por los techos.',art:['🏃','🏠','🕳️'],by:'chimney,art:housetop'},
 {es:'Cruza el agua en la balsa.',art:['🛶','🌊','🦆'],by:'raft,duck'},
 {es:'¡Fuego! Apaga el fuego con agua.',art:['🔥','💧','🗝️'],by:'fire,jar'},
 {es:'Lleva la sopa al carro.',art:['🍲','🪜','🛒'],by:'soup,wagon'},
 {es:'Cruza el jardín hasta la puerta.',art:['🌿','🎻','🚪'],by:'violin,arch'},
 {es:'Cruza los seis cuartos.',art:['🚪','🎻','🃏'],by:'arch,violin'},
 {es:'Cuida la vela y sal del humo.',art:['🕯️','💨','🚪'],by:'candle,arch'},
 {es:'Pisa al gigante.',art:['🖼️','🐭','👹'],by:'picture,maul!!'},
 {es:'Escucha el número y salta.',art:['👂','🧊','🎯'],by:'oven,ice'},
 {es:'Nada y toma tres gotas.',art:['🐸','💧','🫧'],by:'frog,droplet'},
 {es:'Limpia la máquina.',art:['⚙️','🧹','💪'],by:'gear,broom'},
 {es:'El muro se cae. ¡Corre!',art:['🧱','💥','🏃'],by:'art:r-crackwall,boulder'},
 {es:'Ve a la Cruz. Hay viento.',art:['✝️','💨','🎒'],by:'cross!'},
 {es:'Los tres duermen. ¡Silencio!',art:['🛏️','🌙','👣'],by:'bed,moon'},
 {es:'Sube por la montaña.',art:['🧗','⛰️','🚂'],by:'art:loco,mount'},
 {es:'Toma el camino alto.',art:['🪜','🌉','🏃'],by:'vine,art:bridge'},
 {es:'Toca las campanas. Abre la puerta.',art:['🔔','👹','🚪'],by:'bell,maul!!'},
 {es:'Ayuda al viajero. ¡Hay leones!',art:['🦁','⛓️','🩹'],by:'lion,injured!'},
 {es:'Protege el corazón.',art:['❤️','🛡️','💂'],by:'heart,guard!'},
 {es:'¡Es Apolión! Rompe tres sellos.',art:['🐉','🔥','❄️','⚔️'],by:'apollyon!!!'},
 {es:'Ayuda al viajero. ¡Viene el agua!',art:['👻','🌊','🏃'],by:'art:r-bigwave,injured!'},
 {es:'Lanza las piedras y abre la puerta.',art:['🪨','🎯','🚪'],by:'rock,boulder'},
 {es:'Es hora de cenar. Lleva la comida.',art:['🍞','🍲','🍽️'],by:'bread,soup'},
 {es:'Lanza la bolsa al aro.',art:['💰','🎯','🎪'],by:'bag,target'},
 {es:'Busca al testigo y a sus amigos.',art:['⚖️','👪','🚪'],by:'art:w-balanza,cast:fiel!'},
 {es:'Lleva la medicina al vecino.',art:['💊','🏠','🤲'],by:'medicine,house'},
 {es:'Maneja el carro sobre los rieles.',art:['🛤️','🪙','⚠️'],by:'art:minecart,coin'},
 {es:'Empuja el bloque sobre la sal.',art:['🧂','📦','💪'],by:'salt,crate'},
 {es:'Busca tres letras.',art:['L','U','Z'],by:'firefly,leaves'},
 {es:'¡Tormenta! Corre con el viajero.',art:['⛈️','🏃','🏠'],by:'storm,house'},
 {es:'¡Silencio! Busca la llave.',art:['💂','🗝️','🧱'],by:'key,guard!'},
 {es:'Cuida a las ovejas.',art:['🐑','🔔','⛰️'],by:'sheep,wolf'},
 {es:'Sube por el reloj.',art:['🕰️','⏳','🧗'],by:'clock,art:e-hourglass'},
 {es:'Busca la salida.',art:['🪞','🪨','🚪'],by:'mirror,tombdoor'},
 {es:'Sigue las huellas. No tomes regalos.',art:['👣','🎁','⚠️'],by:'gift,art:w-huella'},
 {es:'Cava y no te duermas.',art:['⛏️','📦','👀'],by:'art:w-pico,crate'},
 {es:'Sube y toca la campana.',art:['🌳','🔔','⛰️'],by:'bell,vine'},
 {es:'Cuida las plantas y la abeja.',art:['🌱','💧','🐝'],by:'bee,plant'},
 {es:'Busca las tres llaves del río.',art:['🗝️','🌊','🔒'],by:'squareKey,art:r-lockgate'},
 {es:'Lleva el mensaje al rey.',art:['📜','🔑','👑'],by:'mail,king!'}
]
/** Doors inside a level: why the picture changes. */
export const passages:Record<string,[string,string]>={cellar:['Se abrió el suelo.',''],mirror:['Entras en el mundo del espejo.','Sales del mundo del espejo.'],tunnel:['Bajas por el pozo.','Sales del pozo.']}
export const coachTalk={won:'¡Lo lograste! Sigue el camino.',secret:'Una sala secreta.',again:'Vuelve a intentarlo.',portal:'Escucha la palabra. Entra por su puerta.'}
export const chapter=(id:number)=>chapters[id]

const coachGrips:[RegExp,string][]=[
 [/dale la mano|mucho gusto/i,'🤝'],[/inclín|reverencia|arrodíll|saluda al rey|de usted/i,'🙇'],
 [/lanza|al blanco/i,'🎯'],[/agua|cubeta|apaga|riega/i,'💧'],[/gira|caja verde/i,'🌀'],[/deslíza|agách/i,'⏬'],[/hierro|losa|rompe/i,'💥'],[/enciende|luz/i,'💡'],[/llave|abre|arco/i,'🔑'],[/empuja/i,'🫸'],[/cava/i,'⛏️'],[/cura|venda/i,'🩹'],
 [/\bdi\b|saluda|despíd|adiós|reta|\bllamar? al? /i,'👋'],[/compra|vende|elige/i,'🪙'],[/monta/i,'🐴'],[/palanca|tira/i,'🕹️'],[/pan\b/i,'🍞']
]
/** Words that are said with a wave: the button shows it also where one has to choose (it says nothing about which one is right). */
const coachGreets=/^(hola|adiós|buen[oa]s .+|hasta .+|bienvenid[oa]s?)$/i
export function gripFor(line:string){return coachGrips.find(([r])=>r.test(line))?.[1]??'✋'}

const coachAim:Record<string,Press|''>={'← Izquierda':'left','Derecha →':'right','Aquí':'','Recto':'','Sube':'','Baja':'','Izquierda':'left','Derecha':'right','Centro':'','Acción':'down','Mantén Acción':'hold','3 monedas':'','Espera':''}
/** Turns a level's note into a sentence to say and the buttons to light up. `word` is the Spanish word being played (its choice never points at the answer). */
export function cue(raw:string,word=''):Cue{
 const press:Press[]=[],keep:string[]=[],parts=raw.replace(/\.$/,'').split(' · ').map(p=>p.trim())
 if(coachSaid[raw.replace(/\.$/,'').replace(/ · /g,'. ')]===undefined||parts.length===1)for(const p of parts){if(p in coachAim){if(coachAim[p])press.push(coachAim[p] as Press)}else keep.push(p)}
 else keep.push(...parts)
 let text=keep.join('. ')
 const choice=!!word&&(text===word||text.startsWith(word+'. '))
 if(choice){
  if(/Salta/.test(text))press.push('up')
  if(/Acción/.test(text)&&!press.includes('down'))press.push('down')
  return {es:'',press,grip:coachGreets.test(word)?'👋':'✋'}
 }
 if(/dardo|Salta o usa el escudo/i.test(text))text='Salta los dardos'
 const now=/^¡Ahora! Pulsa Acción sobre (\S+)$/.exec(text)
 if(now){press.push('down');text='¡Ahora! Rompe el sello de '+now[1]}
 const plain=coachSaid[word+'|'+text]??coachSaid[text]??(text&&!/[.!?]$/.test(text)?text+'.':text),es=coachFixed[plain]??plain
 const all=raw+' '+es
 if(/a la izquierda\.$/.test(es)&&!press.length)press.push('left')
 if(/^(Moneda|Empuja).* a la derecha\.$/.test(es)&&!press.length)press.push('right')
 if(/Salta|Rebota|salta el hueco|dos saltos/.test(es)||/^¡Salta|Pulsa ↑/.test(raw))press.push('up')
 if(/Gira|Slide|Slam|Deslíz|Agách/.test(all)&&!/Salta el hueco|salta el hueco/.test(es))press.push(/Gira|Slam/.test(all)?'down':'hold')
 if(/Acción|Pulsa Atrapa|Pulsa Lanza|Cava/.test(raw)&&!press.includes('hold')&&!press.includes('down'))press.push(/Mantén/.test(raw)?'hold':'down')
 return {es:coachShort[es]??es,press:[...new Set(press)],grip:gripFor(es)}
}

// ---- small signs inside the scenes -----------------------------------------------------------------
/** What each word on a small sign looks like. One list for all the roads: the same thing is the same picture everywhere. */
const coachSigns:[RegExp,string][]=[
 // whole phrases first
 [/Faltan /i,'📦 '],[/Pan ×/i,'🍞 '],[/prisa ×/i,'⏩ ×'],[/¡Gracias! (?=\d)/i,'🦆 '],[/Reloj congelado · |Pausa /i,'⏸️ '],[/Reliquia · /i,'🏺 '],
 [/(\d+)\s*\/\s*3 sellos/i,'💥 $1/3'],[/\d+ de premio/i,''],[/([+−-]?\d+) monedas?/gi,'🪙 $1'],[/Huevos? devueltos?/i,'🥚'],[/Corre →/i,'→'],[/Fragmento de luz/i,'💎'],[/a cada lado/i,'↔️'],
 [/¡Corre! ·|¡Salta! · (?=\d)/i,'🏁'],[/([+−-]?\d+) m\b/g,'🏁 $1'],[/([+−-]?\d+(?:[.,]\d+)?) s\b/g,'⏱️ $1'],[/(\d+)\s*\/\s*(\d+) (notas|patos)/i,(_,a,b,n)=>(n==='notas'?'🎵 ':'🦆 ')+a+'/'+b],
 [/([+−-]?\d+|una?) (vidas?|corazones|corazón)/gi,(_,n)=>'❤️ '+n.replace(/una?/i,'1')],[/Vidas?|Corazones|Corazón/gi,'❤️'],[/([+−-]?\d+) (plata)/gi,'🥈 $1'],[/Moneda a la izquierda/i,'🪙 ⬅️'],[/Moneda a la derecha/i,'🪙 ➡️'],[/Nivel del agua/i,'🌊'],[/de la campana/i,'🔔'],[/Cuadro recto/i,'🖼️'],[/Isla sumergida/i,'🌊'],[/Viajero a bordo/i,'🧍'],[/Puente sin bandera/i,'🌉'],[/Gema al final/i,'💎'],[/Luz verde/i,'🟢'],[/Sin parar/i,'⚡'],
 // commands
 [/^¡?Salta!?(?=$| \d)/,'⬆️'],[/^¡?Agáchate!?$/,'⬇️'],[/^Frena$/,'🛑'],[/Acción|^¡Ahora!/,'✋'],[/^VERDE$|^Pasa$/,'🟢'],[/^ROJO$|^Espera$/,'🔴'],[/^Mantén$/,'✋'],[/^Centro$/,'⏺️'],[/¡?Gir[oa]!?/i,'🌀'],[/¡?Corre!?$/i,'🏃'],[/¡EXPLOTA!/i,'💣'],
 // things
 ...Object.entries({'Manzana':'🍎','Pista':'💡','Escudo':'🛡️','Rojo':'🟥','Burbujas?':'🫧','Sueño':'😴','Puertas?':'🚪','Carne':'🍖','Hielo':'🧊','Polvo':'💨','Tronco':'🪵','Peldaños?':'🪜','Hojas':'🍃','Arena':'⏳','Amanecer':'🌅',
  'fuegos?|Calor':'🔥','Guardias?|Guardianes':'💂','Sombra':'👻','Curado|Cura':'🩹','Diente':'⚙️','Vueltas?':'🔄','Salida':'🚪','Aire':'🫧','Lluvia':'🌧️','Jarra':'🏺','Agua':'💧','Sosiego|Calma':'😌','Farol|Luz':'💡','Flores|Flor':'🌸','Resbala':'🧊','Viento':'💨',
  'Fuerza|Carga|Pesado|pesada':'💪','Placa':'🔲','Puente':'🌉','Gema':'💎','Ascenso|Altura':'🧗','Monta':'🐴','Llaves?':'🔑','Enredo':'🪢','Leones|León':'🦁','Día':'☀️','Cuerda|Cable':'🪢','Rebotes?':'🤸','Mejor':'🏆','Frutas?':'🍇','Mapa':'🗺️',
  'Nieve':'❄️','Abiert[oa]s?':'🔓','Cerrad[oa]s?':'🔒','Izquierda':'⬅️','Derecha':'➡️','Balsa':'🛶','Poza|Cascada|Rápidos':'🌊','Ligero':'🪶','Mecha':'🧨','Rescate':'🛟','Isla':'🏝️','Esclusa':'🚪','Pestillo':'🔩','Aceite':'🪔','Manos':'✋','Pasos?':'👣','Tiros':'🎯',
  'Feria':'🎪','Muralla|Cornisa':'🏰','Escape':'🏃','Sellos?':'🏵️','Plata':'🥈','Ruido':'🔊','Despierto':'👀','Pared':'🧱','Vía':'🛤️','Monedas?':'🪙','Descenso|Abajo|Desciende':'⬇️','Arriba':'⬆️','Pan(?:es)?':'🍞','Sacos?':'🎒','Balón':'⚽','Gol':'🥅','Cocina|Sopa':'🍲','Piedra|Roca':'🪨',
  'Pasión':'🔥','Paciencia':'⏳','Veredicto':'⚖️','Pruebas':'📜','Medicina':'💊','Tesoro|Cofre':'🎁','Refugio':'🏠','Espejo':'🪞','Raíz':'🌱','Reloj|Tiempo':'⏱️','Aro':'⭕','Barril':'🛢️','Bellota':'🌰','Atajo':'💨','Vecino':'🧍','Rechazos':'🙅','Mercado':'🛒','Huevos?':'🥚','Espinas':'🌵','Bichos':'🐜','Pozo|Caída':'🕳️','Gotas':'💧','Poco|Mucho':'♨️','Cadenas?':'🔗','Prisa|Impulso':'⚡','La hora':'🕐','Campana':'🔔','Furia':'😡','Florece':'🌸','Ataca':'⚔️','Peso':'⚖️','Dardo':'🎯'}).map(([k,v])=>[new RegExp('(?<!\\p{L})(?:'+k+')(?!\\p{L})','giu'),v+' '] as [RegExp,string])
] as any
const PICTURE=/\p{Extended_Pictographic}|[→←●○]/u
/** A sign becomes pictures and numbers; words stay only when they can be heard. A number always has its picture, or it is not shown. '' = draw nothing. */
export function sign(text:string,heard:(es:string)=>boolean){
 if(/^\d+[.,]\d+$/.test(text))return '⏱️ '+Math.ceil(parseFloat(text.replace(',','.'))) // seconds left over a thing
 if(!/\p{L}/u.test(text)||/^\p{L}$/u.test(text))return text // a single letter is a tile of a word that is being spelled
 if(!/^¡?(Salta|Frena|Espera|Acción|Pasa|Mantén|Centro)!?$/.test(text)&&heard(text))return text // what the thumb has to do is always a picture
 let t=/^Faltan /.test(text)?text.replace(/(cero|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)$/,n=>String(['cero','una','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez'].indexOf(n))):text
 t=t.replace(/\d+[.,]\d+/g,n=>String(Math.ceil(parseFloat(n.replace(',','.'))))) // whole numbers
 for(const [r,to] of coachSigns)t=t.replace(r,to as string)
 const parts:string[]=[]
 for(let p of t.split(/\s*·\s*|\s{3,}|\. /)){
  p=p.replace(/[\p{L}¡!¿?.:ºª×]+/gu,' ').replace(/\s+/g,' ').replace(/ (?=[%/])|(?<=\/) /g,'').trim()
  if(!p)continue
  const last=parts.length-1
  if(PICTURE.test(p)){if(!parts.includes(p))parts.push(p)}
  else if(/^[+−-]\d/.test(p)&&(last<0||/\d/.test(parts[last])))parts.push('🪙 '+p) // a prize without a name is coins
  else if(/\d/.test(p)&&last>=0&&!/\d/.test(parts[last]))parts[last]+=' '+p // the number belongs to the picture before it
 }
 return parts.join('  ').replace(/➡️\s*→/gu,'➡️').replace(/←\s*⬅️/gu,'⬅️')
}
/** Every line of the coach for the connected paths: the app records them all. */
export function coachLines(ids:number[],calls:Record<number,string[][]>,tips:Record<number,string[]>){
 const all=new Set<string>([...Object.values(coachTalk)])
 for(const id of ids){all.add(chapter(id).es);for(const row of calls[id]??[])for(const c of row)all.add(cue(c).es);for(const t of tips[id]??[])all.add(cue(t).es)}
 for(const pair of Object.values(passages))for(const l of pair)if(l)all.add(l)
 return [...all].filter(Boolean).sort()
}
