import type {SidePath} from '../side.ts';
export const dustHall:SidePath={id:6,name:'La Sala del Polvo',start:'La Casa del Intérprete',world:'Las Salas del Intérprete',sections:[
{name:'Las vigas y el barril',width:123,spawn:[2,0],shelves:[[7,17,2],[23,34,2],[32,46,4],[47,62,3],[68,83,1.8],[85,97,3.7],[105,117,2]],props:[[19,0,'vent'],[38,0,'vent'],[56,0,'vent'],[66,0,'vent'],[94,0,'vent'],[41,4,'chest']],
 words:[
 ['la vela','Enciende la vela. Empuja el barril para despejar el polvo y prende la mecha.','La pluma no da luz. Empuja el barril hacia la vela.',[[4,0,'fire','take'],[8,0,'feather','wrong'],[12,0,'barrel','push',26],[30,2,'candle','light']]],
 ['el dragón','Haz que el dragón despierte y salta las dos cajas antes de que te alcance.','El dragón sopla polvo. Corre por las vigas.',[[35,4,'dragon','chase'],[46,4,'crate','land'],[58,3,'crate','land'],[69,1.8,'window','walk']]],
 ['hasta mañana','Despídete hasta mañana. Cierra la ventana y saluda dos veces.','La ventana abierta deja entrar polvo.',[[79,1.8,'window','use'],[89,3.7,'wave','echo']]],
 ['soy','Di «soy yo» al espejo. Pisa la placa que sigue tus pasos.','Tu reflejo es el del caminante.',[[102,0,'mirror','use'],[94,0,'pad','land'],[85,0,'king','wrong']]],
 ['el piano','Toca el piano saltando sobre tres teclas.','El tambor es de percusión. Busca las teclas.',[[99,0,'piano','bounce'],[105,0,'drum','wrong'],[111,2,'piano','bounce'],[120,0,'piano','bounce']]]]},
{name:'La galería de aire',width:137,spawn:[2,0],shelves:[[4,19,1.8],[16,34,4],[35,50,3.5],[52,65,2],[68,83,4],[84,95,2],[97,115,4],[116,134,2],[17,27,7]],props:[[14,0,'vent'],[22,7,'shard'],[49,0,'vent'],[63,0,'vent'],[84,0,'vent'],[105,0,'vent'],[124,0,'vent'],[80,4,'jarDust']],
 words:[
 ['el telescopio','Sube con el aire y apunta el telescopio a la estrella.','El espejo refleja la sala. Busca el tubo largo.',[[9,1.8,'mirror','wrong'],[17,4,'scope','use'],[33,4,'star','land']]],
 ['el miedo','Vence el miedo a la sombra. Enciende la luz y acércate al ratón.','La sombra crece con la oscuridad. Busca el interruptor.',[[43,0,'switch','light'],[55,0,'mouse','wait',1]]],
 ['de nada','El guía dice «gracias». Responde «de nada» y devuélvele su sombrero.','Ese sombrero con corona es del rey.',[[64,2,'hat','take'],[58,2,'crown','wrong'],[75,4,'wave','serve']]],
 ['familia','Reúne a la familia en la mesa bajo las vigas.','Falta alguien en la mesa. Busca al niño.',[[88,2,'child','take'],[103,4,'mother','use'],[118,2,'table','serve']]],
 ['el aceite','Vierte el aceite en el eje del ventilador para abrir la salida.','La leche se estropea. Usa el aceite.',[[130,2,'oil','take'],[125,2,'milk','wrong'],[102,0,'fan','pour'],[132,0,'door','walk']]]]},
{name:'Los azulejos',width:120,spawn:[2,0],shelves:[[4,22,2],[23,39,3.8],[40,52,2.1],[53,69,4],[70,85,2.4],[84,96,4.3],[89,116,8.8]],props:[[16,0,'vent'],[32,0,'vent'],[50,0,'vent'],[72,0,'vent'],[102,0,'vent'],[112,8.8,'chest']],
 words:[
 ['noche','Cierra las cortinas de noche. Vierte agua en el canal para que repose el polvo.','Es de noche. Busca la luna y el cántaro.',[[9,2,'moon','use'],[14,2,'sunrise','wrong'],[22,0,'jug','take'],[36,0,'trough','settle']]],
 ['el bastón','Recoge el bastón y ayúdate con él para cruzar las baldosas.','La escoba no sirve de apoyo.',[[43,2.1,'stick','take'],[50,2.1,'broom','wrong'],[56,4,'greenTile','bounce'],[67,4,'greenTile','bounce']]],
 ['el cactus','Riega el cactus con otra jarra de agua y salta sobre su flor.','La roca no necesita agua.',[[46,0,'jug','take'],[62,0,'rock','wrong'],[76,2.4,'cactus','pour'],[82,2.4,'flower','bounce']]],
 ['las joyas','Acércate al imán mágico y rescata las joyas del desagüe.','Las monedas son redondas. Busca las gemas.',[[96,0,'magnet','take'],[88,0,'coin','wrong'],[80,0,'shard','attract'],[69,0,'shard','attract'],[59,0,'shard','attract']]],
 ['el globo','Infla el globo, sube por la corriente y sal por la ventana.','El saco pesa demasiado. Usa el globo.',[[76,0,'sack','wrong'],[91,0,'balloon','float',8.8],[113,8.8,'window','walk']]]]},
{name:'La rejilla del sótano',width:134,spawn:[3,4],shelves:[[0,38,4],[39,59,4],[60,80,4],[81,108,4],[111,134,4],[79,93,6.3]],props:[[21,0,'shard'],[32,0,'ladder',4],[56,0,'vent'],[70,0,'vent'],[90,4,'spring'],[112,0,'vent']],
 words:[
 ['el reloj','Espera la campanada del reloj y acciona el desagüe.','El tambor no marca las horas.',[[10,4,'clock','clock'],[16,4,'drum','wrong'],[29,4,'switch','drain']]],
 ['el candado','Baja a la rejilla seca. Encuentra la llave pequeña y abre el candado.','La llave grande no cabe en el candado.',[[37,0,'key','take'],[42,0,'arrowKey','wrong'],[55,0,'lock','unlock']]],
 ['el gigante','Prueba la fruta del gigante y derriba los dos muros.','Esa semilla te hace pequeño. Busca el fruto grande.',[[61,0,'apple','giant'],[66,0,'seed','wrong'],[72,0,'cracked','crush'],[83,0,'cracked','crush']]],
 ['el arcoíris','Rebota sobre el arcoíris y recoge sus colores.','Usa el trampolín para alcanzar el arco de colores.',[[90,4,'spring','bounce'],[101,4,'rainbow','land'],[119,4,'rainbow','land']]],
 ['hermano','Pasa por el agujero pequeño y ayuda a tu hermano a salir.','El gigante no cabe. Busca la semilla pequeña.',[[111,0,'seed','tiny'],[104,0,'apple','wrong'],[120,0,'tunnel','crawl'],[131,0,'child','use']]]]},
{name:'La salida de sol',width:119,spawn:[2,0],shelves:[[4,22,2],[20,39,4],[40,63,3.7],[67,80,2],[84,101,4],[101,119,2]],props:[[12,0,'vent'],[36,0,'vent'],[57,0,'vent'],[75,0,'vent'],[93,0,'vent'],[107,0,'vent'],[110,0,'washTile']],
 words:[
 ['hija','Lleva a la hija del alfarero hasta el taller de su madre.','Esa es la maestra. Busca a la niña.',[[9,2,'child','take'],[15,2,'guard','wrong'],[29,4,'mother','serve']]],
 ['canción','Completa la canción. Salta sobre las notas cuando se iluminen.','El altavoz está apagado. Toca las notas.',[[38,4,'note','bounce'],[44,3.7,'speaker','wrong'],[50,3.7,'note','bounce'],[61,3.7,'note','bounce']]],
 ['vio','Descubre qué vio el viajero. Limpia la ventana y sigue al pájaro.','La pared no deja pasar la luz.',[[70,2,'window','sweep'],[77,2,'cracked','wrong'],[91,4,'dove','land']]],
 ['foto','Lava el suelo junto a la puerta y entrega la foto limpia al fotógrafo.','Ese es el mapa. Busca la foto enmarcada.',[[92,0,'jug','take'],[101,0,'map','wrong'],[110,0,'trough','settle'],[82,0,'picture','take'],[117,2,'neighbor','serve']]]]}
]};
