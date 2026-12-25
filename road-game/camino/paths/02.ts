import type {SidePath} from '../side.ts';
export const market:SidePath={
 id:2,name:'La Aldea de la Moralidad',start:'El Pantano del Desánimo',world:'La Huida',
 sections:[
 {name:'La plaza del agua',width:106,spawn:[2,0],
 shelves:[[6,18,1.7],[17,25,3.3],[26,32,1.6],[39,44,1.4],[48,52,1],[55,58,1.8],[61,65,1],[67,78,2.8],[78,86,5],[92,99,1.6]],pits:[[46,63,'lake']],
 props:[[11,1.7,'crate'],[17,3.3,'apple'],[33,0,'sackMob'],[42,0,'sackMob'],[75,2.8,'spring'],[82,5,'chest']],
 words:[
 ['agua','Llena la cubeta de agua en la fuente y llévala al pozo.','El aceite no apaga el fuego.',[[8,1.7,'fountain','fill'],[14,1.7,'oil','wrong'],[25,0,'well','use']]],
 ['fuego','Lleva la cubeta hasta el fuego y vierte el agua.','Echa agua a las llamas. Puedes volver a la fuente.',[[40,1.4,'fire','pour'],[29,1.6,'ice','wrong']]],
 ['lago','Cruza el lago por las piedras. Toca la boya de la orilla.','El lago está entre los dos muelles. Vuelve a la piedra.',[[43,1.4,'lakePool','use'],[39,1.4,'reedPool','wrong'],[50,1,'stone','land'],[56,1.8,'stone','land'],[64,1,'buoy','use']]],
 ['gato','Llama al gato con leche y rebota sobre su lomo.','Ese perro prefiere un hueso.',[[69,2.8,'milk','take'],[73,2.8,'dog','wrong'],[76,2.8,'cat','bounce'],[84,5,'fish','land']]],
 ['sal','Saca la sal de la bolsa y sazona la olla y recoge la sopa del mostrador.','El azúcar se guarda para el pastel.',[[91,0,'sugar','wrong'],[95,1.6,'salt','take'],[67,0,'pot','serve'],[100,0,'soup','take']]]
 ]},
 {name:'Los hornos',width:87,spawn:[3,0],shelves:[[0,23,0],[25,34,1.6],[36,48,3.2],[48,55,1.6],[59,63,1],[66,69,1.5],[72,86,2],[10,24,5],[25,38,6.4],[39,56,6.4]],pits:[[56,71,'marsh']],
 props:[[19,0,'ladder',5],[53,1.6,'ladder',6.4],[35,0,'chest'],[69,1.5,'spring']],
 words:[
 ['piedra','Empuja la piedra hasta la placa de la panadería.','La pluma no pesa lo suficiente.',[[6,0,'feather','wrong'],[10,0,'rock','push',21]]],
 ['luz','Enciende la luz del sótano. Sube a la lámpara y cruza el desván.','El altavoz da sonido. Pulsa el interruptor.',[[29,1.6,'switch','light'],[32,1.6,'speaker','wrong'],[13,5,'lamp','land'],[46,6.4,'stairs','walk']]],
 ['pantano','Cruza el pantano sobre juncos y nenúfares.','El lodo te devuelve al horno.',[[54,1.6,'reedPool','use'],[49,1.6,'lakePool','wrong'],[61,1,'lily','land'],[67,1.5,'lily','land'],[74,2,'leaves','walk']]],
 ['buenas tardes','Di «buenas tardes» al panadero. Salta dos veces junto al panadero.','La luna ya es de noche. Busca la tarde.',[[79,2,'sunset','use'],[76,2,'wave','echo',2],[84,2,'moon','wrong']]],
 ['por favor','Pide el pan por favor. Espera y corre a la placa. Vuelve por el pan.','No lo arrebates. Espera junto al mostrador.',[[73,2,'apprentice','wait',1.15],[78,2,'guard','wrong'],[83,2,'pad','dash',3],[75,2,'bread','take']]]
 ]},
 {name:'La balanza',width:87,spawn:[2,0],shelves:[[0,28,0],[19,33,3.7,1],[23,29,6,1],[25,40,8.3,1],[35,48,2],[51,63,1],[64,77,2.7,2],[79,85,4.2]],
 props:[[26,8.3,'shard'],[29,3.7,'crate'],[46,2,'chest'],[63,1,'sackMob'],[72,2.7,'pad']],
 words:[
 ['silla','Empuja la silla y la caja sobre las dos placas de la balanza. Sube a la trampilla.','La mesa no cabe. Busca la silla.',[[6,0,'table','wrong'],[10,0,'chair','push',19],[36,0,'crate','push',44],[25,3.7,'hatch','land']]],
 ['tienda','Entra en la tienda y compra una cesta por tres monedas. Recógela en el techo.','La tienda tiene un toldo. Busca monedas en la calle.',[[37,2,'arch','wrong'],[41,2,'shop','buy',3],[32,8.3,'basket','land']]],
 ['saco','Salta sobre el saco que camina y lánzalo al blanco.','Cae sobre el saco y luego pulsa ↓ para lanzarlo.',[[54,1,'sack','catch'],[58,1,'basket','wrong'],[62,1,'target','throw']]],
 ['huevo','Lleva el huevo del nido a la sartén. Camina con cuidado.','Se rompió el huevo. Recoge otro en el nido.',[[69,2.7,'egg','take'],[73,2.7,'apple','wrong'],[76,2.7,'pan','fragile']]],
 ['trigo','Arranca el trigo y llévalo al molino.','Las hojas no sirven para hacer harina.',[[60,1,'leaves','wrong'],[52,1,'wheat','pull'],[8,0,'mill','serve']]]
 ]},
 {name:'El mercado del espejo',width:103,spawn:[3,0],shelves:[[4,13,1.3],[15,26,2.7],[29,36,1.5],[41,54,1.7],[49,62,4],[65,73,2],[77,88,3.7],[85,93,5.8],[95,103,1.8]],
 props:[[12,1.3,'crate'],[94,0,'ladder',5.8],[90,5.8,'shard'],[70,0,'ladder',2],[45,1.7,'chest']],
 words:[
 ['serpiente','Despierta a la serpiente y escapa hasta la maceta de rayas.','La serpiente te alcanzó. Salta las cajas.',[[7,1.3,'snake','chase'],[10,1.3,'rabbit','wrong'],[27,0,'pot','walk']]],
 ['este','Sal por el este. Usa el tubo para entrar en el espejo.','El oeste queda a la izquierda. Busca la E.',[[26,0,'west','wrong'],[30,1.5,'pipe','warp',98],[101,1.8,'east','use']]],
 ['naranja','Exprime una naranja y sirve el jugo.','La manzana es roja. Busca el cítrico.',[[83,3.7,'apple','wrong'],[79,3.7,'orange','take'],[66,2,'jug','serve']]],
 ['vaca','Trae hierba fresca a la vaca y recoge la leche.','El caballo no da la leche que buscamos.',[[59,4,'leaves','pull'],[51,4,'horse','wrong'],[43,1.7,'cow','serve'],[69,2,'milk','take']]],
 ['sol','Abre la puerta del sol para derretir el hielo y cruza el arco.','La luna enfría el mercado. Busca el sol.',[[35,1.5,'moonGate','wrong'],[21,2.7,'sunGate','thaw'],[6,1.3,'arch','walk']]]
 ]},
 {name:'Las dos azoteas',width:106,spawn:[2,0],shelves:[[5,19,1.8],[20,26,3],[30,45,1.5],[47,59,3.1],[60,77,1.7],[75,89,3.5],[92,104,2],[14,43,5.4],[31,46,7.3],[56,75,4.6]],
 props:[[46,0,'ladder',3.1],[85,0,'ladder',3.5],[102,2,'jar'],[94,2,'arch'],[99,2,'arch'],[97,0,'ladder',2],[71,1.7,'crate']],
 words:[
 ['espada','Lleva la espada de madera al escudo de la feria.','La bufanda va al perchero.',[[8,1.8,'scarf','wrong'],[15,1.8,'relic','take'],[43,7.3,'crest','serve']]],
 ['el barro','Haz una vasija con el barro y sécala en el horno.','La arena se deshace. Recoge el barro húmedo.',[[16,0,'sand','wrong'],[10,0,'mud','pull'],[62,4.6,'fire','serve']]],
 ['la carga','Empuja la carga hasta el montacargas.','Esa maleta es del viajero.',[[61,1.7,'bag','wrong'],[66,1.7,'crate','push',74]]],
 ['la llave','Agarra la llave de flecha y abre el arco de la aldea.','La llave cuadrada no encaja.',[[54,3.1,'squareKey','wrong'],[49,3.1,'arrowKey','take'],[97,2,'lock','unlock']]]
 ]}
 ]};
