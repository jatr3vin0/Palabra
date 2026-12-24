import {journeyGuide} from './stages.ts'
import {coachFixed} from './coach-lines.ts'
// THE COACH: what to do now, as one short sentence that is always SPOKEN, and the button that does it.
// Rule of the house: nothing is written on the screen that the player cannot hear. Many players cannot read Spanish yet.
// The levels keep their own notes ("Hierro · Salta y pulsa Slam."); this file turns them into clean spoken Spanish.
export type Press='left'|'right'|'up'|'down'|'hold'
export type Cue={es:string,press:Press[],grip:string}
const coachSaid:Record<string,string>={
 'Avanza':'Sigue adelante.','Corre a los tejados ↑':'Corre a los tejados.','Pisa el tinte rojo':'Pisa el color rojo.','Pulsa Acción para despedirte':'Di adiós con la mano.','Pulsa Acción para saludar':'Saluda con la mano.',
 'Llévala al fuego':'Lleva la olla al fuego.','Salta por la uva':'Salta para tomar la uva.','Písala en el barril':'Pisa la uva en el barril.','Salta al norte, hacia la N':'Salta hacia el norte.','Pisa el tinte amarillo':'Pisa el color amarillo.',
 'Sigue la paloma':'Sigue a la paloma.','Sigue al ave':'Sigue a la paloma.','Salta por la estrella':'Salta para tomar la estrella.','Pulsa Acción ante el rey':'Saluda al rey.','Pulsa Acción en la palanca':'Tira de la palanca.','Pulsa Acción junto al guardia':'Saluda al guardia.',
 'Llévalo al pozo':'Lleva el agua al pozo.','Alcanza la orilla':'Llega a la orilla.','Pide pan por favor':'Pide pan, por favor.','Llévalo sin saltar':'Lleva el huevo sin saltar.','Llévalo al molino':'Lleva el trigo al molino.','Huye hasta la maceta':'Corre hasta la maceta.','Toca la E':'Toca la letra E.',
 'Exprímela en la jarra':'Exprime la naranja en la jarra.','Alimenta a la vaca':'Dale hierba a la vaca.','Toma la llave de flecha':'Toma la llave con la flecha.',
 'Rescata al otro':'Libera el otro globo.','Suelta el otro':'Libera el otro globo.','Salta el otro':'Salta el otro tronco.','vecina|Salta el otro':'Salta el otro arroyo.','Salta al segundo':'Salta al segundo farol.','Salta al tercero':'Salta al tercer farol.','Ajusta el cinturón':'Ponte el cinturón.',
 'Nos levantamos. Activa el verde':'Nos levantamos. Toca el verde.','Camina al atardecer':'Camina hacia el atardecer.','Dale pan':'Dale pan al enfermo.','Entrega en la clínica':'Lleva la venda a la clínica.','Corre al sol':'Corre hacia el sol.','Lanza al carro':'Lanza las mantas al carro.','Alcanza la bandera':'Llega a la bandera.',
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
export const chapters:Record<number,{es:string,art:string[]}>={
 0:{es:'Escapa por los tejados hasta el pozo.',art:['🏃','🏠','🕳️']},
 2:{es:'El mercado está en llamas. Apaga el fuego y escapa con la llave.',art:['🔥','💧','🗝️']},
 19:{es:'Apolión cierra el paso. Rompe sus tres sellos.',art:['🐉','🔥','❄️','🌪️']}
}
/** Doors inside a level: why the picture changes. */
export const passages:Record<string,[string,string]>={cellar:['Se abrió el suelo.',''],mirror:['Entras en el mundo del espejo.','Sales del mundo del espejo.'],tunnel:['Bajas por el pozo.','Sales del pozo.']}
export const coachTalk={won:'¡Lo lograste! Sigue el camino.',secret:'Una sala secreta.',again:'Vuelve a intentarlo.',portal:'Un portal de luz. Escucha la palabra y entra por su puerta.'}
export const chapter=(id:number)=>{const es=journeyGuide[id][1]+'. '+journeyGuide[id][2];return chapters[id]??{es:coachFixed[es]??es,art:['⭐']}}

const coachGrips:[RegExp,string][]=[
 [/lanza|al blanco/i,'🎯'],[/agua|cubo|apaga|riega/i,'💧'],[/gira|caja verde/i,'🌀'],[/deslíza|agách/i,'⏬'],[/hierro|losa|rompe/i,'💥'],[/enciende|luz/i,'💡'],[/llave|abre|arco/i,'🔑'],[/empuja/i,'💪'],[/cava/i,'⛏️'],[/cura|venda/i,'🩹'],
 [/di |saluda|adiós|reta/i,'👋'],[/compra|vende|elige/i,'🪙'],[/monta/i,'🐴'],[/palanca|tira/i,'🕹️'],[/pan\b/i,'🍞']
]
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
  return {es:'',press,grip:'✋'}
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
 return {es,press:[...new Set(press)],grip:gripFor(es)}
}

// ---- small signs inside the scenes -----------------------------------------------------------------
const coachSigns:[RegExp,string][]=[
 [/(\d+)\s*\/\s*3 sellos/i,'💥 $1/3'],[/Cura (\d+%)/i,'🩹 $1'],[/\d+ de premio/i,''],[/(\d+) monedas?/gi,'🪙 $1'],[/Huevos devueltos/i,'🥚'],[/fuego en|^fuego (?=\d)/i,'🔥 '],[/Guardia en/i,'💂 '],[/Sombra en/i,'👻 '],[/Corre →/i,'→'],[/Fragmento de luz/i,'💎'],
 [/Manzana/i,'🍎'],[/Pista/i,'💡'],[/Vida|Corazón/i,'❤️'],[/Escudo/i,'🛡️'],[/Rojo · (?=\d)/i,'🟥 '],[/¡EXPLOTA!/i,'💣'],[/¡Corre! ·|¡Salta! · (?=\d)/i,'🏁'],[/(\d+) m$/,'$1'],[/(\d) s\b/g,'$1'],
 [/^¡Salta!$|^Salta$/,'⬆️'],[/Acción|^¡Ahora!/,'✋'],[/^VERDE$|^Pasa$/,'🟢'],[/^ROJO$|^Espera$/,'🔴'],[/^Mantén$/,'✋'],[/^Centro$/,'⏺️']
]
/** A sign becomes a picture and numbers; words stay only when they can be heard. '' = draw nothing. */
export function sign(text:string,heard:(es:string)=>boolean){
 if(!/\p{L}/u.test(text)||heard(text))return text
 let t=text
 for(const [r,to] of coachSigns)t=t.replace(r,to)
 if(/^[^\d+−-]*\+\d+\s*$/.test(t)&&!/\p{Extended_Pictographic}/u.test(t))t='🪙 '+t
 t=t.replace(/[\p{L}¡!¿?.]+(\s+de)?/gu,' ').replace(/(\s*·\s*)+/g,'  ').replace(/\s{3,}/g,'  ').trim()
 return /\p{Extended_Pictographic}|→|[+−-]\d/u.test(t)?t:''
}
/** Every line of the coach for the connected paths: the app records them all. */
export function coachLines(ids:number[],calls:Record<number,string[][]>,tips:Record<number,string[]>){
 const all=new Set<string>([...Object.values(coachTalk)])
 for(const id of ids){all.add(chapter(id).es);for(const row of calls[id]??[])for(const c of row)all.add(cue(c).es);for(const t of tips[id]??[])all.add(cue(t).es)}
 for(const pair of Object.values(passages))for(const l of pair)if(l)all.add(l)
 return [...all].filter(Boolean).sort()
}
