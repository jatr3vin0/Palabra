import {depthPath} from '../depth-script.ts'
export const ravine=depthPath(34,'La Encrucijada del Adulador','Las Tumbas del Monte Cautela','El Castillo y los Montes',['Dos sendas','La trampa','El tabique','Las imágenes','El puente estrecho'],`
rechazar|Para rechazar la oferta devuelve la carta con el ave blanca.|No aceptes las monedas.|8:1.6:mail:press:mail 8:-1.6:coin:miss 15:0:net:jump 23:-1.6:dove:deliver
la conclusión|La conclusión aparece bajo la luz. Guía la luciérnaga hasta el libro.|Busca el insecto luminoso.|8:-1.6:firefly:press:torch 8:1.6:bee:miss 16:0:lamp:press:torch 23:1.6:book
la conciencia|Escucha la conciencia. Recupera el mensaje perdido y séllalo en la torre.|La nota no está en la bolsa.|8:1.6:paper:press:paper 8:-1.6:bag:miss 15:0:stamp:press 23:-1.6:castle:deliver
museo|Entra por el salón de cuadros del museo y salta para alcanzar la estrella del arco.|La escuela tiene un pizarrón.|8:-1.6:picture 8:1.6:board:miss 15:0:door:door 22:1.6:star:jump:treasure
la guerra|Cruza el campo de la guerra con el escudo alzado hasta la puerta de la paz.|Usa el escudo y no la corona.|8:1.6:shield:press:aura 8:-1.6:crown:miss 16:0:thorn:shield 24:-1.6:dove
la sabiduría|Busca la sabiduría en el libro y envía el consejo con el mensajero.|Escoge el libro antes de entregar el papel.|8:-1.6:book:press:paper 8:1.6:coin:miss 21:1.6:dove:deliver
preguntar|Para preguntar por el camino llama al guía con la luz del farol.|Sigue la luciérnaga por la vía de madera.|8:1.6:firefly:press:torch 15:0:lamp:press:torch 23:-1.6:neighbor
la esclavitud|Libera al viajero de la esclavitud. Toma la llave grande y abre el cierre alto.|La llave cuadrada no sirve.|8:-1.6:bigKey:press:bigKey 8:1.6:squareKey:miss 15:0:stairs:jump 23:1.6:lock:deliver:free
palacio|Busca el palacio detrás de la red. Entra en el arco y salta a la estrella.|La cabaña es la otra entrada.|8:1.6:castle:door 8:-1.6:house:miss 18:0:star:jump:coins
oro|Atrapa cinco monedas de oro con el imán antes de pasar la red.|No recojas el cristal de plata.|8:-1.6:magnet:press:magnet 8:1.6:crystal:miss 19:1.6:coin:touch:five
la misericordia|Practica la misericordia. Rescata al primer viajero y cruza para liberar al segundo.|Rebota sobre la división.|7:1.5:balloon:press:free 14:0:spring:jump:bounce 22:-1.5:balloon:press:free
la gratitud|Expresa la gratitud siguiendo los dos saltos del niño sobre la cuerda.|Salta después del niño.|7:-1.6:child 15:0:net:jump 22:1.6:net:jump
el juez|El juez sostiene la palanca. Corre hasta el botón con la balanza.|Busca la placa junto a la estatua.|8:1.6:guard:press:dash 18:0:statue:dash 18:-1.6:chest:miss
edificio|Entra en el edificio de ladrillo y activa la estrella de salida.|El techo de madera es falso.|8:-1.6:brick 8:1.6:boards:miss 15:0:door:door 23:1.6:star:jump:coins
defender|Para defender a tu compañero toma la luz y cruza las espinas hasta él.|Elige el farol encendido.|8:1.6:lamp:press:aura 8:-1.6:darkLamp:miss 16:0:thorn:shield 23:-1.6:child
trabajar|Ponte a trabajar en el puente. Empuja la piedra central al interruptor.|Sigue el centro hasta la placa.|8:0:rock:press:shove 20:0:pad:pushEnd
el consuelo|Lleva el consuelo de la cobija al enfermo que espera en la clínica.|Sube el peldaño junto a la señal.|8:-1.6:linen:press:linen 8:1.6:paper:miss 16:0:stairs:jump 23:1.6:hospital:deliver
reconciliar|Para reconciliar a los viajeros cura primero al herido. Evita el espejo.|Sigue el dibujo del vendaje.|8:1.6:bandage:press:bandage 8:-1.6:mirror:miss 19:-1.6:injured:heal
la angustia|Deja atrás la angustia. Huye del gigante y salta la carga del puente.|No te detengas junto al saco.|8:-1.6:maul:touch:pursuit 15:0:sack:jump 23:1.6:flag:touch:free
no obstante|El mapa está roto. No obstante queda una nota. Recógela y séllala.|Escoge la hoja sin romper.|8:1.6:paper:press:paper 8:-1.6:map:miss 16:0:stamp:press 23:-1.6:castle:deliver
regresar|Para regresar sigue la señal norte y sube por el cable de la derecha.|El sur lleva otra vez a la red.|8:1.6:north 8:-1.6:south:miss 16:1.6:net:jump:wind 23:0:arch
dado que|Dado que el puente se cierra, entrega la carta a la paloma antes de la curva.|No uses al cuervo.|8:-1.6:mail:press:mail 19:1.6:dove:deliver 19:-1.6:crow:miss
ahora bien|Ahora bien, falta luz. Guía la luciérnaga hasta el último farol del puente.|La mariposa busca flores.|8:1.6:firefly:press:torch 8:-1.6:butterfly:miss 20:-1.6:darkLamp:press:torch
empezar|Para empezar la próxima jornada toca la campana alta y cruza la puerta.|Salta justo bajo la campana.|9:-1.6:bell:jump:ring:1.4 9:1.6:clock:miss 20:1.6:gate:door
`,[[3,22,1.6,'capGem'],[7,8,-1.6,'bayGem'],[20,16,1.6,'capGem']])
