import type {SidePath} from '../side.ts';
export const sinai:SidePath={
id:3,name:'El Monte Sinaí',start:'La Aldea de la Moralidad',world:'La Huida',
sections:[
{name:'La escalinata del perro',width:34,spawn:[2,0],
 shelves:[[0,10,0],[8,11,3.4,4],[1,5,2.3],[5,9,4.5],[10,20,6.7],[20,23,8.7],[25,28,10.3],[30,34,12],[23,31,14.2],[17,24,16.4],[9,18,18.6],[2,10,20.7],[2,33,28]],
 props:[[13,6.7,'shard'],[2,2.3,'chest'],[21,8.7,'dock'],[6,20.7,'chain',28],[31,28,'moon']],
 words:[
 ['perro','Llama al perro. Mantén ↓ y salta al muro o usa los escalones. Rebota en su lomo.','El gato duerme. Silba para llamar al perro.',[[4,0,'whistle','use'],[8,0,'cat','wrong'],[18,6.7,'dog','bounce']]],
 ['río','Sube por las piedras del río hasta la otra orilla.','El hielo se rompe. Busca piedras secas.',[[21,8.7,'stone','land'],[26,10.3,'stone','land'],[32,12,'dock','land']]],
 ['azul','Moja el pincel en azul y enciende tres faroles al saltar.','El rojo es para el fuego. Elige el azul.',[[30,12,'blueDye','take'],[33,12,'redDye','wrong'],[27,14.2,'darkLamp','paint'],[20,16.4,'darkLamp','paint'],[12,18.6,'darkLamp','paint']]],
 ['oeste','Busca el oeste y trepa por la cadena. Vuelve de la bandera a la campana.','El este mira al sol naciente.',[[15,18.6,'east','wrong'],[6,20.7,'west','climb',28],[23,28,'flag','walk'],[4,28,'bell','use']]],
 ['buenas noches','Da las buenas noches al centinela. Repite sus dos saltos.','Salta dos veces junto al centinela de la luna.',[[28,28,'guard','echo',2]]]]},
{name:'El contrafuerte',width:37,spawn:[34,0],
 shelves:[[0,37,0],[13,26,2.2,4],[2,11,2.1],[11,17,4.3],[18,29,6.3],[28,37,8.4],[19,30,10.5],[12,24,12.6],[1,16,14.7],[8,17,16.8],[18,27,18.9],[26,37,21],[9,29,23],[0,13,25]],
 props:[[19,0,'fall',13],[3,2.1,'shard'],[14,4.3,'chest'],[26,10.5,'fall',23],[11,14.7,'mana']],
 words:[
 ['gracias','Dale las gracias al guía. Corre a la otra placa mientras él pisa la suya.','El guía soltó la placa. Espera a su señal.',[[31,0,'wave','wait',.7],[7,0,'pad','dash',6.2]]],
 ['camino','Sigue el camino de piedras claras por encima del barranco.','Las espinas cortan el camino. Sube a la piedra.',[[9,2.1,'sign','use'],[12,0,'thorn','wrong'],[15,4.3,'stone','land'],[23,6.3,'stone','land'],[34,8.4,'flag','walk']]],
 ['cama','Busca la cama bajo la roca y descansa hasta el anochecer.','En la silla no puedes dormir. Busca la cama.',[[30,8.4,'chair','wrong'],[23,10.5,'bed','wait',1.8]]],
 ['moneda','Activa el imán y atrae cinco monedas de cobre.','Las fichas de piedra no son monedas.',[[5,14.7,'magnet','take'],[9,14.7,'rock','wrong'],[11,16.8,'coin','attract'],[15,16.8,'coin','attract'],[20,18.9,'coin','attract'],[24,18.9,'coin','attract'],[32,21,'coin','attract']]],
 ['pared','Recoge la bomba de luz y rompe la pared agrietada.','Las tablas cubren el techo. Busca las grietas.',[[27,23,'sparkBomb','take'],[17,23,'boards','wrong'],[6,25,'cracked','blast']]]]},
{name:'La chimenea del maíz',width:39,spawn:[2,0],
 shelves:[[0,39,0],[19,25,3.6,4],[26,38,2.2],[10,38,9.5],[0,10,11.6],[5,14,13.7],[16,20,16.6],[23,27,19.4],[29,39,22.1],[5,35,24.3],[0,14,26.4],[12,23,28.5],[22,33,30.6],[31,39,32.7]],
 props:[[28,2.2,'chain',9.5],[36,2.2,'lift',9.5],[15,0,'chest']],
 words:[
 ['miel','Come miel y rompe tres cajas de un salto.','El aceite no te da fuerza.',[[5,0,'honey','power'],[8,0,'oil','wrong'],[12,0,'crate','smash'],[19,0,'crate','smash'],[24,0,'crate','smash']]],
 ['plato','Sube en el elevador o por la cadena. Llena el plato y lánzalo desde la raya hasta el carro.','Prueba otra vez desde la raya dorada.',[[33,9.5,'plate','take'],[24,9.5,'soup','dish'],[12,9.5,'wagon','toss',18]]],
 ['maíz','Planta maíz y rebota en los tres brotes.','El trigo no produce mazorcas.',[[4,11.6,'corn','plant'],[8,11.6,'wheat','wrong'],[11,13.7,'sprout','bounce'],[18,16.6,'sprout','bounce'],[25,19.4,'sprout','bounce'],[34,22.1,'corn','land']]],
 ['roca','Empuja la roca a la izquierda hasta la placa.','La piedra debe quedar sobre la placa.',[[31,24.3,'rock','push',10]]],
 ['desierto','Atraviesa el desierto de arena por los tres oasis.','El cactus pincha. Busca las palmeras.',[[5,26.4,'sand','use'],[8,26.4,'cactus','wrong'],[16,28.5,'palm','land'],[26,30.6,'palm','land'],[36,32.7,'palm','land']]]]},
{name:'La senda oculta',width:39,spawn:[2,7],
 shelves:[[8,20,4.5,4],[0,20,7],[20,29,9.1],[30,39,11.2],[28,36,4],[16,29,2],[0,17,0],[1,14,9.2],[14,22,11.3],[23,32,13.4],[30,39,15.5],[20,32,17.6],[9,21,19.7,3],[1,10,21.8,3],[5,35,24]],
 props:[[21,9.1,'fall',18],[33,4,'chest'],[5,0,'chain',9.2],[16,11.3,'crate'],[24,13.4,'crate']],
 words:[
 ['santuario','Entra al santuario de la cumbre y salta hasta la estrella.','Esa casa no tiene campana. Busca el santuario.',[[7,7,'house','wrong'],[17,7,'chapel','use'],[26,9.1,'bell','use'],[35,11.2,'star','land']]],
 ['morado','Baja por detrás de las rocas. Mezcla rojo y azul para pintar de morado los faroles.','El amarillo con azul da verde.',[[33,4,'redDye','take'],[29,4,'yellowDye','wrong'],[26,2,'blueDye','mix'],[23,2,'darkLamp','paint'],[13,0,'darkLamp','paint'],[6,0,'darkLamp','paint']]],
 ['león','Sube la cuerda. Despierta al león y salta la carga hasta el refugio.','El león te alcanzó. Corre y salta al ver las cajas.',[[5,0,'chain','climb',9.2],[10,9.2,'lion','chase'],[19,11.3,'crate','land'],[26,13.4,'crate','land'],[36,15.5,'grotto','walk']]],
 ['luna','Gira la luna para iluminar los peldaños secretos.','El sol ha desaparecido. Busca la luna.',[[32,15.5,'sunset','wrong'],[24,17.6,'moon','light'],[14,19.7,'steps','land'],[4,21.8,'steps','land']]],
 ['libro','Saca el libro y entrégalo a la paloma cuando pase a tu lado.','Acércate a la paloma con el libro.',[[8,24,'book','take'],[30,24,'dove','bird']]]]},
{name:'El balcón del trueno',width:40,spawn:[2,0],
 shelves:[[0,9,0],[31,40,0],[35,40,3.5,4],[24,35,2.1],[15,23,4.2,3],[6,15,6.3,3],[0,8,8.4],[5,18,10.5],[17,28,12.6],[27,40,14.7],[7,34,16.8],[2,38,25]],
 pits:[[9,31,'lake']],props:[[9,16.8,'lift',25],[33,16.8,'shard'],[38,0,'chest']],
 words:[
 ['barco','Toca la campana y cruza el lago en barco hasta el puerto.','Vuelve al embarcadero para llamar al barco.',[[6,0,'bell','use'],[8,0,'boat','ferry',33],[36,0,'dock','walk']]],
 ['parque','Abre el parque y sube hasta el banderín de los pinos.','La puerta seca lleva al desierto.',[[32,2.1,'cactus','wrong'],[27,2.1,'gate','light'],[19,4.2,'pine','land'],[10,6.3,'pine','land'],[4,8.4,'flag','land']]],
 ['la ayuda','Da la ayuda que piden. Lanza una estrella a cada globo para liberar a los viajeros.','Busca a los dos viajeros en el aire.',[[13,10.5,'star','take'],[22,12.6,'balloon','rescue'],[31,14.7,'balloon','rescue']]],
 ['la flecha','Sigue la flecha hacia arriba. Acciona la manivela y sube hasta la cima. Pasa la bandera y toca la campana.','La otra flecha apunta hacia el lago.',[[26,16.8,'south','wrong'],[16,16.8,'north','use'],[9,16.8,'lift','climb',25],[35,25,'flag','walk'],[8,25,'bell','use']]]]}
]};
