import {scenePath} from '../side-script.ts'
export const palace=scenePath(18,'El Palacio Hermoso','El Paso de los Leones Encadenados','El Palacio y los Gigantes',`
El balcón de compras|145
3:34:3 13:61:6 44:65:9 109:129:4 125:142:2
15:0:cage:6 28:6:shard 54:6:cage:9 102:0:chest
compro|Compro un imán. Atrapa cinco monedas y sube al primer piso.|La bolsa vacía no atrae metal.|6:0:magnet:take 11:0:bag:wrong 12:0:coin:harvest 15:0:lift:cage:6
ropa|Elige ropa de trabajo y cruza la ventana rota.|El vestido es delicado.|21:6:shirt:protect 16:3:dress:wrong 27:6:window:guard 34:6:chair:wait:.6
cerrar|Recoge la llave cuadrada para cerrar la puerta alta.|La flecha abre otra puerta.|41:6:squareKey:take 47:6:arrowKey:wrong 54:6:lift:cage:9 62:9:lock:serve
comprar|Baja para comprar el billete de tres monedas y viaja saltando barreras.|El billete de cinco es más caro.|68:0:#3:pay:3 73:0:#5:wrong 79:0:wagon:railRun:110
bajar|Para bajar al patio pasa de la roca alta a las piedras bajas.|Busca primero la piedra más alta.|120:4:rock:land 134:2:stone:land 142:0:flower:walk

Las torres gemelas|119
4:39:3 19:53:6 40:80:3 60:94:6 79:115:9 94:118:12 41:53:9
26:0:cage:6 45:9:shard 64:0:cage:6 108:9:cage:12
púrpura|Mezcla rojo y azul. Salta por los tres faroles para teñirlos de púrpura.|El amarillo cambia el color.|6:0:redDye:take 10:0:yellowDye:wrong 14:0:blueDye:mix 19:3:lamp:paint 24:3:lamp:paint 32:3:lamp:paint
pantalón|Usa el pantalón grueso para pasar las espinas del balcón.|El vestido se engancha.|37:3:pants:protect 44:3:dress:wrong 49:6:thorn:guard
esto|¿Qué es esto? Descubre la cadena bajo la tela y sube por ella.|La caja de metal está vacía.|60:0:linen:pull 54:0:crate:wrong 64:0:chain:climb:6 71:6:sign:walk
mirar|Enciende la lámpara para mirar detrás del tapiz y encontrar la escalera.|La ventana da al jardín.|79:6:lamp:light 85:6:linen:pull 92:9:hidden:open
se levanta|Al girar la rueda se levanta el último tramo. Sube hasta el estandarte.|El botón rojo lo baja.|99:9:gear 95:9:redTile:wrong 108:9:steps:climb:12 116:12:flag:land

El salón de vitrales|114
4:43:3 24:68:6 38:78:9 60:94:12:1 76:110:9 94:113:12
31:0:cage:6 57:6:cage:9 109:9:mana
primero|Primero abre la ventana. Después espera el ocaso bajo el árbol.|Empieza por el cristal azul.|8:3:window:open 13:3:door:wrong 22:3:pine:wait:2 31:6:sunset:walk
me visto|Me visto para el viento. Toma el abrigo y cruza la galería.|El sombrero puede volar.|41:6:coat:protect 46:6:hat:wrong 55:6:gust:guard
tenemos|Tenemos un regalo para el cochero. Lánzalo desde la marca al carro.|El baúl es demasiado pesado.|64:6:gift:take 59:6:chest:wrong 41:6:wagon:toss:47
abrir|Activa la ventana exterior y lleva la llave al cerrojo alto para abrir el balcón.|La llave tiene forma de flecha.|52:6:lever:shutter 60:9:arrowKey:take 70:12:lock:unlock 84:12:window:open
brazo|Levanta el brazo en cada estrella para liberar a los viajeros.|Busca las dos marcas bajo los globos.|91:9:star:rescue 104:12:star:rescue 111:12:wave:bow

La sala del tope|132
4:39:3 16:57:6 37:74:9 55:91:6 80:111:3 97:129:6
12:0:stopper 29:0:cage:6 61:6:cage:9 95:3:chest
corazón|Lleva el corazón al dispensario de arriba. Coloca el tope si quieres detener la cabina.|La clínica está en el sexto piso.|6:0:heart:take 29:0:lift:cage:6 38:6:hospital:healHeart
llamar|Salta bajo la campana para llamar a la enfermera.|El reloj no llama a nadie.|46:6:bell:bump 40:6:clock:wrong 57:9:mother:walk
te duele|¿Te duele la rodilla? Recoge la venda y mantén Acción junto al herido.|Sujeta la venda un instante más.|66:9:bandage:take 77:6:injured:pull:1.1
abuela|Lleva el bastón a la abuela y salta dos veces a su lado.|La niña no usa bastón.|85:6:stick:take 92:3:girl:wrong 102:3:grandma:echo
respuesta|Sella la respuesta y entrégasela a la paloma del balcón.|El libro se queda en casa.|109:3:paper:take 116:6:stamp:stamp 125:6:dove:bird

Las fuentes altas|139
4:34:3 17:49:6 32:55:9 96:124:3 109:134:6 121:136:9
43:9:shard 126:6:pine
vecino|Tu vecino sostiene el botón. Espera su señal, corre a la placa y visita la fuente.|Pisa la placa antes de que cierre.|8:3:neighbor:wait:.7 22:6:pad:dash:4 37:9:fountain:land
tus|Busca tus maletas y baja al carro. Salta las barreras del jardín.|La cesta es del jardinero.|49:9:bag:take 52:6:basket:wrong 57:0:wagon:railRun:94
sueño|El portero tiene sueño. Cruza en verde para no despertarlo.|Cuando esté rojo espera sin correr.|102:3:bed:traffic 116:6:guard:traffic
humilde|Comparte el pan humilde con dos huéspedes y baja a la entrada del palacio.|Busca el pan sencillo.|122:6:bread:take 118:6:cake:wrong 127:9:child:serve 133:9:neighbor:serve 138:0:door:open
`)
