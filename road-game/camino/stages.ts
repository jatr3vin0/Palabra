import {awardHeartPrize} from './heart-prizes.ts'
import {relayAct} from './relay.ts'
import {lockAct} from './locks.ts'
import {bloomAct} from './bloom.ts'
import {elasticAct} from './elastic.ts'
import {dreamAct} from './dream.ts'
import {flatterAct} from './flatter.ts'
import {mirrorsAct} from './mirrors.ts'
import {hourAct} from './hour.ts'
import {flockAct} from './flock.ts'
import {promiseAct} from './promise-act.ts'
import {rushAct} from './rush.ts'
import {glowAct} from './glow.ts'
import {brineAct} from './brine.ts'
import {silverAct} from './silver.ts'
import {windowsAct} from './windows.ts'
import {verdictAct} from './verdict.ts'
import {paradeAct} from './parade.ts'
import {supperAct} from './supper.ts'
import {cavernAct} from './cavern-act.ts'
import {nightAct} from './night.ts'
import {sealsAct} from './seals.ts'
import {clinicAct} from './clinic.ts'
import {chainAct} from './chain-act.ts'
import {maulAct} from './maul-act.ts'
import {timberAct} from './timber.ts'
import {spiralAct} from './spiral.ts'
import {slumberAct} from './slumber.ts'
import {graceAct} from './grace.ts'
import {parapetAct} from './parapet.ts'
import {axleAct} from './axle.ts'
import {bathAct} from './bath-act.ts'
import {forgeAct} from './forge-act.ts'
import {twinsAct} from './twins-act.ts'
import {dustAct} from './dust-act.ts'
import {houseAct} from './house-act.ts'
import {paintScene} from './scene.ts'
import {hedgeRun,paintHedge} from './hedge.ts'
import {ascent,paintAscent} from './sinai-ascent.ts'
import {village,paintVillage} from './village.ts'
import {pilgrimage,paintRoad} from './pilgrimage.ts'
export type JourneyControls={step:(dt:number,x:number,held:boolean)=>void,jump:()=>void,down:()=>void,readonly tip:string,s:unknown}
function stage<T extends JourneyControls>(create:(m:any,e:(kind:string,data?:any)=>void,f:()=>void)=>T,render:(c:CanvasRenderingContext2D,g:T,m:any,w:number,h:number)=>void){
 return (main:any,emit:(kind:string,data?:any)=>void,finish:()=>void)=>{
  const before=Math.floor(main.coins/30)
  const level=create(main,emit,()=>{
   const gained=Math.max(0,Math.floor(main.coins/30)-before)
   if(gained){main.lives+=gained;emit('speak','Treinta monedas. ¡Una vida más!')}
   finish()
  })
  const advance=level.step.bind(level)
  let best=0
  level.step=(dt,x,held)=>{
   if(!main.done)advance(dt,x,held)
   if(main.done||main.level===undefined)return
   const meter=challengeMeter(main.level,level)
   if(meter.value<=best)return
   const targets=main.level===18||main.level===26||main.level===29?[]:[1,Math.max(2,Math.ceil(meter.total*.67))]
   for(const [point,value] of targets.entries()){
    if(best<value&&meter.value>=value)awardHeartPrize(main,'challenge',point,meter.name,emit)
   }
   best=meter.value
   if(main.engaged||main.observing)emit('milestone',meter)
  }
  return Object.assign(level,{renderStage:(ctx:CanvasRenderingContext2D,w:number,h:number)=>render(ctx,level,main,w,h)})
 }
}
export const pursuits:[string,number][]=[
 ['Sábanas rojas',2],
 ['Patos alimentados',2],
 ['Horno y fuego',2],
 ['Cornisas',6],
 ['Notas correctas',3],
 ['Cartas atrapadas',3],
 ['Letras de SAL',3],
 ['Paciencia',5],
 ['Cifras del horno',3],
 ['Gotas de lluvia',3],
 ['Giros del eje',3],
 ['Refugios',3],
 ['Luces de la cruz',5],
 ['Altura de polea',3],
 ['Vías del tren',5],
 ['Tramos del salto',3],
 ['Tirones',3],
 ['Leones superados',2],
 ['Llave y campana',2],
 ['Sellos rotos',3],
 ['Agarres',4],
 ['Puertas de piedra',2],
 ['Platos servidos',3],
 ['Pasos del desfile',5],
 ['Testigos libres',2],
 ['Curación',4],
 ['Tramos de plata',5],
 ['Altura de sal',6],
 ['Letras de LUZ',3],
 ['Tramos a salvo',4],
 ['Guardias distraídos',4],
 ['Corderos',4],
 ['Relojes cruzados',2],
 ['Destellos',3],
 ['Regalos evitados',3],
 ['Hierbas',3],
 ['Rebotes seguidos',3],
 ['Flores abiertas',4],
 ['Compuertas',3],
 ['Sellos del rey',5],
]
export function challengeMeter(id:number,level:any){
 const s=level.s
 const [name,total]=pursuits[id]
 let amount:number
 switch(id){
  case 0:amount=level.objects.filter((o:any)=>o.k==='line'&&o.label==='rojo'&&o.used).length;break
  case 1:amount=level.objects.filter((o:any)=>o.k==='duck'&&o.used).length;break
  case 2:amount=+s.gate+Number(!s.fire.length);break
  case 3:amount=s.ledge;break
  case 4:amount=s.notes;break
  default:amount=level.measure()
 }
 return {name,total,value:Math.max(0,Math.min(total,Math.floor(amount+1e-6)))}
}
export const stages=[
 stage(pilgrimage,paintRoad),
 stage(pilgrimage,paintRoad),
 stage(village,paintVillage),
 stage(ascent,paintAscent),
 stage(hedgeRun,paintHedge),
 stage(houseAct,paintScene),
 stage(dustAct,paintScene),
 stage(twinsAct,paintScene),
 stage(forgeAct,paintScene),
 stage(bathAct,paintScene),
 stage(axleAct,paintScene),
 stage(parapetAct,paintScene),
 stage(graceAct,paintScene),
 stage(slumberAct,paintScene),
 stage(spiralAct,paintScene),
 stage(timberAct,paintScene),
 stage(maulAct,paintScene),
 stage(chainAct,paintScene),
 stage(clinicAct,paintScene),
 stage(sealsAct,paintScene),
 stage(nightAct,paintScene),
 stage(cavernAct,paintScene),
 stage(supperAct,paintScene),
 stage(paradeAct,paintScene),
 stage(verdictAct,paintScene),
 stage(windowsAct,paintScene),
 stage(silverAct,paintScene),
 stage(brineAct,paintScene),
 stage(glowAct,paintScene),
 stage(rushAct,paintScene),
 stage(promiseAct,paintScene),
 stage(flockAct,paintScene),
 stage(hourAct,paintScene),
 stage(mirrorsAct,paintScene),
 stage(flatterAct,paintScene),
 stage(dreamAct,paintScene),
 stage(elasticAct,paintScene),
 stage(bloomAct,paintScene),
 stage(lockAct,paintScene),
 stage(relayAct,paintScene)]

