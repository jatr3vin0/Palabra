import {scenePath} from '../side-script.ts'
export const maul=scenePath(16,'El Paso del Gigante Grim','El Cenador de la Colina','El Palacio y los Gigantes',`
Los refugios|158
4:28:3 33:48:3 82:95:2 94:126:4 130:155:3
19:0:shard 29:0:fall:7 90:0:fall:8 116:4:fall:10
escribir|Para escribir una carta busca tinta y papel. Pásasela a la paloma.|No puedes escribir con el agua.|6:3:ink:take 11:3:water:wrong 16:3:paper:take 24:3:dove:bird
precio|El precio del viaje es de cinco monedas. Atráelas con el imán.|Usa el imán bajo las monedas.|32:0:magnet:take 41:0:coin:harvest
barato|Elige el viaje barato de dos monedas y salta las dos barreras.|El boleto de diez cuesta más.|47:0:#2:pay:2 52:0:#10:wrong 56:0:wagon:railRun:91
subir|Extiende la escalera para subir a la bandera verde.|La cuerda corta no llega.|94:0:steps:climb:4 103:4:flag:land 120:4:greenTile:land
tela|Toma la tela y lánzala al carro desde la franja dorada.|Las tablas son de madera.|134:3:linen:take 139:3:boards:wrong 146:3:wagon:toss:152

El trampolín de guardia|143
2:21:2 24:41:4 35:50:7 52:74:3 77:98:4 102:122:3 119:141:5
42:7:shard 49:0:guard 58:3:chest
cabeza|Mira por encima de tu cabeza y libera los dos globos.|Lanza estrellas desde las marcas del suelo.|18:2:star:rescue 31:4:star:rescue
zapato|Elige el zapato reforzado. Cruza las espinas y pasa por arriba o por abajo.|La sandalia de tela no protege.|36:4:boot:protect 30:0:linen:wrong 49:0:thorn:guard 61:3:shield:take
entrar|Debes entrar por la puerta del taller y saltar sobre la estrella interior.|La ventana es muy estrecha.|71:3:door:open 65:0:window:wrong 82:4:star:bounce
estas|Estas dos cuerdas son azules. Usa la de la derecha para recoger la señal.|Mira cuál está más cerca de la torre.|96:0:chain:climb:4 87:0:chain:wrong 108:3:sign:take
me levanto|Me levanto al amanecer. Levanta los escalones al salir el sol y llega al banderín.|La luna aún no se ha ocultado.|116:0:sunrise:clock 111:0:moon:wrong 122:0:steps:climb:5 138:5:flag:land

Dos contrapesos|143
4:28:2 31:48:4 54:77:2 80:99:4 99:120:3:5 122:140:4
13:0:chest
escuchar|Salta bajo la campana para escuchar la señal de trabajo.|Toca la campana con la cabeza.|11:2:bell:bump 24:2:note:walk
me acuesto|Me acuesto bajo el pino. Espera allí hasta que se oculte el sol.|El banco está al sol.|39:4:pine:wait:2 33:4:chair:wrong 51:0:sunset:walk
siempre|Pasa siempre en verde y baja las dos palancas del puente en el orden que quieras.|Falta una palanca. Mira al otro lado.|62:2:signal:traffic 72:2:lever:winches:92
vender|Para vender el trigo llévalo al puesto. Recoge las cinco monedas de la venta.|La harina ya está vendida.|85:4:wheat:pull 102:3:shop:serve 112:3:magnet:take 118:3:coin:harvest
boca|Al niño le duele la boca. Lleva el vendaje a la clínica y ayuda al niño.|No lleves azúcar a la clínica.|122:0:bandage:take 116:0:sugar:wrong 128:4:hospital:walk 138:4:child:serve

La cadena del gigante|139
4:15:3 54:69:2 90:110:2 115:136:4
63:2:chest 121:4:lift:6
usar|Para usar el carro activa el freno y salta los dos topes. Salta la onda al bajar.|Toca para saltar al llegar la onda roja.|7:0:lever 14:0:wagon:railRun:49 54:0:signal:waveJump
sano|Mantén la mano sobre el viajero hasta que esté sano. Retrocede cuando baje el peso.|Mantén Acción para curarlo. Luego vuelve al escudo.|66:2:injured:pull:1.2 57:2:shield:retreat
leproso|Comparte el pan con el leproso y su compañero. Salta sobre el resorte y cae sobre el cierre.|Golpea el cierre desde arriba.|71:0:bread:take 77:0:injured:serve 82:0:neighbor:serve 87:0:spring:bounce 95:2:pad:bossLatch
pregunta|Hay una pregunta en el muro. Guía la luz hasta el signo y recoge la llave del gigante.|La luciérnaga ilumina la pregunta.|101:2:firefly:take 109:2:mystery:light 119:4:bigKey:take 130:4:lock:unlock
tía|Tu tía te espera en el puente. Salta dos veces con ella y vuelve al refugio.|Busca a la mujer junto al banco.|123:4:mother:echo 106:2:chair:wait:.7

El puente libre|148
3:26:2 21:43:4 30:45:7:3 49:73:3 76:98:4 104:122:3 125:144:4
12:2:crate 38:7:shard 70:3:chest 133:0:pool
amigo|Tu amigo sostiene la primera placa. Espera su señal y corre a pisar la otra.|Vuelve junto a tu amigo antes de salir.|6:2:child:wait:.8 22:4:pad:dash:4.6
idea|¡Qué buena idea! Enciende el farol para descubrir la escalera secreta.|Busca la luz del balcón.|29:4:darkLamp:light 33:4:steps:climb:7 42:7:hidden:open
nuestra|Nuestra cesta es la de manzanas. Lánzala desde el borde dorado.|Las naranjas son del vecino.|53:3:apple:take 57:3:orange:wrong 60:3:basket:take 66:3:wagon:toss:72
amable|Sé amable con los viajeros. Libera a los dos y acompáñalos al final del puente.|Activa las dos estrellas bajo los globos.|82:4:star:rescue 96:4:star:rescue 114:3:wave:bow
juego|Termina el juego saltando en el resorte sobre el estanque para abrir el cofre.|Salta sobre el resorte junto al agua.|121:3:spring:bounce 135:4:chest:open 144:4:flag:land
`);
