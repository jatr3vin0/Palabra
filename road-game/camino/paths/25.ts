import {scenePath} from '../side-script.ts'
export const roofs=scenePath(25,'La Casa de Mnasón','El Tribunal de la Feria','Las Tentaciones del Camino',`
Las ventanas rojas|153
4:42:4 30:72:6 64:104:3 110:149:4
14:0:lift:4 27:4:shard 51:6:arch 96:3:chest 123:0:heartShop
curar|Para curar al vecino abre la ventana y mantén la venda en su brazo.|Acércate al viajero herido.|9:0:window:shutter 17:4:bandage:take 24:4:injured:pull:1
fuerte|Hazte fuerte con la manzana y derriba la pared del balcón.|La semilla te encoge.|36:4:apple:giant 30:4:seed:wrong 55:6:cracked:crush
el abrigo|Busca el abrigo de invierno antes de pasar por el arco del viento.|Elige la prenda más gruesa.|68:3:coat:protect 73:3:shirt:wrong 88:3:gust:guard
tener hambre|Si vuelves a tener hambre, come el pan y rompe las cajas de fruta.|El cántaro está vacío.|96:0:bread:power 101:0:jug:wrong 116:4:crate:smash
muchas veces|Toca la campana muchas veces y descansa a la sombra hasta el atardecer.|Toca las tres campanas en orden.|122:4:bell 129:4:bell 137:4:bell 145:4:pine:wait:2 151:0:sunset:walk

Los toldos de lino|142
3:27:3 23:55:6 47:85:3 68:100:6 95:132:3 120:139:6
13:0:awning 36:0:stairs 58:0:awning 87:0:stairs 105:0:awning 132:0:chest
la carne|Come la carne asada y rompe el cajón del carnicero.|El pescado está crudo.|8:3:meat:power 14:3:fish:wrong 24:3:crate:smash
decidir|Debes decidir quién lleva la nota. Salta al toldo y dásela al ave blanca.|La abeja no lleva cartas.|31:6:mail:take 43:6:dove:bird
sabio|El sabio espera a oscuras. Lleva la luciérnaga hasta su lámpara.|Busca el insecto que brilla.|56:3:firefly:take 62:3:bee:wrong 72:6:darkLamp:light 82:6:neighbor:bow
tener razón|Para demostrar que puedes tener razón, toma la prueba del libro y séllala.|Busca el papel dentro del libro.|92:6:book 103:3:paper:take 114:3:stamp:stamp
el banquete|Prepara el banquete. Come una ración y rompe la caja de platos.|La mesa necesita platos.|121:3:meal:power 130:6:crate:smash 138:6:plate:take

Los balcones gemelos|162
2:36:3 14:61:6 35:85:3 67:89:6 130:159:4
39:6:portalV 82:6:portalV 56:0:chest 146:0:mana
respirar|Sube al balcón para respirar aire fresco y toca la campana de la ventana.|Busca la corriente ascendente.|11:3:gust:float:6 19:6:bell:shutter 27:6:door:open
dar gracias|Para dar gracias regala el jarrón y salta dos veces junto al vecino.|Busca el jarrón alto.|33:6:vase:take 28:6:pot:wrong 41:6:balcony:balance 54:6:neighbor:echo
pagar|Usa el imán para pagar cinco monedas al dueño del carro.|Recoge las monedas antes de comprar.|62:3:magnet:take 71:3:coin:harvest 83:6:shop:pay:5
el dinero|Guarda el dinero en la bolsa y viaja en el carro. Salta las dos barreras.|Sube junto a las monedas.|89:0:bag:take 96:0:wagon:railRun:133
delicioso|Prueba el delicioso pan de miel y abre la caja de postres de un salto.|El frasco de sal no es dulce.|139:4:honey:power 145:4:salt:wrong 155:4:crate:smash

La galería del agua|144
3:35:4 23:63:6 47:86:3 59:76:7 82:107:4 108:141:3
15:0:jet 44:0:jet 65:3:fountain 68:7:shard 97:0:jet 130:0:jet
la túnica|Ponte la túnica blanca y cruza el chorro de la fuente.|No te pongas el pantalón.|8:0:robe:protect 12:4:pants:wrong 21:0:water:guard
el presente|Entrega el presente. Detente en rojo y cruza al encenderse el verde.|El paquete tiene lazo.|32:4:gift:take 43:6:signal:traffic 56:6:mother:serve
la tristeza|Alivia la tristeza de la niña. Lleva flores al hospital y salúdala.|No lleves espinas.|62:3:flower:take 73:3:thorn:wrong 85:4:hospital:serve 92:4:child:bow
la paciencia|Practica la paciencia. Descansa bajo la palmera hasta el último rayo de sol.|Espera sin moverte.|101:4:palm:wait:2 115:3:sunset:walk
dulce|Come el dulce de miel y rompe la caja de caramelos.|El limón es ácido.|124:3:candy:power 130:3:lemon:wrong 139:3:crate:smash

La última vuelta|142
4:31:3 18:57:6 50:88:3 77:119:6 110:138:3
23:6:shard 49:6:portalV 96:6:portalV 77:0:chest 125:0:awning
confiar|El viajero vuelve a confiar en ti. Mantén Acción para curarlo y dale la mano.|Busca al hombre con la venda.|11:3:injured:pull:1.2 19:6:wave:bow
alegrarse|Para alegrarse todos, comparte el pan con Mnasón y su vecina.|El pan está en el horno.|29:6:bread:take 42:6:neighbor:serve 53:6:mother:serve
probablemente|Probablemente la carta sea para el dueño. Dásela al pájaro que pasa.|Espera al ave sobre el tejado.|61:3:mail:take 75:3:dove:bird
por eso|La casa está oscura. Por eso debes guiar la luciérnaga hasta la entrada.|La mariposa no brilla.|85:6:firefly:take 92:6:butterfly:wrong 104:6:darkLamp:light
la verdad|Encuentra la verdad en el libro, sella el mensaje y entrégalo en casa de Mnasón.|Usa el sello de la puerta.|112:3:book 120:3:paper:take 128:3:stamp:stamp 137:3:house:serve
`)
