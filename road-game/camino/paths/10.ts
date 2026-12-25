import type {SidePath} from '../side.ts';
export const rakeShop:SidePath={id:10,name:'El Cuarto del Hombre del Rastrillo',start:'El Baño del Jardín',world:'La Cruz y la Colina',sections:[
{name:'Los dientes de madera',width:142,spawn:[2,0],shelves:[[2,17,2.3],[21,44,3.5],[46,65,2],[70,83,4],[90,109,2.4],[117,136,3.5]],props:[[19,0,'rake'],[37,3.5,'rake'],[67,0,'rake'],[88,0,'rake'],[102,2.4,'rake'],[115,0,'chair']],
 words:[
 ['televisión','Sube a la antena y sintoniza la televisión para ver cuándo pasa el rastrillo.','La radio solo da sonido. Busca la pantalla.',[[9,2.3,'aerial','use'],[14,0,'radio','wrong'],[29,3.5,'tv','scan']]],
 ['lunes','Cuelga la hoja del lunes en el primer gancho de trabajo.','El domingo es de descanso.',[[39,0,'@lunes','take'],[32,0,'@domingo','wrong'],[55,2,'hook','serve']]],
 ['tres','Rompe tres ladrillos con la cabeza para abrir el paso.','Salta bajo los tres ladrillos.',[[62,0,'brick','bump'],[72,0,'brick','bump'],[80,0,'brick','bump']]],
 ['jueves','Marca la entrega del jueves y desliza el paquete por la pendiente.','El viernes llega tarde.',[[92,2.4,'@jueves','take'],[99,2.4,'@viernes','wrong'],[106,2.4,'slope','slide',116]]],
 ['profesor','Recoge la tiza y entrega la pizarra al profesor y copia sus dos saltos.','La pantalla es de la televisión. Busca la pizarra.',[[91,0,'chalk','take'],[123,0,'board','take'],[118,0,'tv','wrong'],[133,3.5,'teacher','serve'],[139,0,'teacher','echo']]]]},
{name:'El altillo de las cestas',width:140,spawn:[3,0],shelves:[[7,23,2],[27,37,4],[38,43,6.2],[46,54,4],[56,68,2],[74,92,2.6],[98,118,4.6],[122,138,2.4]],props:[[32,4,'basket'],[41,6.2,'shard'],[49,4,'basket'],[58,0,'rake'],[79,0,'rake'],[110,4.6,'rake']],
 words:[
 ['hace calor','Hace calor. Abre la ventana y balancéate en la cesta hasta el altillo.','La estufa da más calor. Busca aire fresco.',[[14,2,'window','use'],[9,2,'fire','wrong'],[21,2,'vine','swing',32],[50,4,'basket','land']]],
 ['seis','Golpea el seis y saca las seis monedas del montón.','El nueve apunta hacia abajo.',[[59,0,'#6','bump'],[65,0,'#9','falseBlock'],[72,0,'pile','dig']]],
 ['enero','Abre la caja de enero. Saca los guantes de invierno.','Julio es de verano.',[[84,2.6,'@enero','use'],[91,2.6,'@julio','wrong'],[101,4.6,'chest','open']]],
 ['radio','Gira el dial de la radio cuando se oiga la señal.','Espera a que la luz esté encendida.',[[113,0,'radio','clock'],[123,2.4,'note','bounce']]],
 ['cine','Lleva la película al cine y proyecta una escena.','La foto no se mueve.',[[107,4.6,'film','take'],[98,4.6,'picture','wrong'],[135,2.4,'projector','serve']]]]},
{name:'La palanca del taller',width:146,spawn:[2,0],shelves:[[5,31,3],[32,45,4.5],[50,66,2.2],[70,85,3.2],[92,111,2.1],[116,143,3.5]],props:[[14,0,'rake'],[30,3,'rake'],[54,0,'rake'],[78,0,'rake'],[104,0,'rake'],[135,3.5,'rake']],
 words:[
 ['universidad','Detén el rastrillo con la palanca. Lleva el diploma a la universidad.','El hotel no da clases.',[[8,0,'lever','halt'],[20,3,'paper','take'],[26,3,'hotel','wrong'],[39,4.5,'school','serve']]],
 ['trece','Abre el cajón trece y recoge el tirador de repuesto.','El treinta y uno tiene los números al revés.',[[46,0,'@13','open'],[53,0,'@31','wrong'],[62,2.2,'lever','halt']]],
 ['abril','Riega los brotes de abril y sube a la flor.','El campo de diciembre está helado.',[[69,0,'@abril','use'],[74,0,'@diciembre','wrong'],[84,3.2,'flower','bounce']]],
 ['policía','Espera la señal de la policía y cruza hasta el banco.','El guardia debe levantar la mano.',[[94,2.1,'guard','wait',1.1],[114,0,'chair','dash',5.8]]],
 ['caliente','Saca la olla caliente y enfríala en la fuente.','La jarra azul está fría.',[[121,3.5,'pot','take'],[127,3.5,'jug','wrong'],[141,0,'fountain','serve']]]]},
{name:'El tablón basculante',width:146,spawn:[2,0],shelves:[[4,19,2.5],[21,44,4],[61,83,4],[84,102,2],[106,119,4.2],[122,142,2],[44,61,4,5],[44,50,1.6],[52,61,2.4]],props:[[19,0,'rake'],[65,4,'shard'],[89,2,'rake'],[109,0,'rake'],[130,2,'rake']],
 words:[
 ['limpio','Deja limpio el eje y devuelve la cubeta. Vierte agua y empuja la estatua sobre el tablón.','El polvo atasca el eje. Busca la cubeta.',[[8,0,'water','take'],[14,0,'dust','wrong'],[24,4,'gear','pour'],[4,0,'well','use'],[30,4,'statue','push',42],[64,4,'gear','land']]],
 ['dieciséis','Golpea el dieciséis y suelta la caja colgada.','Dieciséis termina en seis.',[[73,0,'#16','bump'],[68,0,'#61','falseBlock'],[81,4,'crate','land']]],
 ['noviembre','Escoge la caja de noviembre y guárdala en el estante de otoño.','Octubre es el mes anterior.',[[88,0,'@noviembre','take'],[94,0,'@octubre','wrong'],[108,4.2,'leaves','serve']]],
 ['cerebro','Usa el cerebro. Recuerda la secuencia de luces y repítela en las placas.','Primero azul, después rojo y al final verde.',[[114,4.2,'blueDye','use'],[120,0,'redDye','use'],[129,2,'greenTile','land']]],
 ['otoño','Recoge una hoja de otoño y deslízate hasta el montón.','Los copos caen en invierno.',[[135,2,'leaves','take'],[126,0,'snow','wrong'],[140,2,'slope','slide',144]]]]},
{name:'El banco de piedra',width:134,spawn:[2,0],shelves:[[6,22,2],[25,39,3.6],[44,60,2.4],[64,81,3.7],[88,102,2],[104,123,3.8]],props:[[15,0,'rake'],[31,3.6,'rake'],[50,0,'rake'],[66,0,'chair'],[82,0,'rake'],[96,2,'rake'],[112,0,'rake'],[121,0,'rake']],
 words:[
 ['qué','¿Qué se oye? Busca la campana que suena y lleva su mensaje.','El tambor tiene otro sonido.',[[10,2,'drum','wrong'],[18,2,'bell','use'],[30,3.6,'mail','take'],[45,2.4,'slot','serve']]],
 ['mamá','Lleva a mamá la cesta que está junto al banco.','El saco es del taller.',[[55,0,'sack','wrong'],[65,0,'basket','take'],[79,3.7,'mother','serve']]],
 ['está','¿Dónde está el rastrillo? Sube a la flecha que indica su posición y páralo.','La otra flecha apunta al banco.',[[90,0,'south','wrong'],[102,0,'north','climb',3.8],[114,3.8,'lever','halt']]],
 ['mira','Mira hacia arriba. Descubre la corona y toca la luz de la salida.','Elige la corona de arriba, no el montón del suelo.',[[119,0,'pile','wrong'],[122,3.8,'crown','take'],[132,0,'star','serve']]]]}
]};
