import {depthPath} from '../depth-script.ts'
export const crossing=depthPath(38,'El Río de la Muerte','Los Jardines de Beulah','La Última Jornada',['Los tres muelles','La primera isla','Las balsas cruzadas','El agua honda','La orilla iluminada'],`
terminar|Para terminar el embarcadero lleva la llave cuadrada al cierre alto del muelle.|Elige la llave cuadrada y sube el escalón.|8:1.6:squareKey:press:squareKey 8:-1.6:arrowKey:miss 15:0:azureRope:press:ride 23:-1.6:lock:deliver
la prudencia|Practica la prudencia. Espera en el muelle de la palmera hasta el ocaso.|Busca la palmera y no el pino.|8:-1.6:palm:press:rest 8:1.6:pine:miss 21:0:sunset
enviar|Para enviar noticias a la otra orilla lleva la carta a la paloma del tercer muelle.|El cuervo no cruza el río.|8:1.6:mail:press:mail 19:-1.6:dove:deliver 19:1.6:crow:miss
tener paciencia|Hay que tener paciencia. Espera al verde para embarcar en la balsa.|Elige la balsa de madera.|9:-1.6:signal:green 18:1.6:raft:press:ride 18:-1.6:crate:miss
mover|Para mover la compuerta empuja la caja hasta el botón del centro.|No dejes la caja en la orilla.|8:0:crate:press:shove 19:0:pad:pushEnd
morir|Evita que la luz llegue a morir. Huye de la ola y salta hasta el farol.|Busca el fuego sobre la roca.|7:1.6:storm:touch:pursuit 14:0:stone:jump 23:-1.6:lamp:press:free
minuto|Tómate un minuto de descanso. Frena junto al reloj y espera la puesta del sol.|Busca el reloj sobre la roca.|9:-1.6:clock:press:rest 9:1.6:bell:miss 22:0:sunset
la renuncia|Tras la renuncia al tesoro libera los dos globos que sostienen a tus amigos.|Deja el cofre y ayuda al primero.|8:1.6:balloon:press:free 8:-1.6:chest:miss 20:-1.6:balloon:press:free
hacer caso|Debes hacer caso al guía. Sube por la cuerda azul hasta el arco azul.|Usa la cuerda occidental.|8:-1.6:chain:jump:wind 8:1.6:scarletRope:miss 19:0:azureRope:press:ride
la aflicción|Alivia la aflicción del enfermo. Lleva el frasco por las piedras hasta la clínica.|No confundas la medicina con el aceite.|8:1.6:medicine:press:medicine 8:-1.6:oil:miss 15:0:rock:jump 23:-1.6:hospital:deliver
el salmo|Guía la luciérnaga al farol de la isla y abre el libro del salmo.|La mariposa no alumbra la página.|8:-1.6:firefly:press:torch 8:1.6:butterfly:miss 16:0:lamp:press:torch 23:1.6:book
esclarecer|Para esclarecer la ruta enciende la lámpara y sube por el peldaño oculto.|La lámpara está en la derecha.|8:1.6:lamp:press:torch 8:-1.6:moon:miss 18:0:steps:jump:lift
sopesar|Hay que sopesar la carga. Desliza la pesa al centro de la balsa hasta hundir la placa.|Mantén el bloque frente a ti.|8:0:statue:press:shove 20:0:pad:pushEnd
crear|Para crear un paso vivo planta una semilla y rebota en la flor flotante.|Planta en el barro y no en la roca.|7:-1.6:seed:press:seed 14:0:mud:deliver 14:1.6:rock:miss 22:1.6:flower:jump:bounce
persistir|Debes persistir. Salta del resorte al segundo islote y toca la señal.|Usa el impulso del resorte.|8:1.6:spring:jump:bounce 8:-1.6:stump:miss 18:0:island 24:-1.6:sign:press
ahondar|Para ahondar el canal recoge la piedra y lánzala contra la barrera de ramas.|Lanza desde la marca del canal.|8:-1.6:stone:press:stone 8:1.6:leaves:miss 19:0:branch:toss:drain
la mesura|Practica la mesura al cruzar. Detente ante la luz roja y sigue en verde hacia la roca grande.|Espera en la balsa ancha.|8:1.6:raft:press:rest 16:0:signal:green 24:-1.6:rock
la mansedumbre|Demuestra la mansedumbre al ayudar al pasajero herido. Mantén la venda sobre su brazo.|Busca el vendaje limpio.|8:-1.6:bandage:press:bandage 8:1.6:linen:miss 19:1.6:injured:heal
siglo|La espera parece un siglo. Descansa a la sombra del árbol hasta el atardecer.|La balsa del centro no tiene sombra.|9:1.6:pine:press:rest 9:-1.6:raft:miss 21:0:sunset
el desasosiego|Escapa del desasosiego de la tormenta. Salta desde la roca firme y llega a tierra.|Alcanza la roca antes de saltar.|7:-1.6:storm:touch:pursuit 15:0:rock:jump 23:1.6:sand:touch:free
la avaricia|Evita la avaricia. Reúne cinco monedas con el imán y dónalas al peregrino.|No abras el cofre.|8:1.6:magnet:press:magnet 8:-1.6:chest:miss 15:0:coin:touch:five 23:-1.6:neighbor:press
página|Recupera la página perdida, salta a la repisa y sella el libro en la torre.|Usa la hoja de papel.|8:-1.6:paper:press:paper 8:1.6:leaves:miss 15:0:stone:jump 23:1.6:stamp:deliver
noticia|Envía la noticia de tu llegada con la paloma y enciende el farol de la orilla.|Elige la paloma blanca.|8:1.6:mail:press:mail 17:0:dove:deliver 17:-1.6:crow:miss 24:-1.6:lamp:press:torch
`,[[8,19,0,'bayGem'],[14,24,-1.6,'bayGem'],[21,15,0,'capGem']])
