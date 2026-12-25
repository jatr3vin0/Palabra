import {scenePath} from '../side-script.ts';
export const sleepers=scenePath(13,'La Hondonada de los Tres Durmientes','La Cruz','La Cruz y la Colina',`
La raíz hueca|144
3:23:2 25:44:3.8 48:69:2.3 73:88:4 93:112:2 118:140:3.5
17:0:pendulum 38:3.8:pendulum 69:0:pendulum 99:2:pendulum 121:0:pendulum
vamos|Di «vamos» y guía al niño hasta la cuerda de salida.|Busca al niño de la izquierda.|8:0:child:take 13:0:guard:wrong 23:0:chain:climb:3.8 32:3.8:flag:serve
calle|Entra en la calle de las casas y toca la puerta del fondo.|El sendero de pinos sale de la calle.|42:0:house:walk 48:0:pine:wrong 59:0:door:open
delante|Ponte delante de la carreta. Espera ahí y salta al banco.|La señal está a la derecha de la carreta.|65:0:wagon:walk 70:0:sign:wait:.7 81:4:chair:land
bebo|Di «bebo agua». Llena el vaso y bebe a la sombra.|El aceite no se bebe.|93:0:jug:take 98:0:oil:wrong 108:2:fountain:fill 119:3.5:pine:drink
joven|Saluda al joven y repite dos saltos sobre las raíces.|El anciano lleva bastón. Busca al joven.|125:0:stick:wrong 135:3.5:wave:echo 142:0:branch:walk

Las madrigueras|134
4:27:3 31:44:3.8 48:68:2 72:90:4 94:110:2.3 116:131:3.7
14:0:burrow:47 47:0:burrow:14 43:0:shard 64:0:pendulum 89:0:pendulum 123:3.7:pendulum
dentro|Hazte pequeño y entra dentro de la madriguera. Busca la nuez en el túnel.|La manzana te haría grande. Usa la semilla.|7:0:seed:tiny 10:3:apple:wrong 14:0:burrow:warp:47 41:0:acorn:take
junto a|Vuelve por el túnel y deja la cesta junto a la silla. Lleva la cobija a la otra entrada.|Sal por el otro extremo y busca el banco.|47:0:burrow:warp:14 21:3:basket:take 35:3.8:chair:serve 7:0:linen:take 45:0:door:serve
hacer|Para hacer un nido lleva dos ramas al pájaro.|La piedra pesa demasiado.|49:2:branch:take 55:2:rock:wrong 62:2:branch 75:4:nest:serve
ahora|Toca ahora el reloj cuando se encienda y cruza sin que te vean.|Espera el destello dorado.|85:4:clock:clock 97:2.3:mask:vanish 110:2.3:guard:sneak
toca|Toca la campana al salir del túnel y alcanza la nota.|El tambor da otra señal.|115:0:drum:wrong 124:0:bell:bounce 132:0:note:land

El anclaje|144
7:24:2.4 30:47:4 49:64:2.2 67:88:3.9 90:106:2.1 111:140:3.8 39:48:6.4:5
19:0:pendulum 42:6.4:shard 49:0:pendulum 72:0:pendulum 93:2.1:pendulum 126:3.8:pendulum
reina|Recoge la corona y devuélvesela a la reina bajo el roble. Lleva el anillo al trono.|El rey espera al otro lado.|9:2.4:crown:take 14:2.4:king:wrong 23:2.4:queen:serve 45:4:ring:take 12:0:chair:serve
derecha|Lleva el peso de madera a la derecha para apartar la cadena.|El oeste queda a tu izquierda.|30:0:crate:take 25:0:west:wrong 49:0:pad:balance 39:4:east:land
bebe|El viajero bebe leche. Llena su jarra y entrégasela.|La fuente da agua. Busca la vaca.|57:2.2:cow 61:2.2:milk:take 70:3.9:fountain:wrong 81:3.9:neighbor:serve
lee|El guía lee en voz alta. Lleva el libro al atril y espera la lectura.|El mapa no es el libro.|91:0:book:take 96:0:map:wrong 109:0:table:serve 116:3.8:neighbor:wait:1.2
esposa|Reúne al viajero con su esposa y saluda a ambos.|Busca a la mujer del anillo.|126:0:ring:take 132:0:mother:serve 140:0:wave:bow

El mirador de las bellotas|145
3:19:2 22:42:4 38:52:6 52:63:4 66:80:2 86:98:4 102:118:2.6 121:140:3.4
17:0:pendulum 28:0:ladder:4 46:6:shard 76:0:pendulum 99:0:pendulum
tampoco|No despiertes al primero ni al segundo tampoco. Pasa invisible junto a los dos.|Recoge la máscara antes de pasar.|6:0:mask:vanish 16:0:bed:sneak 27:0:bed:sneak
porque|La ardilla sube porque tiene hambre. Llévale una bellota al mirador.|Busca una bellota entre las ramas.|31:4:acorn:take 35:0:stone:wrong 50:6:mousePet:serve
lámpara|Enciende la lámpara y baja con su luz al pasadizo.|La luna no ilumina el túnel.|60:4:moon:wrong 70:2:darkLamp:light 83:0:hidden:open
tienen|Los niños tienen una cesta vacía. Recoge fruta y llena la cesta.|La caja de madera es del guardia.|88:4:apple:take 98:4:crate:wrong 108:2.6:basket:serve
correr|¡A correr! Escapa del ratón y salta los dos troncos.|Corre sin detenerte entre los troncos.|115:0:mouse:chase 125:3.4:log:land 136:3.4:log:land 143:0:grotto:walk

El claro de los tres|149
3:20:2 23:39:4 41:56:2 61:85:3.8 90:101:2.1 108:124:3 126:146:1.6
42:0:pendulum 75:3.8:pendulum 117:3:pendulum 138:0:chest
arriba|Lanza el gancho hacia arriba desde el ancla y toca el banderín.|Mira hacia las ramas altas.|13:2:hook:grapple:28 33:4:flag:land
camello|Dale agua al camello y rebota sobre su joroba.|El caballo no tiene joroba.|44:0:water:take 49:0:horse:wrong 56:2:camel:bounce 68:3.8:star:land
caminar|Toca el letrero para caminar despacio sin despertar al durmiente.|Avanza sin saltar hasta el banco.|76:3.8:sign:stroll 85:3.8:chair:walk
sigue|Sigue a la mariposa entre las dos cadenas hasta el pino.|La abeja sigue otro camino.|93:2.1:butterfly:walk 98:2.1:bee:wrong 111:3:butterfly:walk 119:3:pine:land
pesebre|Recoge el heno y déjalo en el pesebre del establo.|La caja no es para la comida del camello.|125:0:wheat:pull 130:0:crate:wrong 141:1.6:trough:serve
`);
