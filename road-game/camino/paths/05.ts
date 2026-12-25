import type {SidePath, Zone} from '../side.ts';
const court=(name:string,spawn:number[],words:Zone['words'],props:Zone['props']=[]):Zone=>({
 name,spawn,width:68,words,props:[...props,[4,0,'chain',4],[63,4,'chain',8],[31,0,'ladder',4],[39,4,'lift',8]],
 shelves:[[0,68,0],[0,68,4],[0,68,8],[2,11,2],[55,66,6],[30,39,10.2],[57,67,10.2]]});
export const interpreter:SidePath={id:5,name:'La Casa del Intérprete',world:'Las Salas del Intérprete',start:'La Puerta Estrecha',sections:[
 court('Las tres puertas',[2,0],[
 ['avión','Toca el timbre y vuela sobre la fuente en el avión de madera.','El barco necesita agua. Elige las alas.',[[7,0,'bell','use'],[10,0,'plane','ferry',42],[14,0,'boat','wrong'],[48,0,'arch','walk']]],
 ['la cadena','Busca el eslabón en el cofre y repara la cadena de la primera puerta.','La llave abre una celda. Busca el eslabón.',[[53,0,'chest','link'],[55,0,'key','wrong'],[24,0,'chain','latch',1]]],
 ['la escoba','Recoge la escoba y barre el polvo de las dos entradas.','La pluma no limpia el suelo.',[[18,0,'broom','take'],[14,0,'feather','wrong'],[34,0,'dust','sweep'],[51,0,'dust','sweep']]],
 ['la fuente','Llena una cubeta en la fuente y riega las flores del patio.','La jarra está vacía. Busca el agua que brota.',[[34,0,'fountain','fill'],[40,0,'jug','wrong'],[21,0,'plant','pour']]],
 ['hotel','Entra al hotel por la puerta con cama y salta hacia la estrella.','La puerta de los libros va a la biblioteca.',[[32,0,'book','wrong'],[49,0,'hotel','latch',2],[59,4,'star','land']]]],[[3,0,'shard'],[44,0,'crate']]),
 court('El balcón de las visitas',[59,4],[
 ['usted','Salude de usted al visitante. Haga dos reverencias con ↓.','Espera a que el visitante responda al saludo.',[[46,4,'guard','bow'],[46,4,'guard','bow']]],
 ['la celda','Baja al sótano. Saca la llave y abre la celda del músico.','La llave redonda no encaja. Busca la de flecha.',[[28,0,'arrowKey','take'],[23,0,'key','wrong'],[8,0,'cell','free']]],
 ['fiesta','Sube por la placa o la cadena. Haz sonar las campanas para la fiesta.','Salta bajo las campanas de la galería.',[[12,0,'pad','choice',4],[21,4,'bell','bounce'],[33,4,'bell','bounce'],[43,4,'balloon','land']]],
 ['el casco','Ponte el casco para pasar bajo las tejas que caen.','El sombrero de paja no protege la cabeza.',[[54,4,'helm','protect'],[48,4,'hat','wrong'],[63,4,'rock','guard']]],
 ['la biblioteca','Entra en la biblioteca. Devuelve el libro al estante alto.','Esa puerta lleva al hotel.',[[49,4,'hotel','wrong'],[34,4,'library','latch',4],[22,4,'book','take'],[19,8,'library','serve']]]],[[14,0,'chest']]),
 court('El elevador del reloj',[19,8],[
 ['baño','Baja al baño y abre la llave del agua hasta llenar la tina.','El dormitorio no tiene agua.',[[29,4,'bed','wrong'],[20,4,'bath','use'],[23,4,'lever','wait',1.4]]],
 ['el murciélago','El murciélago busca la sombra. Cierra las cortinas y guíalo hasta la viga.','La paloma prefiere la luz.',[[8,4,'window','light'],[17,4,'bat','take'],[22,4,'dove','wrong'],[31,4,'boards','serve']]],
 ['el anillo','Usa el taburete para tirar de la palanca. Sube y busca el anillo en el cofre.','El collar pertenece al músico. Busca el aro de oro.',[[19,4,'stool','take'],[38,4,'lever','stool'],[39,4,'lift','climb',8],[57,8,'chest','open'],[45,8,'ring','take']]],
 ['correo','Lleva el correo al palomar y entrégaselo a la paloma.','El libro es para la biblioteca.',[[28,8,'mail','take'],[34,8,'book','wrong'],[16,8,'dove','bird']]],
 ['tarjeta','Estampa la tarjeta y pásala por la ranura del elevador.','La carta de correo no es una tarjeta.',[[22,8,'card','take'],[27,8,'mail','wrong'],[52,8,'stamp','stamp'],[39,8,'slot','latch',8]]]],[[35,10.2,'shard']]),
 court('La ventana compartida',[39,8],[
 ['la mariposa','Sigue a la mariposa por la galería alta hasta la flor.','La abeja vuelve al panal. Sigue las alas de colores.',[[29,8,'bee','wrong'],[34,10.2,'butterfly','land'],[19,8,'butterfly','walk'],[13,8,'flower','land']]],
 ['la zanahoria','Arranca la zanahoria y dásela al conejo junto a la ventana.','El trigo no es la raíz naranja.',[[18,4,'carrot','pull'],[11,4,'wheat','wrong'],[32,4,'rabbit','serve']]],
 ['lo siento','Di «lo siento» y arregla el jarrón roto antes de que caiga el último trozo.','Recoge primero los pedazos y corre al pedestal.',[[48,4,'jar','wait',.65],[23,4,'table','dash',6.4]]],
 ['padre','Llama al elevador con la cuerda y lleva al niño hasta su padre.','La puerta sigue abierta. Vuelve por el niño.',[[12,4,'child','take'],[39,4,'chain','climb',8],[61,8,'neighbor','serve']]],
 ['música','Salta de nota en nota para completar la música de la sala.','Escucha la nota y salta al siguiente instrumento.',[[53,8,'violin','bounce'],[27,8,'drum','bounce'],[18,8,'bell','bounce']]]],[[42,4,'chest']]),
 court('El taller del amanecer',[18,8],[
 ['amor','Muestra amor a los viajeros. Comparte el pan y libera sus globos.','Busca la cesta de pan para los dos viajeros.',[[22,8,'bread','take'],[47,8,'balloon','rescue'],[62,8,'balloon','rescue']]],
 ['día','Elige el día para derretir el hielo del taller y entra.','La luna mantiene congelada la entrada.',[[45,4,'sunGate','thaw'],[51,4,'moonGate','wrong'],[24,4,'door','latch',16]]],
 ['creó','El artesano creó una escalera. Coloca el último peldaño y sube a la bandera.','La tela no aguanta el peso. Usa madera.',[[9,4,'boards','take'],[15,4,'linen','wrong'],[31,4,'steps','serve'],[38,8,'flag','land']]],
 ['imagen','Encuentra la imagen del patio y ponla en el marco del mirador.','El mapa muestra los caminos. Busca la imagen del patio.',[[56,8,'picture','take'],[49,8,'map','wrong'],[23,8,'frame','serve']]],
 ['mañana','Descansa hasta la mañana y cruza el patio al salir el sol.','La luna sigue alta. Espera en la cama.',[[18,8,'bed','wait',1.4],[34,4,'sunrise','walk'],[57,0,'arch','latch',32]]]],[[63,10.2,'shard'],[60,8,'arch']])
]};
