import type {Beat,Course,Move} from '../route.ts';
const m=(z:number,x:number,art:string,move:Move='touch',after='',height=0):Beat=>({z,x,art,move,after,height});
const bad=(z:number,x:number,art:string)=>m(z,x,art,'miss');
export const marsh:Course={
 id:1,name:'El Pantano del Desánimo',start:'El Campo del Evangelista',world:'La Huida',
 sections:['Los troncos','La balsa','Dos corrientes','El lodazal','La orilla'],
 words:[
 ['pan','Recoge el pan. Toca para lanzar migas a los patos.','Los patos comen pan. Lánzalo por el centro.',[m(9,-1.5,'bread','touch','bread'),bad(9,1.5,'milk'),m(21,0,'duck','toss','flock')]],
 ['árbol','Riega el árbol pequeño. Salta a su rama.','El cactus no tiene ramas. Busca el tronco del árbol.',[m(10,1.4,'sapling','press','grow'),bad(10,-1.5,'cactus'),m(20,1.4,'branch','jump','wood')]],
 ['oveja','Guía a la oveja al corral. Pasa por la cerca baja.','La vaca se queda en el prado. Busca la lana blanca.',[m(8,-1.5,'sheep','touch','sheep'),bad(8,1.5,'cow'),m(17,0,'rail','jump','leap'),m(24,1.5,'pen','wide','pen')]],
 ['blanco','Salta para izar la vela de color blanco.','La vela violeta te aleja del muelle.',[m(14,1.6,'whiteSail','jump','sail'),bad(14,-1.6,'purpleSail')]],
 ['planta','Tira de la planta y trasplántala al islote.','Tira hacia abajo junto a las hojas, no junto a las piedras.',[m(10,-1.45,'leaves','press','plant'),bad(10,1.45,'stone'),m(20,1,'soil','deliver','bloom')]],
 ['queso','Salta hacia el queso y dáselo al ratón del muelle.','El ratón quiere la cuña amarilla.',[m(9,1.6,'cheese','jump','cheese',.9),bad(9,-1.6,'bread'),m(20,-1,'mouse','deliver','sail')]],
 ['bosque','Mantén el rumbo bajo los árboles del bosque.','Busca la sombra de los pinos.',[m(8,-1.6,'pine','wide','shade'),m(14,-.4,'pine','wide','shade'),m(21,1.2,'pine','wide','shade')]],
 ['buenos días','Di «buenos días» al amanecer. Salta al salir el sol.','La luna sale de noche. Busca el sol.',[m(15,-1.55,'sunrise','jump','dawn'),bad(15,1.55,'moon')]],
 ['hasta luego','Dile «hasta luego» a la barquera y vuelve a su embarcadero.','Frena con la barquera y regresa a su bandera.',[m(8,1.5,'woman','press','wave'),m(15,-1,'buoy','wide','turn'),m(23,1.5,'flag','wide','home')]],
 ['mesa','Sirve la comida. Lanza el pan sobre la mesa.','La silla es para sentarse. Apunta a la mesa.',[m(7,0,'bread','touch','bread'),m(21,1.6,'table','toss','meal'),bad(21,-1.6,'chair')]],
 ['puerta','Abre la puerta de la esclusa para bajar el agua.','La ventana no vacía el canal. Baja el pestillo de la puerta.',[m(10,-1.6,'sluice','press','drain'),bad(10,1.6,'window'),m(20,0,'arch','door','pass')]],
 ['cesta','Zambúllete hasta la cesta y llévala al muelle.','Sumérgete con ↓ y toca para salir a la superficie.',[m(11,1,'basket','dive','basket'),m(21,-1,'dock','surface','dry')]],
 ['fruta','Atrapa la fruta que cae y llévala al puesto.','Solo recogemos fruta. Salta hacia la manzana.',[m(11,-1.4,'apple','jump','apple',.75),bad(11,1.4,'cheese'),m(21,1,'table','deliver','meal')]],
 ['hielo','Toca el hielo, deslízate y frena en la boya.','El fuego derrite el hielo. Frena con ↓ junto a la boya.',[m(8,1.6,'ice','touch','ice'),bad(8,-1.6,'fire'),m(21,-1,'buoy','press','stop')]],
 ['sur','Traza el rumbo al sur. Reúne S, U y R en orden.','Sigue las letras de SUR. La N marca el norte.',[m(8,-1.6,'S','touch','S'),bad(8,1.6,'N'),m(15,0,'U','jump','SU'),m(22,1.5,'R','touch','SUR')]],
 ['cueva','Bucea por la entrada de la cueva y sal por el claro.','Busca la abertura oscura bajo el agua.',[m(10,-1.5,'grotto','dive','cave'),bad(10,1.5,'stone'),m(21,1,'sunrise','surface','dawn')]],
 ['negro','Busca el color negro y deja dos huellas de tinta.','La tinta violeta no sirve. Busca la tinta negra.',[m(8,1.5,'ink','dip','ink'),bad(8,-1.5,'purple'),m(15,0,'paper','dip','print'),m(22,-1,'paper','dip','print')]],
 ['caballo','Monta el caballo de un salto y salta la valla.','El buey no galopa. Busca al caballo con crin.',[m(9,-1.6,'horse','jump','horse'),bad(9,1.6,'cow'),m(22,1,'rail','jump','gallop')]],
 ['pájaro','Frena bajo el pájaro y llévalo a su nido.','La mariposa no necesita nido.',[m(9,1.6,'dove','press','dove'),bad(9,-1.6,'butterfly'),m(19,-1.3,'nest','jump','nest')]],
 ['flor','Saca la semilla y cultiva una flor junto al agua.','Plántala en tierra húmeda y salta a la flor.',[m(7,0,'leaves','press','seed'),m(15,1.4,'soil','deliver','bloom'),m(22,1.4,'flower','jump','bounce')]],
 ['playa','Desembarca en la playa de arena y recoge la concha.','Evita las piedras. Sigue la arena clara.',[m(11,-1.5,'sand','dip','beach'),bad(11,1.5,'stone'),m(19,-1,'shell','press','shell')]],
 ['montaña','Escala la montaña por las dos rocas nevadas.','Salta de la roca blanca a la cima.',[m(10,1.3,'snow','jump','bounce'),m(20,-1.4,'mount','jump','summit')]],
 ['el mosquito','El mosquito te sigue. Espántalo y escapa bajo el agua.','El mosquito te sigue. Sumérgete después de saltar.',[m(10,0,'mosquito','jump','swarm'),m(21,1,'pool','dive','escape')]],
 ['tren','Haz sonar el silbato y sube al tren de la orilla.','Tira hacia abajo y salta al vagón.',[m(8,-1,'whistle','press','train'),m(20,1,'engine','jump','ride')]],
 ['la bota','Ponte la bota y pisa el último charco de barro.','El sombrero no protege los pies. Busca la bota.',[m(10,1.5,'boot','touch','boot'),bad(10,-1.5,'hat'),m(20,-1.45,'mud','dip','safe')]]
 ],
 extras:[[1,3,1.45,'hollow'],[2,3,-1.3,'log'],[4,3,1.45,'log'],[6,3,-1,'raft'],[8,3,-1,'raft'],[10,4,1,'raft'],[11,4,-1,'raft'],[12,3,1,'raft'],[12,6,1,'buoyShard'],[13,3,0,'raft'],[15,4,1.5,'debris'],[16,4,-1.6,'island'],[17,3,1.4,'debris'],[19,3,-1,'debris'],[20,4,1,'stone'],[21,3,-1,'stone'],[22,3,0,'stone'],[23,3,-1.4,'log'],[24,4,1.5,'log']]
}