export const journeyGuide=[
 [
  "rojo",
  "La huida por los tejados",
  "Gira, salta sobre el caparazón y abre el pozo con una caída fuerte."
 ],
 [
  "pan",
  "La corriente del pantano",
  "Inclina la balsa, alimenta a los patos y cruza antes de 36 segundos."
 ],
 [
  "fuego",
  "El mercado en llamas",
  "Lanza el barril, apaga las llamas y escapa con la llave."
 ],
 [
  "plato",
  "El ascenso de la sopa",
  "Protege la sopa hasta la cima y acierta en el carro en movimiento."
 ],
 [
  "el violín",
  "El seto del violín",
  "Elige lucha o salto, deja la carga y repite la melodía."
 ],
 [
  "la celda",
  "Las seis salas",
  "Activa el ascensor, rescata al músico y atrapa las cartas."
 ],
 [
  "la vela",
  "La llama entre el polvo",
  "Despeja el polvo, camina con la vela y escapa del humo."
 ],
 [
  "el cuadro",
  "El cuadro de los dos cuartos",
  "Cambia de tamaño, vence al gigante y endereza el cuadro."
 ],
 [
  "dieciocho",
  "El horno de las tres cifras",
  "Lleva hielo, abre la válvula y salta a los números que escuches."
 ],
 [
  "llueve",
  "El estanque de la lluvia",
  "Nada contra la corriente y recoge tres gotas sin perder el aire."
 ],
 [
  "limpio",
  "El taller del rastrillo",
  "Limpia el eje y regula la presión de la máquina."
 ],
 [
  "diecisiete",
  "Los rodillos de la muralla",
  "Desvía los rodillos y cruza el muro antes del derrumbe."
 ],
 [
  "espera",
  "El peso y la gracia",
  "Resiste el viento ante la Cruz. Descubre hasta dónde puedes saltar sin la carga."
 ],
 [
  "arriba",
  "El sueño de los tres",
  "Muévete en silencio. Usa la polea y suéltate en el aire."
 ],
 [
  "saltar",
  "La espiral del risco",
  "Escala las paredes y cambia de vía en el tren."
 ],
 [
  "cruza",
  "Los tablones del cenador",
  "Busca el camino alto y guarda impulso para el último salto."
 ],
 [
  "escuchar",
  "Las campanas de Maul",
  "Distrae al gigante con las campanas para soltar el pestillo."
 ],
 [
  "pie",
  "El rescate entre leones",
  "Enreda las cadenas y pon a salvo al viajero herido."
 ],
 [
  "corazón",
  "El corazón del palacio",
  "Protege el corazón hasta que abra el dispensario."
 ],
 [
  "pierna",
  "Los sellos de Apolión",
  "Cura la pierna y rompe los tres sellos durante las pausas de Apolión."
 ],
 [
  "paciente",
  "La carrera de las sombras",
  "Mantén cerca al viajero y escapa del agua trepando con ambas manos."
 ],
 [
  "lanzó",
  "La caverna de las piedras",
  "Prueba el alcance de cada piedra. Mantén la placa hundida para salir."
 ],
 [
  "gol",
  "La hora de la cena",
  "Alcanza la cocina y sirve los pedidos antes del cierre."
 ],
 [
  "lanza",
  "El desfile de la feria",
  "Recupera la bolsa y acierta en el aro pese al empuje de la gente."
 ],
 [
  "honesto",
  "El peso del testimonio",
  "Escolta al testigo, rescata a sus amigos y resiste el juicio."
 ],
 [
  "curar",
  "El tejado del vecino",
  "Lleva la medicina en silencio y cruza el tendedero."
 ],
 [
  "el futuro",
  "Los rieles de Demas",
  "Bombea la palanca en las rectas. Decide cuánta plata merece la pena cargar."
 ],
 [
  "la fuerza",
  "La fuerza sobre la sal",
  "Calcula el frenado y detén el bloque sobre la placa."
 ],
 [
  "letra",
  "La luz del huerto",
  "Recoge L, U y Z sobre las hojas y protege la luciérnaga."
 ],
 [
  "la tormenta",
  "A la carrera bajo la tormenta",
  "Elige el atajo o el camino largo y escapa con el viajero."
 ],
 [
  "romper",
  "La llave de la promesa",
  "Controla la desesperación. Engaña a los guardias y empuja el muro."
 ],
 [
  "el empleo",
  "El último cordero",
  "Guía al rebaño, ahuyenta al lobo y vuelve por el cordero."
 ],
 [
  "la eternidad",
  "La carrera del reloj",
  "Usa arena para frenar la caída y salta desde el minutero."
 ],
 [
  "la libertad",
  "La salida de las tumbas",
  "Gira el espejo y confía en el prisionero para abrir la salida."
 ],
 [
  "regresar",
  "Las huellas del adulador",
  "Sigue las huellas, controla el cable y rechaza los regalos."
 ],
 [
  "oprimir",
  "Bajo la tierra encantada",
  "Cava bajo la caja y mantente despierto entre los enjambres."
 ],
 [
  "la cumbre",
  "El repique de la cumbre",
  "Encadena tres rebotes y toca la campana en el aire."
 ],
 [
  "el sosiego",
  "La terraza viva",
  "Riega los brotes, guía a la abeja y cruza con luz verde."
 ],
 [
  "terminar",
  "Las tres llaves del río",
  "Reconoce las formas, tira de la cuerda y eleva la esclusa."
 ],
 [
  "mensaje",
  "Los cinco sellos del mensaje",
  "Protege el mensaje hasta la puerta de oro y entrégalo al rey."
 ]
]
