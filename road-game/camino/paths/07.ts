import type {SidePath,Zone} from '../side.ts';
const chambers=(name:string,words:Zone['words'],props:Zone['props']=[],extra:number[][]=[]):Zone=>({
 name,words,spawn:[2,0],width:117,shelves:[[3,16,2],[18,30,2],[33,48,2],[51,63,2],[65,77,2],[80,94,2],[98,113,2],...extra],
 props:[...props,...[['la manzana','tierra'].includes(words[0][0])?3:8,26,43,56,70,87,104].map(x=>[x,0,'portal'] as [number,number,string])]});
export const twins:SidePath={id:7,name:'El Cuarto de Pasión y Paciencia',start:'La Sala del Polvo',world:'Las Salas del Intérprete',sections:[
 chambers('El cristal',[
 ['el cuadro','Recoge el cuadro y pasa por la puerta doble para colgarlo en la sala roja.','El mapa no cabe en este marco.',[[5,0,'picture','take'],[11,0,'map','wrong'],[8,0,'portal','swap',1],[23,2,'frame','serve']]],
 ['me llamo','Di «me llamo» ante el espejo y lleva tu nombre a la silla azul.','Busca tu reflejo al otro lado.',[[34,0,'mirror','use'],[43,0,'portal','swap',0],[29,2,'chair','land']]],
 ['aeropuerto','Entra al aeropuerto y alcanza el avión de la pista superior.','El coche espera fuera del aeropuerto.',[[41,0,'arch','use'],[50,0,'car','wrong'],[60,2,'plane','ferry',80]]],
 ['la hierba','Arranca la hierba y alimenta al conejo del otro lado.','La flor no es hierba.',[[92,2,'leaves','pull'],[83,2,'flower','wrong'],[87,0,'portal','swap',1],[70,2,'rabbit','serve']]],
 ['el dulce','Come el dulce y rompe las cajas saltando encima.','Ese café es amargo.',[[80,0,'candy','power'],[76,0,'coffee','wrong'],[95,0,'crate','smash'],[108,2,'crate','smash']]]],[[29,0,'shard'],[29,2,'chair']]),
 chambers('Las bandejas',[
 ['eres','Descubre quién eres. Sigue al espejo y pisa la placa al mismo tiempo.','La placa se apagó. Espera al reflejo.',[[9,2,'mirror','wait',1],[30,2,'pad','dash',5.6]]],
 ['perdón','Pide perdón por la silla caída. Vuelve a colocarla en la marca.','Acércate al vecino y saluda.',[[41,0,'neighbor','bow'],[46,0,'chair','push',54]]],
 ['el sudor','Sécate el sudor con un paño y descansa en la sala fresca.','El papel se deshace. Busca la tela.',[[65,2,'linen','take'],[74,2,'paper','wrong'],[56,0,'portal','swap',0],[43,2,'chair','wait',.9]]],
 ['coche','Llama al coche y viaja bajo las bandejas que se pliegan.','El avión vuela. El coche va por el suelo.',[[52,0,'bell','use'],[62,0,'car','ferry',92],[67,0,'plane','wrong'],[101,0,'flag','walk']]],
 ['la batalla','Acaba la batalla de los juguetes. Recoge el escudo y protege al niño.','El gorro no detiene las pelotas.',[[91,2,'crest','protect'],[83,2,'hat','wrong'],[104,0,'portal','swap',1],[114,0,'child','guard']]]]),
 chambers('El contrapeso',[
 ['la fe','Pon a prueba la fe. Salta desde el resorte hacia la bandeja sobre el agua.','Salta sobre el resorte para subir.',[[10,2,'spring','bounce'],[19,2,'star','land']]],
 ['piso','Lleva el peso al otro piso para nivelar la bandeja.','La pluma no nivela la bandeja.',[[32,0,'rock','take'],[38,0,'feather','wrong'],[43,0,'portal','swap',1],[57,0,'pad','balance'],[49,4,'stairs','land']]],
 ['la bandera','Levanta la bandera saltando en el extremo del mástil.','Sube por la bandeja que acabas de nivelar.',[[63,4,'flag','bounce'],[71,2,'pad','land']]],
 ['carta','Lleva la carta al buzón de la sala azul.','La tarjeta no tiene sello.',[[82,2,'mail','take'],[92,2,'card','wrong'],[87,0,'portal','swap',0],[66,0,'slot','serve']]],
 ['la esperanza','Lleva la luz de la esperanza a través de los espinos hasta el farol.','La llama se apaga sin la burbuja.',[[79,0,'star','protect'],[93,0,'thorn','guard'],[113,2,'darkLamp','light']]]],[[57,6,'shard'],[57,6,'chest']],[[45,65,4,5],[54,60,6,5]]),
 chambers('Los tabiques',[
 ['la manzana','Come la manzana que te hace pequeño y pasa bajo las ramas.','El dulce da fuerza. Busca la manzana.',[[8,0,'apple','tiny'],[14,0,'candy','wrong'],[22,0,'branch','crawl']]],
 ['café','Lleva café a la sala roja. Tira de la palanca y alcanza la mesa antes del cierre.','Si se cierra el tabique, tira de la palanca otra vez.',[[34,0,'coffee','take'],[43,0,'portal','swap',1],[51,0,'lever','timed'],[69,2,'table','rush']]],
 ['regalo','Saca dos estrellas del regalo y libera los globos.','La caja de madera está vacía. Busca el lazo.',[[80,0,'gift','take'],[74,0,'crate','wrong'],[93,2,'balloon','rescue'],[106,2,'balloon','rescue']]],
 ['hermana','Ayuda a tu hermana a pasar al lado tranquilo y espérala.','Vuelve a buscar a tu hermana.',[[114,0,'child','take'],[104,0,'portal','swap',0],[88,2,'chair','wait',.8]]],
 ['bueno','Haz algo bueno. Busca una venda y cura al caminante.','El paño está sucio. Recoge la venda.',[[75,0,'bandage','take'],[82,0,'linen','wrong'],[102,2,'injured','serve']]]],[[61,4,'shard']],[[53,71,4,6]]),
 chambers('Las dos sillas',[
 ['tierra','Abre un surco en la tierra. Planta la semilla y salta sobre el brote.','Las piedras no dejan crecer raíces.',[[7,0,'seed','take'],[14,0,'rock','wrong'],[25,0,'soil','plant'],[36,2,'sprout','bounce']]],
 ['principio','Vuelve al principio de la sala por el pasillo de abajo.','La silla del principio está junto a la entrada.',[[43,0,'portal','swap',1],[5,0,'chair','wait',.7]]],
 ['era','Recuerda cómo era la sala. Avanza en verde y párate en rojo.','El semáforo está rojo. Detente hasta que cambie.',[[17,0,'mirror','use'],[44,0,'signal','traffic'],[56,0,'portal','swap',0]]],
 ['hombre','Encuentra al hombre de la segunda silla y salta con él hasta la salida.','El niño espera al otro lado. Busca al hombre mayor.',[[74,2,'child','wrong'],[88,2,'neighbor','echo'],[105,2,'chair','land'],[114,0,'arch','walk']]]],[[5,0,'chair'],[105,2,'chair']])
]};
