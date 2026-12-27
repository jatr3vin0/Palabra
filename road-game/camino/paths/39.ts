import {scenePath} from '../side-script.ts'
export const city=scenePath(39,'La Ciudad Celestial','El Río de la Muerte','La Última Jornada',`
El pozo de marfil|87|4|3
3:58:3 20:82:6 20:84:9 9:61:12 6:48:15
38:0:lift:3 38:3:lift:6 38:6:lift:9 66:6:window 69:6:shard 12:12:window
el dilema|Resuelve el dilema del correo. Entrega la carta sellada a la paloma de la galería.|No elijas la hoja en blanco.|10:3:sealed:take 17:3:paper:wrong 19:3:king:echo 26:3:dove:bird
dar fruto|Para dar fruto planta la semilla junto al elevador. Rebota sobre la flor hasta el manzano.|Siembra en la tierra del balcón.|35:3:seed:take 42:3:soil:plant 51:6:flower:bounce 64:6:apple:take
el júbilo|Comparte el júbilo de la llegada. Haz sonar las dos campanas de marfil.|Salta debajo de cada una.|77:9:bell:bump 57:9:bell:bump
la parábola|Guía la luz al farol alto para leer la parábola del sembrador.|La luciérnaga ilumina el libro.|45:9:firefly:take 33:12:lamp:light 23:12:book:wait:1.2
discernir|Hay que discernir el mensaje real del reflejo. Recoge el papel y séllalo en la torre.|El espejo solo es una copia.|17:12:paper:take 11:12:mirror:wrong 32:15:stamp:stamp 44:15:slot:serve

La galería de la espera|155
4:38:3 36:83:6 62:88:9 80:107:6 111:151:3
23:0:chest 38:3:cage:6 66:6:cage:9 75:9:shard 120:0:mana
la insensatez|Escapa de la insensatez de correr sin mirar. Salta la carga y detente ante el elevador.|Cruza por encima de los sacos.|9:0:lion:chase 23:3:sack:land 35:3:chair:land
la templanza|Practica la templanza. Sube en la primera cabina y espera a la sombra hasta el ocaso.|Usa Acción cuando baje la cabina.|38:3:lift:cage:6 53:6:pine:wait:2 63:6:sunset:walk
el sacrificio|Sube en la segunda cabina. Haz el sacrificio de volver por los viajeros y libera ambos globos.|Activa las dos señales de rescate.|66:6:lift:cage:9 83:9:star:rescue 98:6:star:rescue
sin querer|Sin querer se cerró la galería. Lanza el saco contra la barrera antes de llegar al muro.|Deja espacio para lanzar el saco.|112:3:sack:take 127:3:cracked:throw
el peregrino|El peregrino te saluda con dos saltos. Imítalo y acompáñalo a la siguiente galería.|Busca al hombre del bastón.|138:3:neighbor:echo 149:3:arch:walk

La galería de los pasos|150
4:43:3 24:59:6 40:58:9:6 54:102:3 88:119:6 106:147:3
17:0:window 56:0:window 92:3:chest 131:0:pool
la senda|Sigue la senda de tres piedras y toca la palanca para extender la escalera.|Salta en orden desde la piedra clara.|9:3:stone:land 20:3:rock:land 31:6:stone:land 39:6:lever:timed
la gloria|Recoge la luz de la gloria en la escalera y atraviesa los espinos del corredor.|Si se cierra el paso vuelve a la palanca.|48:9:star:protect 64:3:thorn:guard
menoscabar|No dejes que el peso pueda menoscabar el puente. Empuja la carga hasta el soporte.|Empuja desde el lado de la lámpara.|72:3:crate:push:85 91:3:lever
fomentar|Para fomentar la vida en la galería planta una flor y rebota hacia la ventana.|Planta la semilla antes de saltar.|96:6:seed:take 103:6:soil:plant 113:6:flower:bounce 123:3:window:open
perseverar|Para perseverar vuelve a impulsarte sobre el estanque y aterriza en la piedra de salida.|Usa el resorte junto al agua.|128:3:spring:bounce 144:3:stone:land

La galería de la integridad|156
3:41:3 21:58:6 42:80:9 66:105:6 94:143:3 122:151:6
26:3:cage:6 45:6:cage:9 73:9:crest 84:0:chest 110:0:mana
inferir|Debes inferir el destino por el sello. Envía la carta de la corona a la paloma.|Elige la marca de la corona.|9:3:crown:take 16:3:ring:wrong 22:3:dove:bird 26:3:lift:cage:6
exhortar|Toca la campana para exhortar a los viajeros. Salta la onda y sube en la cabina.|La señal roja se acerca antes del salto.|33:6:bell:bump 39:6:pad:quake 45:6:lift:cage:9
la austeridad|Practica la austeridad. Guarda solo el pan y lanza la bolsa sobrante al carro.|Usa la franja dorada a la derecha del carro.|56:9:bread:take 75:9:bag:take 60:9:wagon:toss:66
la integridad|Demuestra la integridad de un mensajero. Entrega el botiquín completo en la clínica del último piso.|Usa el frasco sellado.|87:6:medicine:take 92:6:bottle:wrong 104:6:hospital:serve
la presunción|Escapa de la presunción. Salta sobre los cajones y llega al arco de la ciudad.|No te detengas delante de la carga.|112:3:dragon:chase 126:6:crate:land 141:6:stack:land 150:6:arch:walk

La puerta del rey|159
3:41:3 22:83:6 45:86:9 70:99:6 94:120:3
15:0:house 63:6:ladder:9 78:9:shard 100:0:lamp 130:0:castle
la generosidad|Celebra la generosidad repartiendo pan entre el niño y el guardián de la ciudad.|Da una porción a cada uno.|9:3:bread:take 21:3:child:serve 35:6:guard:serve 43:6:wave:bow
artículo|Ilumina el artículo del libro de la ciudad. Lleva la luciérnaga al farol y lee la página.|Busca la luz entre las columnas.|54:6:firefly:take 66:9:lamp:light 84:9:book:wait:1.2
mensaje|Sella el mensaje, entrégalo al rey y cruza a pie la puerta de luz.|Lleva el mensaje sellado al anfitrión.|92:6:paper:take 106:3:stamp:stamp 119:3:king:serve 133:0:gate:walk 155:0:sunrise:land
`)
