import {depthPath} from '../depth-script.ts'
export const fair=depthPath(23,'La Feria de la Vanidad','La Posada de Gayo','De la Sombra a la Feria',['La calle ambulante','Los toldos','Carros y acróbatas','La galería de premios','El puesto tranquilo'],`
fiel|El perro fiel busca a sus amigos. Activa las estrellas bajo los dos globos.|Sigue al perro de la entrada.|7:-1.5:dog 7:1.5:cat:miss 14:0:balloon:press:free 23:1.4:balloon:press:free
llegó|Llegó el correo. Sube al poste y recoge la carta de la cuerda.|Elige el buzón y no la tienda.|8:1.6:slot 8:-1.6:shop:miss 16:0:chain:jump:wind 23:-1.5:mail:press
ayer|Ayer cerraron al atardecer. Busca la hoja de ayer y espera la puesta del sol.|Hoy es martes.|8:-1.5:@lunes 8:1.5:@martes:miss 16:0:pine:press:rest 24:1.6:sunset
habló|El pregonero habló de la campana roja. Hazla sonar con la cabeza.|Busca el color rojo antes de saltar.|8:1.5:redDye 8:-1.5:blueDye:miss 18:0:bell:jump:ring:1.4
cayó|El premio cayó en el estanque. Recupera la estrella saltando por las piedras.|La flor no es el premio.|8:-1.4:stone:jump 16:0:rock:jump 23:1.5:star:press:treasure 23:-1.5:flower:miss
por fin|Por fin se abre el paso. Cruza en verde y rebota al toldo.|Espera el verde antes del globo.|9:-1.6:signal:green 17:1.3:balloon:jump:bounce 24:1.5:shop
vas|Vas al puesto azul. Trepa por la cadena del puesto azul.|La cadena de la izquierda lleva abajo.|9:1.6:azureRope:jump:wind 9:-1.6:scarletRope:miss 19:1.5:blueDye
tarde|Pasa la tarde bajo el toldo de rayas y espera hasta el ocaso.|El mostrador al sol está cerrado.|8:1.5:shop:press:rest 8:-1.5:table:miss 21:0:sunset
gritó|El niño gritó dos veces. Repite su aviso con dos campanadas.|Busca al niño y salta dos veces.|7:-1.5:child 15:0:bell:jump:ring:1.4 23:1.5:bell:jump:ring:1.4
respondió|La niña respondió con una carta. Entrega el mensaje al ave blanca.|El cuervo lleva otro encargo.|9:-1.6:mail:press:mail 19:1.5:dove:deliver 19:-1.5:crow:miss
subió|El carro subió por los escalones. Pisa la placa y salta hasta la bandera.|Usa la placa verde.|7:1.5:greenTile:press 7:-1.5:redTile:miss 15:0:steps:jump:step 23:-1.5:flag
valle|Atraviesa el valle saltando las rocas hasta el arco bajo.|El tronco rueda cuesta abajo.|8:-1.5:rock:jump 8:1.5:log:miss 16:0:stone:jump 24:1.5:arch
lanza|Recoge la pelota. Desde la marca dorada, lanza la pelota por el aro.|Toca antes de pasar el aro.|8:1.4:ball:press:ball 8:-1.5:apple:miss 21:0:ring:toss:treasure
pescador|Ayuda al pescador. Llama al pez con el silbato y rebota hasta la red.|El pato no te impulsará.|8:-1.5:whistle:press 15:0:fish:jump:bounce 15:1.6:duck:miss 23:1.3:net
nariz|Al acróbata le sangra la nariz. Sube con una venda a la clínica.|El pañuelo está sucio.|8:1.5:bandage:press:bandage 8:-1.5:linen:miss 15:0:stairs:jump 23:-1.5:hospital:deliver
viajar|Para viajar por la galería llama al ascensor y rebota tres veces.|Toca cada plataforma de premio.|6:-1.5:bell:press:ride 12:0:spring:jump:pad 18:1.3:spring:jump:pad 24:0:spring:jump:pad
la estación|Entra en la estación del tren y salta por la estrella de salida.|La tienda de la izquierda es de ropa.|8:1.5:engine:door 8:-1.5:shirt:miss 15:0:gate 23:-1.5:star:jump:coins
volver|Para volver sigue el oeste y sube al cable de regreso.|El este lleva a los premios.|8:-1.5:west 8:1.5:east:miss 16:0:chain:jump:wind 23:1:lamp
el peligro|Evita el peligro. Despierta al monstruo y salta el cargamento hasta la salida.|No te detengas en las cajas.|7:1.6:dragon:touch:pursuit 15:0:crate:jump 23:-1.5:gate:door:free
despacio|Ve despacio junto a los puestos. Detente en rojo y cruza en verde.|Espera junto al banco.|8:-1.5:chair:press:rest 17:0:signal:green 24:1.5:flag
descansar|Elige la zona tranquila para descansar. Espera allí hasta que oscurezca.|Lejos del tambor está el banco.|9:1.5:chair:press:rest 9:-1.5:drum:miss 22:0:sunset
el corazón|El corazón del corredor late deprisa. Dale agua y mantén Acción para ayudarlo.|El café no lo tranquiliza.|8:-1.6:water:press:jug 8:1.6:coffee:miss 18:1.3:injured:heal
el ojo|Comparte pan con el viajero que lleva un parche en el ojo y luego con su hija.|Empieza en el puesto del pan.|8:1.6:bread:press:bread 8:-1.6:cake:miss 15:0:injured:deliver 22:-1.5:child:deliver
la espalda|El guía lleva la cuerda a la espalda. Ayúdalo a liberar los dos globos.|Recoge primero la cuerda.|7:-1.4:chain:press 15:0:balloon:press:free 23:1.5:balloon:press:free
`,[[5,17,1.3,'capGem'],[9,9,-1.6,'bayGem'],[15,24,0,'capGem'],[4,3,1.9,'heartShop']])
