import type {SidePath,Zone} from '../side.ts';
const forgeRoom=(name:string,words:Zone['words'],props:Zone['props']=[],high:number[][]=[]):Zone=>({
 name,spawn:[3,0],width:146,words,shelves:[[0,29,3],[32,56,3],[59,82,3],[85,109,3],[112,146,3],...high],
 props:[...props,[16,0,'ladder',3],[55,0,'ladder',3],[108,0,'ladder',3],...[23,47,72,98,122,137].map(x=>[x,3,'burner'] as [number,number,string])]});
export const forge:SidePath={id:8,name:'El Fuego tras el Muro',start:'El Cuarto de Pasión y Paciencia',world:'Las Salas del Intérprete',sections:[
 forgeRoom('Las chimeneas',[
 ['jardín','Planta un jardín sobre la galería y rebota en la primera flor.','El carbón es para el fuego. Busca la semilla.',[[7,0,'seed','take'],[11,0,'rock','wrong'],[17,3,'soil','plant'],[26,3,'flower','bounce']]],
 ['uno','Salta y golpea el bloque con el número uno por debajo. Sube al tambor.','Cuenta un solo punto. Golpea el bloque desde abajo.',[[35,0,'#1','bump'],[41,0,'#2','falseBlock'],[51,3,'drum','land']]],
 ['sábado','Elige sábado en el calendario y sube al timbre.','El domingo viene después. Busca el sábado.',[[62,0,'@sábado','date',3],[67,0,'@domingo','wrong'],[74,3,'bell','bounce']]],
 ['escuela','Lleva el libro a la escuela y alcanza la estrella de la clase.','El hotel es para dormir. Busca la escuela.',[[85,0,'book','take'],[92,0,'hotel','wrong'],[102,0,'school','serve'],[118,3,'star','land']]],
 ['estudiante','Muestra al estudiante cómo saltar la última rejilla y acompáñalo al pupitre.','Salta dos veces con el estudiante.',[[128,3,'child','echo'],[143,3,'table','walk']]]],[[24,0,'shard']]),
 forgeRoom('Los pasillos paralelos',[
 ['hace viento','Cuando hace viento, salta dentro de la corriente para alcanzar la veleta.','La piedra no se mueve. Sigue las cintas.',[[10,0,'gust','bounce'],[20,0,'rock','wrong'],[26,3,'flag','land']]],
 ['ocho','Busca el ocho y salta bajo el bloque. Rompe el ladrillo del pasillo.','El tres tiene dos lados abiertos. Busca el ocho.',[[35,0,'#8','bump'],[41,0,'#3','falseBlock'],[50,0,'brick','bump']]],
 ['fecha','Marca la fecha de la carta en el calendario. Sube hasta el buzón.','La carta dice catorce de mayo.',[[61,0,'@14 MAY','take'],[68,0,'@14 JUN','wrong'],[78,0,'@14 MAY','date',3],[89,3,'slot','walk']]],
 ['teléfono','Sigue el sonido del teléfono y descuelga antes de la última llamada.','La campana no recibe llamadas.',[[100,3,'bell','wrong'],[107,3,'phone','use'],[119,3,'neighbor','walk']]],
 ['cámara','Toma la cámara y fotografía a la paloma al pasar.','El telescopio no guarda fotos.',[[126,0,'camera','take'],[131,0,'scope','wrong'],[139,0,'dove','bird']]]]),
 forgeRoom('El torno de barro',[
 ['tienes','¿Tienes una vasija? Ponla en la cinta y pulsa ↓ cuando esté sobre la rejilla.','Otra vasija espera junto a la cinta. Suelta sobre la marca.',[[7,0,'pot','take'],[14,0,'belt','belt',27],[32,0,'tunnel','walk']]],
 ['once','Golpea el once. Rebota sobre los dos tambores del horno.','El once tiene dos unos juntos.',[[38,0,'#11','bump'],[44,0,'#1','falseBlock'],[53,3,'drum','bounce'],[64,3,'drum','bounce']]],
 ['junio','Gira el calendario hasta junio para activar el elevador de verano.','Julio llega después de junio.',[[71,0,'@julio','wrong'],[78,0,'@junio','date',3],[90,3,'sunrise','land']]],
 ['hospital','Recoge las vendas y entra al hospital por la cruz. Cura al paciente.','El libro es para la escuela.',[[101,0,'bandage','take'],[95,0,'book','wrong'],[111,0,'hospital','use'],[119,3,'injured','serve']]],
 ['nublado','Deja el cielo nublado soltando vapor. Sube por la nube hasta la salida.','El sol se esconde tras las nubes.',[[129,0,'lever','use'],[133,0,'cloud','bounce'],[143,3,'cloud','land']]]],[[29,0,'shard']]),
 forgeRoom('La cámara de hielo',[
 ['salud','Lleva salud a los viajeros. Abre el botiquín y libera los dos globos.','La vasija no tiene vendas.',[[8,0,'hospital','take'],[14,0,'pot','wrong'],[23,3,'balloon','rescue'],[34,3,'balloon','rescue']]],
 ['dieciocho','Golpea el dieciocho y aterriza en la placa detrás del fuego.','Busca el uno seguido de un ocho.',[[44,0,'#18','bump'],[51,0,'#81','falseBlock'],[60,3,'pad','land']]],
 ['septiembre','Elige septiembre y sube al tejado por el elevador.','Elige el mes que viene después de agosto.',[[68,0,'@agosto','wrong'],[75,0,'@septiembre','date',6],[89,6,'chimney','land']]],
 ['oscuro','Ilumina el pasadizo oscuro. Enciende la antorcha del fondo.','Usa la lámpara, no la sombra.',[[102,0,'darkLamp','light'],[112,0,'fire','use']]],
 ['invierno','Trae el invierno al depósito. Congela el agua y frena en la placa.','El sol derrite el hielo. Busca la nieve.',[[119,0,'snow','freeze'],[125,0,'sunset','wrong'],[140,0,'pad','stop']]]],[[83,6,'shard']],[[72,93,6]]),
 forgeRoom('Las tres válvulas',[
 ['bebé','Recoge la manta, cierra la primera válvula y abriga al bebé.','El papel no abriga al bebé.',[[7,0,'linen','take'],[13,0,'paper','wrong'],[20,3,'valve','valve',1],[31,0,'baby','serve']]],
 ['dónde','¿Dónde está la segunda válvula? Sigue la flecha hacia arriba y ciérrala.','La otra flecha baja al sótano.',[[41,0,'north','climb',3],[47,0,'south','wrong'],[56,3,'valve','valve',2]]],
 ['cuál','¿Cuál de las dos llaves abre el paso? Elige la cuadrada y gira la tercera válvula.','La llave de flecha no encaja.',[[66,0,'arrowKey','wrong'],[73,0,'squareKey','take'],[87,3,'valve','valve',4]]],
 ['papá','Llama a papá. Salta con él y apaga la última llama.','Espera a papá junto a la palanca.',[[100,3,'neighbor','echo'],[113,3,'lever','cool']]],
 ['paz','Devuelve la paz al patio. Lleva la paloma hasta su nido y descansa.','El cuervo prefiere la torre.',[[120,0,'crow','wrong'],[126,0,'dove','take'],[136,3,'nest','serve'],[144,3,'chair','wait',1]]]])
]};
