import {scenePath} from '../side-script.ts'
export const mounts=scenePath(31,'Los Montes Deleitables','El Castillo de la Desesperación','El Castillo y los Montes',`
El redil|113
3:37:3 10:40:6 27:66:9 46:87:12 70:110:15
13:3:sheep 19:6:shard 35:6:ice 57:9:sheep 94:15:house
el empleo|Acepta el empleo de pastor. Cierra el redil. Empuja la caja a la placa y baja la puerta.|Empuja desde la izquierda del cajón.|9:3:crate:push:19 26:3:gate:shutter
el siervo|El siervo te enseña cómo frenar. Salta dos veces con él y detente junto a la oveja.|Busca al ayudante del pastor.|33:6:neighbor:echo 23:6:sheep:wait:.8
la cosecha|Prepara la cosecha. Siembra el grano y rebota sobre la flor hasta el trigo.|Busca tierra junto a la nieve.|34:9:seed:take 43:9:soil:plant 53:9:flower:bounce 63:12:wheat:land
la reunión|No faltes a la reunión. Espera al pastor y corre a la segunda placa.|Cruza el hielo sin detenerte.|69:12:shepherd:wait:.7 82:15:pad:dash:5 92:15:house:walk
la alabanza|Para iniciar la alabanza toca las dos campanas del redil con la cabeza.|Salta desde la piedra caliente.|99:15:bell:bump 107:15:bell:bump

La escalera de abrigo|68
3:59:3 12:62:6 9:57:9 4:49:12 24:64:15 16:65:18 5:49:21
29:3:ladder:15 56:6:shard 19:12:house 61:18:house
la solución|La solución está en la carta. Dásela al pájaro de la primera repisa.|Busca el sobre y no el libro.|8:3:mail:take 15:3:book:wrong 25:3:dove:bird
el vecino|El vecino te espera en el refugio. Imita sus saltos y cierra la ventana.|Aterriza junto al vecino para repetir.|46:6:neighbor:echo 33:9:window:shutter
la semilla|Planta la semilla junto al refugio y rebota en el brote hasta el escalón seco.|No plantes la piedra.|19:9:seed:take 13:9:rock:wrong 10:12:soil:plant 27:12:flower:bounce 34:15:flag:land
resistir|Para resistir el frío busca el abrigo de lana y pasa la ráfaga.|La camisa no basta.|44:15:coat:protect 51:15:shirt:wrong 59:18:gust:guard
la responsabilidad|Tienes la responsabilidad de entregar la cobija. Lánzala al carro desde la marca dorada.|Colócate a la derecha del carro.|42:21:linen:take 17:21:wagon:toss:23

La canal nevada|123
3:61:3 39:94:6 62:118:9 69:121:12 27:99:15 6:68:18
21:3:snowRoll 55:6:snowRoll 84:9:snowRoll 104:12:snowRoll 43:3:lift:18
servir|Para servir al pueblo libera a los dos viajeros atrapados en los globos.|Busca las estrellas entre las bolas de nieve.|10:3:star:rescue 35:3:star:rescue
el esfuerzo|Haz el esfuerzo de empujar la estatua sobre la placa helada.|Empuja sin saltar hasta que se cierre.|44:6:statue:push:60 72:6:gate:walk
el huésped|Cuando llegue el huésped, corre al botón que abre su refugio.|No te detengas en la canal.|81:9:neighbor:wait:.8 94:12:pad:dash:5 113:12:house:open
el culto|Empieza el culto. Regresa a la capilla y repite los dos saltos del pastor.|El pastor está sobre la canal.|94:15:chapel:walk 73:15:shepherd:echo
el prójimo|El prójimo necesita tu ayuda. Lleva el botiquín al puesto médico de arriba.|Busca el frasco con la cruz.|52:15:medicine:take 60:15:jar:wrong 31:18:hospital:serve 12:18:neighbor:bow

Los vientos altos|104
4:41:4 13:62:8 26:66:12 35:60:16 8:41:20 5:36:24 18:95:27 75:101:30
20:4:ladder:8 22:20:shard 48:27:ice 94:30:house
el cielo|Sube hacia el cielo por la corriente de viento y alcanza la nube.|Usa la corriente que sube.|11:4:gust:float:8 29:8:cloud:land
el trueno|Imita el trueno con la campana y pasa a la segunda cabina cuando se igualen.|Salta cuando las cabinas estén a la misma altura.|44:12:bell:bump 53:16:lift:transfer 31:20:flag:land
florecer|Para ver florecer la montaña planta la flor y rebota hasta el borde.|Usa semillas y agua.|20:20:seed:take 10:24:soil:plant 23:24:flower:bounce 34:27:flag:land
intentar|Vuelve a intentar el salto del lago. Pisa el resorte para llegar a la barca.|Espera a caer sobre el resorte.|44:27:spring:bounce 62:27:boat:land
perder|No dejes perder al rebaño. Escapa del león y salta las cajas con las ovejas.|Corre por el último escalón.|69:27:lion:chase 83:30:crate:land 97:30:sheep:walk

La casa del pastor|139|4|9
2:45:9 14:56:6 35:71:3 78:118:3 98:135:6
26:9:ice 44:6:snowRoll 88:3:pine 131:6:house
la lucha|Para la lucha contra el frío toma el manto, atraviesa el viento y deslízate.|La bufanda se suelta.|11:9:cloak:protect 16:9:scarf:wrong 31:9:gust:guard 42:9:slope:slide:68
el argumento|Ilumina el argumento del libro. Acompaña la luciérnaga hasta la lámpara y lee.|La abeja no ilumina el libro.|74:0:firefly:take 83:3:lamp:light 90:3:book:wait:1
la causa|Investiga la causa del ruido en el informe y séllalo para el pastor.|Recoge el papel de la entrada.|96:3:paper:take 108:6:stamp:stamp 114:6:slot:serve
negar|El pastor no puede negar la ayuda. Entrega la respuesta a la paloma del refugio.|Busca el ave sobre el camino.|119:6:mail:take 129:6:dove:bird 134:6:house:open
`)
