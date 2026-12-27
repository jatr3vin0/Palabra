import {depthPath} from '../depth-script.ts'
export const beulah=depthPath(37,'Los Jardines de Beulah','El Cenador del Perezoso','La Última Jornada',['La primera flor','El huerto alto','Las terrazas giratorias','Los puentes vivos','La curva del río'],`
la paradoja|La paradoja está escrita en dos hojas. Envía la que tiene el sello del jardín.|Busca la hoja marcada.|8:1.6:sealed:press:paper 8:-1.6:paper:miss 15:0:flower:press:splash 23:-1.6:dove:deliver
de repente|De repente sonó la alarma. Salta bajo la campana para responder al jardinero.|Toca la campana sobre el arco.|9:-1.6:bell:jump:ring:1.5 9:1.6:drum:miss 19:1.6:neighbor
el vicio|Escapa del vicio que te persigue y salta la carga para llegar a las flores.|No pares a recoger el tesoro.|7:1.6:snake:touch:pursuit 7:-1.6:chest:miss 15:0:crate:jump 23:-1.6:flower:touch:free
la perseverancia|Demuestra la perseverancia encadenando dos saltos de resorte sobre el estanque.|Salta en el centro del resorte.|8:-1.6:spring:jump:bounce 17:0:spring:jump:bounce 24:1.6:flag
en vano|No empujes en vano. Guía la estatua hasta la placa central del puente.|No dejes la estatua antes del botón.|8:0:statue:press:shove 19:0:pad:pushEnd
a solas|Pasa un rato a solas en el huerto. Descansa bajo el árbol hasta el atardecer.|Evita el banco ocupado.|8:1.6:pine:press:rest 8:-1.6:child:miss 20:0:sunset
el sendero|Sigue el sendero de piedra y salta al huerto por la flor alta.|La madera resbala.|8:-1.6:stone:jump 8:1.6:log:miss 16:0:flower:jump:bounce 23:1.6:apple
el cántico|Reproduce el cántico. Toca con la cabeza las campanas a ambos lados del coro.|Escucha el orden de las dos notas.|9:1.6:bell:jump:ring:1.4 20:-1.6:bell:jump:ring:1.4
la profecía|La profecía está grabada en la piedra. Guía la luz al farol para leerla.|Sigue al insecto amarillo.|8:-1.6:firefly:press:torch 8:1.6:butterfly:miss 15:0:darkLamp:press:torch 23:1.6:stone
matizar|Para matizar la respuesta añade una nota al margen y sella el documento.|Recoge la hoja primero.|8:1.6:paper:press:paper 8:-1.6:map:miss 15:0:ink:press 23:-1.6:stamp:deliver
desistir|No vas a desistir. Espera al verde antes de cruzar la terraza.|La señal cambia al terminar la cuenta.|8:-1.6:signal:green 17:0:bridge 23:1.5:flag
el abismo|Cruza el abismo por las piedras de la terraza alta.|Salta por la piedra y no el tronco.|8:1.6:rock:jump 8:-1.6:log:miss 16:0:stone:jump 23:-1.6:island:jump
ponderar|Hay que ponderar la carga. Empuja el bloque de peso hasta la balanza.|Conserva el centro hasta llegar.|8:0:crate:press:shove 19:0:pad:pushEnd
enaltecer|Para enaltecer al rey alza el estandarte sobre la escalera.|Busca la corona del rey.|8:-1.6:crown:press 8:1.6:hat:miss 15:0:steps:jump:lift 23:1.6:flag
cavilar|Antes de cavilar más entrega la carta al mensajero de plumas blancas.|El cuervo lleva otras noticias.|8:1.6:mail:press:mail 20:-1.6:dove:deliver 20:1.6:crow:miss
pregonar|Para pregonar la llegada salta bajo la campana y activa la señal del puente.|El tambor está roto.|9:-1.6:bell:jump:ring:1.4 9:1.6:drum:miss 19:1.6:signal:press
la sensatez|Demuestra la sensatez de esperar en la sombra hasta que baje el sol.|Elige el banco de la izquierda.|9:-1.6:chair:press:rest 9:1.6:spring:miss 20:0:sunset
la soberbia|La soberbia te persigue. Salta sobre el carro y cruza al otro jardín.|No te detengas en el puente.|8:1.6:maul:touch:pursuit 15:0:wagon:jump 23:-1.6:arch:door:free
la rectitud|Sigue la rectitud del poste vertical. Salta para subir por la cuerda al banderín.|Usa la cuerda que sube recta.|8:0:chain:jump:wind 8:1.6:slope:miss 19:-1.6:flag
el sosiego|Recobra el sosiego. Frena en el banco y cruza solo con el verde.|No te adelantes a la señal.|8:1.6:chair:press:rest 17:0:signal:green 24:-1.6:flower:press:splash
la codicia|Evita la codicia. Toma cinco monedas con el imán y deja el resto en la caja.|Escoge el imán en lugar del saco.|8:-1.6:magnet:press:magnet 8:1.6:sack:miss 16:0:coin:touch:five 23:1.6:chest:press
lista|Guía la luz al farol para leer la lista de viajeros.|Busca el papel junto a la lámpara.|8:1.6:firefly:press:torch 15:0:lamp:press:torch 23:-1.6:paper 23:1.6:map:miss
revista|Recupera la revista de la mesa. Pon el sello en la portada y deposítala en el buzón.|Busca la publicación encuadernada.|8:-1.6:book:press:book 8:1.6:paper:miss 15:0:stamp:press 23:1.6:slot:deliver
mono|Llama al mono con fruta y rebota sobre su espalda hasta el mirador.|El conejo no trepa.|7:1.6:apple:press:apple 15:0:monkey:jump:bounce 15:1.6:rabbit:miss 23:-1.6:scope
`,[[6,16,0,'capGem'],[8,15,0,'bayGem'],[23,15,0,'capGem']])
