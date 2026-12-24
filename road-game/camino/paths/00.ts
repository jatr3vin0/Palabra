import type {Course,Beat,Move} from '../route.ts';
const p=(z:number,x:number,art:string,move:Move='touch',after='',height=0):Beat=>({z,x,art,move,after,height});
const no=(z:number,x:number,art:string)=>p(z,x,art,'miss');
export const yard:Course={
 id:0,name:'El Campo del Evangelista',world:'La Huida',start:'La Ciudad de la Destrucción',
 sections:['El tendedero','Los tejados','El huerto','El pozo','La cerca'],
 words:[
 ['casa','Entra en la casa de la tejedora.','Ese es el castillo. Busca el tejado rojo.',[p(16,-1.55,'house','door','openHouse'),no(16,1.6,'castle')]],
 ['rojo','Tiñe la ropa de rojo. Cruza la tina y pasa bajo las sábanas.','El azul no sirve para la fiesta.',[p(11,1.65,'redDye','dip','paint'),no(11,-1.65,'blueDye'),p(17,0,'linen','wide','redLine'),p(22,-1,'linen','wide','redLine')]],
 ['hola','Salta para decir hola cuando tu amiga levante la mano.','¡No te duermas! Salta frente a tu amiga.',[p(16,0,'woman','jump','wave'),no(16,2,'bed')]],
 ['adiós','Di adiós al vecino. Baja la mano y sal por la derecha.','El vecino espera tu despedida. Desliza hacia abajo.',[p(10,-1,'neighbor','press','wave'),p(20,1.5,'gate','door','leave'),no(20,-1.5,'house')]],
 ['leche','Bebe la leche y derriba las cajas de un empujón.','El cántaro azul lleva agua.',[p(9,1.45,'milk','touch','strong'),no(9,-1.45,'jug'),p(18,0,'stack','smash','chips')]],
 ['castillo','Salta al castillo. Entra por la torre.','La casa no tiene almenas.',[p(12,-1.6,'castle','jump','tower'),no(12,1.6,'house')]],
 ['verde','Pisa las dos tejas verdes para encender la veleta.','Las tejas rojas apagan la veleta.',[p(9,-1.45,'greenTile','dip','light'),no(9,1.45,'redTile'),p(20,1.45,'greenTile','dip','spin'),no(20,-1.45,'redTile')]],
 ['campo','Cruza el campo de trigo por el surco entre las espigas.','Sigue el trigo, lejos de las chimeneas.',[p(10,1.5,'wheat','wide','seed'),no(10,-1.7,'chimney'),p(20,-1.35,'wheat','wide','seed'),no(20,1.7,'chimney')]],
 ['mucho gusto','Frena junto al aprendiz, dale la mano y dile «mucho gusto».','¡Más despacio! Desliza hacia abajo junto al aprendiz.',[p(15,1,'apprentice','press','shake')]],
 ['olla','Lleva la olla hasta el fuego para preparar la sopa.','Esa es una cesta. La sopa necesita una olla.',[p(9,-1.55,'pot','touch','pot'),no(9,1.55,'basket'),p(20,1,'fire','deliver','soup')]],
 ['ventana','Salta por la ventana abierta del granero.','Por la puerta no. Salta al marco de la ventana.',[p(15,1.4,'window','jump','breeze'),no(15,-1.4,'door')]],
 ['uva','Recoge la uva de la parra y písala en el barril.','Es una manzana. Busca el racimo morado.',[p(9,-1.5,'grape','jump','grape',.9),no(9,1.5,'apple'),p(20,1,'barrel','dip','juice')]],
 ['barro','Deja huellas en el barro sin pisar la hierba.','En la hierba no quedan huellas.',[p(8,-1.5,'mud','dip','mud'),p(14,0,'mud','dip','mud'),p(20,1.5,'mud','dip','mud')]],
 ['norte','Busca la N y salta hacia el norte.','La S señala el sur. Busca la N.',[p(14,1.6,'north','jump','wind'),no(14,-1.6,'south')]],
 ['colina','Sube por la colina y recoge la bandera de la cima.','El camino bajo rodea la colina.',[p(8,-1.5,'hill','wide','climb'),p(19,-1.5,'flag','touch','claim')]],
 ['ciudad','Entra en la ciudad por la muralla de las tres torres.','Una casa aislada no es una ciudad.',[p(17,1.55,'city','door','city'),no(17,-1.55,'house')]],
 ['amarillo','Busca el bote amarillo y pinta la señal del pozo.','El azul marca el río. Busca el amarillo.',[p(9,1.5,'yellowDye','dip','yellow'),no(9,-1.5,'blueDye'),p(19,-1,'sign','deliver','mark')]],
 ['pez','Saca al pez de la red y devuélvelo al agua.','La mariposa vuela. Busca la red con el pez.',[p(9,-1.5,'fish','press','fish'),no(9,1.5,'butterfly'),p(20,1.55,'pool','deliver','splash')]],
 ['paloma','Sigue a la paloma blanca hasta su nido.','El ave oscura es un cuervo.',[p(8,1.5,'dove','wide','guide'),no(8,-1.5,'crow'),p(15,0,'dove','wide','guide'),p(22,-1.65,'nest','touch','nest')]],
 ['estrella','Alcanza la estrella y atraviesa las espinas con su luz.','Salta hasta la estrella antes de cruzar.',[p(10,1,'star','jump','aura',1),p(20,0,'thorn','shield','spark')]],
 ['corona','Ponte la corona y saluda al rey con una reverencia.','Es un sombrero. La corona tiene tres puntas.',[p(8,-1.5,'crown','touch','crown'),no(8,1.5,'hat'),p(20,1,'king','press','bow')]],
 ['puente','Baja la palanca y cruza el puente de madera.','El puente está a la izquierda. Baja la palanca.',[p(9,-1.45,'lever','press','bridge'),p(19,-1.45,'bridge','wide','cross')]],
 ['la niebla','Enciende el farol para disipar la niebla.','La niebla sigue ahí. Salta hacia el farol encendido.',[p(11,1.5,'lamp','jump','clear'),no(11,-1.5,'darkLamp'),p(21,0,'stairs','wide','step')]],
 ['la campana','Haz sonar la campana de un salto.','Ese es el tambor. La campana cuelga de la viga.',[p(16,-1.5,'bell','jump','ring',.9),no(16,1.5,'drum')]],
 ['el guardia','El guardia tiene la llave. Pídesela y abre la cerca del campo.','El aprendiz no tiene la llave. Busca al guardia.',[p(8,1.6,'guard','press','key'),no(8,-1.6,'apprentice'),p(20,0,'lock','deliver','unlock')]]
 ],
 // [word index, offset along its approach, lateral distance, prop, height]
 extras:[
 [0,5,1.6,'crate'],[0,8,1.6,'crate'],[1,3,-1.6,'spring'],[1,6,-1.6,'shard',2.3],
 [2,5,-2,'chest'],[3,3,2,'crate'],[4,24,-1,'ramp'],[5,20,1.5,'boards'],[5,23,1.5,'shard',1.5],
 [6,3,-1.5,'skylight'],[7,3,2,'mana'],[8,5,-1,'crate'],[9,24,1.6,'spring'],
 [10,5,-1.6,'bug'],[11,3,1,'stump'],[12,3,-1,'bug'],[13,4,-1.5,'spring'],[14,2,-1.6,'bug'],
 [15,3,-1.6,'chest'],[16,24,-1.45,'well'],[18,2,1,'mana'],[19,3,-1,'crate'],
 [20,3,-1,'spring'],[21,3,1.55,'crate'],[22,3,-1,'boards'],[23,5,1.6,'spring'],[24,3,-1,'chest']
 ]
};
