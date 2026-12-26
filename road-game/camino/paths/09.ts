import type {SidePath} from '../side.ts';
export const baths:SidePath={id:9,name:'El Baño del Jardín',start:'El Fuego tras el Muro',world:'Las Salas del Intérprete',sections:[
{name:'La señal del muelle',width:134,spawn:[2,0],shelves:[[6,17,2.2],[34,47,2.2],[50,68,4],[70,88,2.3],[90,103,4],[108,131,2]],props:[[52,0,'chest'],[71,0,'spring']],
words:[
 ['español','Busca la carta en español. Sube a la balsa al oír la señal y dásela al cartero.','La otra carta está en inglés. Busca la bandera española.',[[5,0,'@hola','take'],[10,0,'@hello','wrong'],[15,2.2,'raft','board',40],[43,2.2,'neighbor','serve']]],
 ['años','Celebra tres años de viaje. Enciende las tres velas y lleva el pastel al muelle.','Cuenta las velas, una por cada año.',[[52,4,'candle','light'],[59,4,'candle','light'],[66,4,'candle','light'],[70,2.3,'cake','take'],[40,2.2,'dock','serve']]],
 ['dos','Reúne dos patos en la orilla y salta sobre su nido.','El pez se queda en el agua.',[[74,0,'duck','take'],[79,0,'fish','wrong'],[84,0,'duck','use'],[93,4,'nest','land']]],
 ['miércoles','Abre la regadera del miércoles y recoge la toalla de arriba.','El martes viene antes del miércoles.',[[100,0,'@martes','wrong'],[108,0,'@miércoles','date',2],[117,2,'linen','take']]],
 ['cinco','Golpea el cinco y recoge la moneda de la quinta baldosa.','Cuenta los dedos de una mano.',[[122,0,'#5','bump'],[116,0,'#4','falseBlock'],[130,2,'coin','land']]]]},
{name:'El nivel del agua',width:132,spawn:[2,0],shelves:[[4,17,2],[38,57,4],[63,78,3],[81,103,4],[106,129,2]],props:[[38,0,'ladder',4],[73,0,'chest'],[103,0,'ladder',4]],
words:[
 ['domingo','Abre la válvula del domingo de descanso. Sube con el agua hasta la balsa.','El sábado no abre el baño. Busca el domingo.',[[7,0,'@sábado','wrong'],[13,0,'@domingo','flood'],[21,3,'raft','board',44]]],
 ['nueve','Bucea hasta el nueve y toca la boya de nueve rayas.','El seis está al revés. Sumérgete con ↓.',[[51,0,'#9','dive'],[46,0,'#6','wrong'],[66,3,'buoy','use']]],
 ['hora','Espera la hora en el reloj y abre la compuerta al sonar.','La aguja debe pasar por la zona dorada.',[[73,3,'clock','clock'],[84,0,'valve','drain']]],
 ['hace frío','Hace frío. Recoge la bufanda, patina y frena en la estufa.','La gorra no cubre el cuello.',[[90,0,'scarf','take'],[96,0,'hat','wrong'],[101,0,'ice','freeze'],[115,0,'fire','stop']]],
 ['doce','Ajusta las doce en el reloj y llega a la campana.','Busca el doce, justo después del once.',[[121,0,'#12','bump'],[116,0,'#11','falseBlock'],[128,2,'bell','bounce']]]]},
{name:'Las dos burbujas',width:125,spawn:[3,0],shelves:[[2,14,3],[46,54,4],[76,89,4],[100,122,3]],props:[[13,0,'ladder',3],[82,4,'shard'],[108,0,'chest']],
words:[
 ['marzo','Abre el canal de marzo y nada por debajo de la rejilla.','Mayo abre otro canal. Busca marzo.',[[8,0,'@marzo','flood'],[18,0,'@mayo','wrong'],[24,0,'tunnel','dive']]],
 ['llueve','Cuando llueve, recoge una gota bajo el agua y sal a respirar.','Baja con ↓ y vuelve a la superficie con ↑.',[[36,0,'water','dive'],[51,4,'cloud','air']]],
 ['viejo','Recupera el cántaro viejo. Muéstralo en la primera burbuja y llévalo al anciano.','La jarra brillante es nueva. Busca las grietas.',[[58,0,'jar','wrong'],[65,0,'pot','dive'],[50,4,'buoy','air'],[83,4,'neighbor','air']]],
 ['frío','Atrapa el copo frío en el fondo y congela la salida.','El sol calienta. Busca el copo.',[[91,0,'snow','dive'],[96,0,'sunset','wrong'],[103,3,'ice','drain']]],
 ['quince','Da un salto bajo el quince para soltar la escalera.','No confundas el quince y el cincuenta.',[[112,0,'#15','bump'],[106,0,'#50','falseBlock'],[121,3,'steps','land']]]]},
{name:'La fuente circular',width:136,spawn:[2,0],shelves:[[6,21,3],[52,71,3],[79,94,3],[96,109,6],[110,131,3]],props:[[102,6,'shard'],[82,0,'ladder',3],[120,0,'chest']],
words:[
 ['julio','Abre los baños de julio y rodea la fuente en las balsas.','Junio todavía es temprano.',[[8,0,'@junio','wrong'],[14,0,'@julio','flood'],[20,3,'raft','board',54]]],
 ['mojado','Saca el paño mojado del fondo, enjuágalo en la fuente y cuélgalo al sol.','El paño del tendedero ya está seco.',[[61,0,'linen','dive'],[36,3,'fountain','air'],[66,3,'linen','wrong'],[75,3,'redLine','serve']]],
 ['verano','Elige la puerta de verano y deja que el chorro te lleve al jardín.','La nieve bloquea la salida.',[[81,3,'snow','wrong'],[88,3,'sunGate','thaw'],[99,0,'fountain','spout',6]]],
 ['tiempo','Deja pasar el tiempo a la sombra y vacía el estanque al atardecer.','Descansa bajo la palmera.',[[108,6,'palm','wait',1.6],[117,0,'valve','drain']]],
 ['diecinueve','Golpea el diecinueve y salta el último chorro.','El diecinueve está entre el dieciocho y el veinte.',[[125,0,'#19','bump'],[120,0,'#20','falseBlock'],[133,0,'gust','bounce']]]]},
{name:'Las esclusas del jardín',width:139,spawn:[3,0],shelves:[[5,39,3],[55,81,3],[98,117,3],[123,139,3]],props:[[69,0,'shard'],[67,3,'dock'],[120,0,'spring']],
words:[
 ['octubre','Abre el riego de octubre y lleva la hoja caída a la superficie.','Septiembre abre el canal vecino.',[[10,0,'@octubre','flood'],[15,0,'@septiembre','wrong'],[22,0,'leaves','dive'],[33,3,'buoy','air']]],
 ['quién','¿Quién cuida las ovejas? Saluda al pastor del embarcadero.','El rey lleva corona. Busca el cayado.',[[40,3,'king','wrong'],[49,3,'shepherd','use'],[60,3,'sheep','use']]],
 ['hay','¿Hay un cofre bajo el muelle? Baja, ábrelo y sal a la otra orilla.','Busca el cofre bajo la balsa.',[[75,0,'chest','dive'],[87,3,'dock','air']]],
 ['me gusta','Di «me gusta» con una flor. Elige la rosa o el girasol y llévaselo al guía.','Puedes elegir cualquiera de las dos flores.',[[94,3,'flower','either'],[99,3,'sunflower','other'],[110,3,'wave','serve']]],
 ['ora','Ora en la terraza. Vacía el estanque o nada a la puerta de arriba. Arrodíllate.','Descansa en la terraza al otro lado de la puerta.',[[115,3,'valve','route'],[124,0,'door','exit'],[136,3,'chapel','wait',1.5]]]]}
]};
