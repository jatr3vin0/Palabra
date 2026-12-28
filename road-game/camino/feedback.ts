import {clamp} from './route.ts'
// Each step uses its current interaction, including the second half of a delivery.
const pathVerbs:Record<string,string>={
 door:'Entra',jump:'Salta',dip:'Pisa',press:'Pulsa Acción',touch:'Recoge',wide:'Pasa',deliver:'Entrega',shield:'Cruza',smash:'Rompe',heal:'Mantén Acción',slam:'Salta y baja',dive:'Bucea',surface:'Sal a la superficie',toss:'Lanza',duck:'Agáchate',dash:'Corre',eitherRail:'Elige un riel',
 fill:'Llena la cubeta',refill:'Vuelve a llenar',pour:'Vierte el agua',walk:'Avanza',land:'Aterriza',take:'Recoge',bounce:'Rebota',serve:'Sirve',push:'Empuja',light:'Enciende',wait:'Espera',buy:'Compra',catch:'Atrapa',throw:'Lanza',pull:'Tira',chase:'Persigue',warp:'Entra',thaw:'Descongela',unlock:'Abre',paint:'Pinta',climb:'Sube',blast:'Hazlo explotar',plant:'Planta',mix:'Mezcla',rescue:'Rescata',sweep:'Barre',bow:'Haz una reverencia',protect:'Protege',open:'Abre',float:'Flota',drain:'Vacía',crawl:'Gatea',bump:'Golpea desde abajo',freeze:'Congela',stop:'Frena',board:'Sube',exit:'Sal',slide:'Deslízate',swing:'Balancéate',dig:'Cava',release:'Suelta',drink:'Bebe',sneak:'Avanza en silencio',grapple:'Usa el gancho'
}
export const yardCalls=[
 ['Entra en la casa'],['Pisa el tinte rojo','Pasa bajo la sábana','Cruza la última sábana'],['Pulsa Acción para saludar'],['Pulsa Acción para despedirte','Sal por la puerta'],['Bebe la leche','Rompe las cajas'],['Salta al castillo'],['Pisa la teja verde','Pisa la otra teja'],['Cruza el trigo','Sigue el surco'],['Pulsa Acción para saludar'],['Recoge la olla','Llévala al fuego'],['Salta por la ventana'],['Salta por la uva','Písala en el barril'],['Pisa el barro','Deja otra huella','Cruza el barro'],['Salta al norte, hacia la N'],['Sube la colina','Toma la bandera'],['Entra en la ciudad'],['Pisa el tinte amarillo','Pinta la señal'],['Libera al pez · Acción','Devuelve el pez al agua'],['Sigue la paloma','Sigue al ave','Ve al nido'],['Salta por la estrella','Cruza las espinas'],['Toma la corona','Pulsa Acción ante el rey'],['Pulsa Acción en la palanca','Cruza el puente'],['Salta hasta el farol','Sube las escaleras'],['Salta a la campana'],['Pulsa Acción junto al guardia','Abre la cerca']
]
const marshCalls=[
 ['Recoge el pan','Lanza pan a los patos'],['Riega el árbol · Acción','Salta a la rama'],['Guía a la oveja','Salta la cerca','Entra al corral'],['Salta a la vela de color blanco'],['Saca la planta · Acción','Plántala en la isla'],['Salta por el queso','Dáselo al ratón'],['Cruza el bosque','Sigue a la sombra','Pasa bajo el pino'],['Salta y di buenos días'],['Di hasta luego · Acción','Rodea la boya','Regresa al muelle'],['Recoge pan para la mesa','Lánzalo a la mesa'],['Abre la puerta · Acción','Cruza el arco'],['Bucea por la cesta','Salta al muelle'],['Salta por la fruta','Llévala al puesto'],['Toca el hielo','Frena en la boya · Acción'],['Ve al sur por la S','Salta por la U','Recoge la R'],['Bucea en la cueva','Salta hacia la luz'],['Pisa el tinte negro','Deja una huella','Deja otra huella'],['Salta al caballo','Salta la valla'],['Rescata al pájaro · Acción','Salta al nido'],['Saca la semilla de flor · Acción','Planta la semilla','Salta a la flor'],['Ve a la playa','Recoge la concha · Acción'],['Salta a la montaña','Salta a la cima'],['Salta para espantar el mosquito','Bucea para escapar'],['Llama al tren · Acción','Salta al tren'],['Recoge la bota','Pisa el barro']
]
export const villageCalls=[
 ['Llena la cubeta de agua','Llévala al pozo'],['Apaga el fuego'],['Ve al lago','Salta a la primera piedra','Salta a la otra piedra','Toca la boya'],['Toma leche para el gato','Salta sobre el gato','Alcanza el pez'],['Recoge la sal','Añade sal a la olla','Recoge la sopa'],['Empuja la piedra a la derecha'],['Enciende la luz','Salta a la lámpara','Cruza el desván'],['Cruza el pantano','Salta al nenúfar','Salta al otro nenúfar','Alcanza la orilla'],['Di buenas tardes','Saluda con dos saltos'],['Pide pan por favor · Espera','Corre a la placa','Vuelve por el pan'],['Empuja la silla','Empuja la caja','Sube a la trampilla'],['Compra en la tienda · 3 monedas','Salta a la cesta'],['Salta sobre el saco','Lanza el saco al blanco'],['Recoge el huevo','Llévalo sin saltar'],['Arranca el trigo · Mantén Acción','Llévalo al molino'],['Despierta a la serpiente','Huye hasta la maceta'],['Ve al este por el tubo','Toca la E'],['Recoge la naranja','Exprímela en la jarra'],['Toma hierba para la vaca · Mantén Acción','Alimenta a la vaca','Recoge la leche'],['Abre la puerta del sol','Cruza el arco'],['Recoge la espada','Toca el escudo'],['Saca el barro · Mantén Acción','Seca la vasija al fuego'],['Empuja la carga'],['Toma la llave de flecha','Abre el arco']
]
const sinaiCalls=[
 ['Silba para llamar al perro','Rebota sobre el perro'],['Salta sobre el río','Salta a la otra piedra','Aterriza en el muelle'],['Toma el tinte azul','Salta al primer farol','Pinta el segundo de un salto','Salta al último farol'],['Trepa por el oeste','Alcanza la bandera','Toca la campana'],['Di buenas noches con dos saltos'],['Da las gracias al guía · Espera','Corre a la placa'],['Busca el camino','Salta a la piedra','Salta a la siguiente','Ve a la bandera'],['Descansa en la cama · Espera'],['Usa el imán para atraer cada moneda',...Array(5).fill('Acércate a la moneda')],['Toma la bomba para la pared','Rompe la pared'],['Recoge la miel','Pisa la primera caja','Pisa la segunda caja','Pisa la última caja'],['Recoge el plato','Llénalo de sopa','Lanza desde la raya'],['Planta el maíz','Rebota en el brote','Rebota más alto','Rebota de nuevo','Salta al maíz'],['Empuja la roca a la izquierda'],['Entra en el desierto','Salta a la primera palmera','Salta a la segunda','Salta a la última'],['Entra en el santuario','Toca la campana','Salta a la estrella'],['Prepara morado con rojo','Añade el azul','Salta al primer farol','Salta al segundo','Salta al último'],['Trepa hacia el león','Despierta al león','Salta a la caja','Salta a la otra caja','Escapa a la cueva'],['Gira la luna','Salta al peldaño','Salta al siguiente'],['Toma el libro','Entrégalo a la paloma'],['Llama al barco','Sube al barco','Ve al puerto'],['Abre el parque','Salta sobre el pino','Salta al otro pino','Alcanza la bandera'],['Recoge la estrella de la ayuda','Rescata el primer globo','Rescata el segundo globo'],['Sigue la flecha hacia arriba','Sube en el elevador','Pasa la bandera','Toca la campana']
]
const gateCalls=[
 ['Abre el mapa · Acción','Dáselo a la paloma'],['Salta con el viento','Salta al balcón','Toca la bandera'],['Toma el escudo','Cruza las espinas','Protege a la oveja'],['Salta al pastor','Salta a la oveja','Entra en el corral'],['Di muchas gracias · Acción','Corre a la placa'],['Enciende la lámpara · Acción','Salta al peldaño','Toma la bandera'],['Entra por el violín','Salta a la nota'],['Salta a la nube','Salta a la siguiente','Salta a la última'],['Salta por el vestido','Llévalo bajo la lluvia','Entrégalo a la vecina'],['Despierta a la araña','Salta la primera red','Salta la segunda red'],['Di disculpe · Acción','Agáchate · Acción'],['Guía al niño hasta su madre','Activa la placa · Acción','Corre hasta su madre'],['Toma la escoba para quitar el polvo','Barre · Acción','Barre otra vez · Acción'],['Toma la venda','Mantén Acción para curar'],['Ponte la máscara','Cruza el polvo','Agáchate · Acción'],['Salta y golpea el tambor · Acción','Salta y golpea otra vez · Acción'],['Riega el girasol · Acción','Salta al girasol','Salta a la flor más alta'],['Sigue a la abeja','Salta al panal','Lleva la miel al nido'],['Recoge comida','Rompe la primera caja','Rompe la segunda caja'],['Busca al hijo perdido','Salta a la campana','Llévalo con su madre'],['Entra para dar gracias a Dios','Arrodíllate · Acción'],['Salta hacia el cielo','Planea hacia la estrella','Planea a la siguiente'],['Toma el rollo de película','Guía la luciérnaga','Llévala al proyector'],['Disipa las tinieblas · Acción','Enciende la segunda · Acción','Enciende la tercera · Acción'],['Toma la llave de flecha','Salta a la cerradura']
]
const courtCalls=[
 ['Llama al avión','Sube al avión','Cruza el arco'],['Toma el eslabón de la cadena','Repara la cadena'],['Toma la escoba','Barre el polvo','Barre el último montón'],['Llena la cubeta en la fuente','Riega las plantas'],['Entra al hotel','Salta a la estrella'],['Saluda de usted','Repite la reverencia'],['Toma la llave de la celda','Libera al músico'],['Sube a la fiesta','Rebota en la campana','Rebota en la otra','Salta al globo'],['Ponte el casco','Cruza bajo las tejas'],['Entra en la biblioteca','Recoge el libro','Devuélvelo al estante'],['Abre la llave del agua','Espera junto a la palanca'],['Cierra la cortina para el murciélago','Toma el murciélago','Guíalo a las tablas'],['Busca el anillo con el taburete','Alcanza la palanca','Sube en el elevador','Abre el cofre','Recoge el anillo'],['Recoge el correo','Entrégalo a la paloma'],['Toma la tarjeta','Estampa la tarjeta','Pásala por la ranura'],['Salta hacia la mariposa','Sigue a la mariposa','Salta a la flor'],['Arranca la zanahoria · Mantén Acción','Dásela al conejo'],['Di lo siento · Espera','Corre a la placa'],['Lleva al niño con su padre','Tira de la cuerda','Reúne al niño con su padre'],['Haz música sobre el violín','Rebota en el tambor','Rebota en la campana'],['Comparte el pan con amor','Libera el primer globo','Libera el segundo globo'],['Elige el día','Entra en el taller'],['El artesano creó escalones','Coloca el último peldaño','Salta a la bandera'],['Toma la imagen','Colócala en el marco'],['Descansa hasta la mañana · Espera','Cruza al amanecer','Abre el arco']
]
const dustCalls=[
 ['Toma fuego para la vela','Empuja el barril a la derecha','Enciende la vela'],['Despierta al dragón','Salta a la primera caja','Salta a la segunda caja','Escapa por la ventana'],['Cierra la ventana hasta mañana','Despídete con dos saltos'],['Soy yo. Mira el espejo','Pisa la placa'],['Salta al piano','Toca la segunda tecla','Toca la última tecla'],['Apunta el telescopio','Salta a la estrella'],['Enciende la luz contra el miedo','Espera junto al ratón'],['De nada. Toma el sombrero','Devuélvelo al guía'],['Busca al niño de la familia','Reúnete con la madre','Llévalos a la mesa'],['Toma el aceite','Lubrica el ventilador','Cruza la puerta'],['Cierra las cortinas de noche','Toma la jarra','Moja el canal'],['Recoge el bastón','Rebota en el verde','Rebota otra vez'],['Toma agua para el cactus','Riega el cactus','Rebota en la flor'],['Usa el imán para las joyas','Atrae la primera joya','Atrae la segunda','Atrae la última'],['Infla el globo','Sal por la ventana'],['Activa el reloj al sonar','Abre el desagüe'],['Toma la llave del candado','Abre el candado'],['Come la fruta del gigante','Derriba el muro','Rompe el otro muro'],['Rebota hacia el arcoíris','Pisa el primer color','Salta al otro color'],['Hazte pequeño para ver a tu hermano','Cruza el túnel','Ayuda a tu hermano'],['Busca a la hija del alfarero','Llévala con su madre'],['Salta a la primera nota de la canción','Toca la segunda nota','Toca la tercera nota'],['Limpia el vidrio. ¿Qué vio?','Salta hacia la paloma'],['Toma agua para lavar la foto','Lava el suelo','Recoge la foto','Entrega la foto']
]
const twinCalls=[
 ['Recoge el cuadro','Entra en la sala roja','Cuélgalo en el marco'],['Di «me llamo» al espejo','Cambia de sala','Pisa la silla azul'],['Entra en el aeropuerto','Sube al avión'],['Arranca la hierba · Mantén Acción','Cambia de sala','Alimenta al conejo'],['Come el dulce','Salta sobre la caja','Rompe la otra caja'],['Mira quién eres · Espera','Corre a la placa'],['Pide perdón','Empuja la silla a la marca'],['Seca el sudor con el paño','Pasa a la sala fresca','Descansa en la silla'],['Llama al coche','Sube al coche','Cruza la bandera'],['Toma el escudo para la batalla','Pasa al otro lado','Protege al niño'],['Salta con la fe en el resorte','Alcanza la estrella'],['Lleva la piedra al otro piso','Cambia de sala','Equilibra la charola','Sube las escaleras'],['Rebota en la bandera','Pisa la placa'],['Recoge la carta','Ve a la sala azul','Usa el buzón'],['Toma la luz de la esperanza','Cruza los espinos','Enciende el farol'],['Come la manzana','Cruza bajo las ramas'],['Toma el café','Pasa a la sala roja','Tira de la palanca','Corre a la mesa'],['Abre el regalo','Libera el globo','Libera el otro globo'],['Busca a tu hermana','Cambia de sala','Espérala junto a la silla'],['Haz algo bueno. Toma la venda','Cura al caminante'],['Toma la semilla para la tierra','Planta la semilla','Salta sobre el brote'],['Vuelve al principio','Espera en la silla'],['Mira cómo era la sala','Avanza en verde','Cambia de sala'],['Salta dos veces con el hombre','Pisa la silla','Cruza el arco']
]
const forgeCalls=[
 ['Toma la semilla para el jardín','Planta la semilla','Rebota en la flor'],['Salta bajo el uno','Pisa el tambor'],['Elige el sábado','Rebota en la campana'],['Toma el libro para la escuela','Entrégalo en la escuela','Alcanza la estrella'],['Salta dos veces con el estudiante','Ve a la mesa'],['Hace viento. Salta en la corriente','Alcanza la bandera'],['Salta bajo el ocho','Golpea el ladrillo desde abajo'],['Busca la fecha del 14 de mayo','Marca el 14 de mayo','Ve al buzón'],['Contesta el teléfono','Ve con el vecino'],['Recoge la cámara','Fotografía la paloma'],['¿Tienes la vasija? Recógela','Ponla en la cinta','Cruza el túnel'],['Salta bajo el once','Rebota en el primer tambor','Rebota en el segundo'],['Elige junio','Sube hacia el sol'],['Toma la venda para el hospital','Entra al hospital','Cura al paciente'],['Deja el cielo nublado con vapor','Rebota en la nube','Pisa la otra nube'],['Cuida la salud. Abre el botiquín','Libera el globo','Libera el otro globo'],['Salta bajo el dieciocho','Pisa la placa'],['Elige septiembre','Sube a la chimenea'],['Ilumina el pasadizo oscuro','Enciende la antorcha'],['Trae el invierno. Congela el agua','Frena en la placa'],['Recoge la cobija del bebé','Cierra la primera válvula','Abriga al bebé'],['¿Dónde está la válvula? Sube','Cierra la segunda válvula'],['¿Cuál es la llave cuadrada?','Cierra la tercera válvula'],['Salta dos veces con papá','Apaga el fuego'],['Trae la paz. Toma la paloma','Llévala al nido','Descansa en la silla']
]
const bathCalls=[
 ['Busca «hola» en español','Sube a la balsa','Entrega la carta al cartero'],['Tres años. Enciende la primera vela','Enciende la segunda vela','Enciende la tercera vela','Recoge el pastel','Entrégalo en el muelle'],['Reúne dos patos. Toma uno','Recoge el segundo pato','Salta al nido'],['Elige miércoles','Recoge la toalla'],['Salta bajo el cinco','Pisa la moneda'],['Abre la válvula del domingo','Sube a la balsa'],['Bucea hasta el nueve','Sube a la boya'],['Mira la hora en el reloj','Abre la compuerta'],['Hace frío. Toma la bufanda','Patina sobre el hielo','Frena en la estufa'],['Salta bajo el doce','Rebota en la campana'],['Abre el canal de marzo','Bucea por el túnel'],['Llueve. Bucea por la gota','Sube a respirar'],['Recoge el cántaro viejo','Sube a la boya','Llévalo al anciano'],['Busca el copo frío','Congela la salida'],['Salta bajo el quince','Sube la escalera'],['Elige julio','Sube a la balsa'],['Busca el paño mojado','Enjuágalo en la fuente','Cuélgalo en el tendedero'],['Elige la puerta de verano','Activa el chorro'],['Deja pasar el tiempo bajo la palma','Vacía el estanque'],['Salta bajo el diecinueve','Rebota en el chorro'],['Abre el riego de octubre','Bucea por la hoja','Sube a la boya'],['¿Quién cuida las ovejas?','Saluda a la oveja'],['¿Hay un cofre bajo el muelle?','Sube al muelle'],['Me gusta la rosa o el girasol','Entrega la flor'],['Ora en la terraza. Gira la válvula','Abre la puerta','Espera junto a la capilla']
]
const game11Calls=[["Sube a la antena de televisión", "Sintoniza la pantalla"],
 ["Toma la hoja del lunes", "Cuélgala del gancho"],
 ["Rompe tres ladrillos. Salta debajo", "Golpea el segundo", "Golpea el tercero"],
 ["Elige jueves", "Desliza el paquete"],
 ["Busca el gis del profesor", "Recoge el pizarrón", "Entrégalo al profesor", "Imita sus dos saltos"],
 ["Hace calor. Abre la ventana", "Balancéate en la cesta", "Salta a la cesta"],
 ["Salta bajo el seis", "Excava por las monedas"],
 ["Elige enero", "Abre la caja"],
 ["Sintoniza la radio al oír la señal", "Rebota en la nota"],
 ["Toma la película de cine", "Usa el proyector"],
 ["Frena el rastrillo de la universidad", "Recoge el diploma", "Llévalo a la universidad"],
 ["Abre el cajón trece", "Recoge el tirador"],
 ["Riega los brotes de abril", "Rebota sobre la flor"],
 ["Espera a la policía", "Corre al banco"],
 ["Toma la olla caliente", "Enfríala en la fuente"],
 ["Deja el eje limpio. Toma agua", "Lava el eje", "Devuelve la cubeta", "Empuja la estatua", "Salta al engranaje"],
 ["Salta bajo el dieciséis", "Pisa la caja"],
 ["Busca noviembre", "Guarda las hojas"],
 ["Usa el cerebro. Primero azul", "Ahora rojo", "Salta al verde"],
 ["Recoge la hoja de otoño", "Deslízate"],
 ["¿Qué suena? Toca la campana", "Toma el mensaje", "Entrégalo al buzón"],
 ["Toma la cesta de mamá", "Entrégasela"],
 ["¿Dónde está el rastrillo? Sube", "Frena el rastrillo"],
 ["Mira arriba. Toma la corona", "Toca la estrella"]]
const game12Calls=[["Vacía el saco hasta cero · Acción", "Salta al cero"], ["Entra por martes", "Agáchate · Acción"], ["Salta al cuatro", "Abre el cofre · Acción"], ["Toma el regalo del viernes", "Entrégalo el viernes", "Salta a la campana"], ["Salta al siete", "Rebota en el tambor", "Toca la estrella"], ["Recoge la carta de hoy", "Entrégala al buzón"], ["Forma diez. Toma cinco", "Suma otros cinco", "Salta al diez"], ["Elige febrero · Acción", "Salta al veintiocho"], ["Hace sol. Cruza por el sol", "Salta por la ropa", "Llévala al tendedero"], ["Salta al catorce", "Toca la primera campana", "Salta a la segunda"], ["Elige mayo · Acción", "Recoge la jarra", "Riega la flor"], ["Toma la nieve", "Cruza el estanque", "Frena · Acción"], ["Toma el cántaro nuevo", "Lanza al carro · Salta"], ["Recoge el paño sucio", "Lanza al baño · Salta"], ["Salta al diecisiete", "Frena el rodillo · Acción"], ["Elige agosto · Acción", "Pisa el resorte", "Salta a la estrella"], ["Pisa el suelo seco", "Recoge la leña", "Alimenta el fuego"], ["Siembra en primavera · Acción", "Rebota en la flor", "Salta a la segunda"], ["¿Cómo llega la carta? Recógela", "Salta a la paloma", "Llévala al buzón"], ["Forma veinte. Pulsa diez · Acción", "Suma diez · Acción", "Salta al veinte"], ["Entra por diciembre", "Adorna el pino"], ["¿Cuándo anochece? · Acción", "Cruza por la luna"], ["Tengo un boleto. Recógelo", "Sube al carro", "Salta la caja", "Salta la última"], ["Escucha lo que dice el guardia", "Salta a la campana", "Cruza el arco"]]
const game13Calls=[["Salta dos veces con la niña", "Salta a la bandera"],
 ["Aquí está la mano. Saluda", "Rebota en la campana"],
 ["Como pan. Tómalo", "Salta sobre la caja", "Rompe la otra caja"],
 ["Obedece al guía. Espera", "Avanza en verde"],
 ["Hazte grande con la manzana", "Derriba el muro"],
 ["Toma las uvas de debajo", "Llévalas al lagar"],
 ["El conejo come hierba · Mantén Acción", "Alimenta al conejo"],
 ["Entra por detrás", "Abre el cerrojo"],
 ["Jugamos con la cuerda", "Rebota con el primer niño", "Rebota con el segundo"],
 ["Sigue recto por el pasillo", "Llega al letrero"],
 ["Sube muy alto con el viento", "Salta a la nube"],
 ["Abre con la llave de flecha", "Abre el candado"],
 ["Huye de perdición", "Salta a la caja", "Salta a la otra caja", "Entra en la gruta"],
 ["Escribe con la pluma", "Marca el papel", "Envía la carta"],
 ["Voy por la cadena", "Salta a la bandera"],
 ["El pozo nunca se seca. Deslízate", "Saca agua", "Llena la jarra", "Vuelve al pozo"],
 ["¿Por qué no crece? Toma agua", "Riega la tierra", "Salta a la flor"],
 ["Lleva pan para comer", "Entrégalo al niño"],
 ["El carro tiene una avería. Toma la pieza", "Repara el carro"],
 ["Toma nuestro premio", "Libera el primer globo", "Libera el segundo"],
 ["Para bailar salta al tambor", "Salta a la campana", "Salta al tambor"],
 ["Compra en el mercado", "Ve al puesto de uvas"],
 ["Toma la pluma para hacerlo reír", "Hazle cosquillas", "Salta dos veces"],
 ["Dobla junto al letrero", "Vuelve por el arco"],
 ["Espera dos segundos sin moverte", "Camina a la luz"]]
const game14Calls=[["Vamos. Guía al niño", "Sube por la cadena", "Llévalo a la bandera"],
 ["Entra en la calle", "Abre la puerta"],
 ["Ponte delante de la carreta", "Espera en el letrero", "Salta al banco"],
 ["Bebo agua. Toma el vaso", "Llena el vaso", "Bebe bajo el pino"],
 ["Imita al joven con dos saltos", "Cruza la rama"],
 ["Entra dentro. Toma la semilla", "Cruza la madriguera", "Recoge la bellota"],
 ["Deja la cesta junto a la silla. Cruza", "Toma la cesta", "Déjala junto a la silla", "Recoge la cobija", "Entrégala en la puerta"],
 ["Para hacer un nido toma una rama", "Toma la otra rama", "Completa el nido"],
 ["Toca ahora el reloj", "Ponte la máscara", "Pasa sin que te vean"],
 ["Toca la campana de un salto", "Alcanza la nota"],
 ["Toma la corona de la reina", "Devuélvela a la reina", "Recoge el anillo", "Llévalo al trono"],
 ["Lleva la caja a la derecha", "Equilibra el ancla", "Salta a la flecha"],
 ["El viajero bebe leche. Ordeña", "Toma la leche", "Entrégala al viajero"],
 ["El guía lee. Toma el libro", "Ponlo en el atril", "Espera la lectura"],
 ["Toma el anillo de la esposa", "Entrega el anillo", "Saluda a los dos"],
 ["No despiertes al segundo tampoco. Usa la máscara", "Pasa la primera cama", "Pasa la segunda cama"],
 ["Come porque tiene hambre. Toma la bellota", "Alimenta a la ardilla"],
 ["Enciende la lámpara", "Abre el pasadizo"],
 ["Tienen una cesta vacía. Toma fruta", "Llena la cesta"],
 ["¡A correr! Huye del ratón", "Salta al tronco", "Pisa el otro tronco", "Entra en la gruta"],
 ["Lanza el gancho arriba", "Salta al banderín"],
 ["Toma agua para el camello", "Rebota en la joroba", "Alcanza la estrella"],
 ["Toca el letrero para caminar", "Ve despacio al banco"],
 ["Sigue a la mariposa", "Sigue su vuelo", "Salta al pino"],
 ["Recoge heno para el pesebre · Mantén Acción", "Llena el pesebre"]]
const game15Calls=[["Vivo en la casa. Entra", "Rebota en la estrella"],
 ["Señala el este. Sube por la cuerda", "Pisa la flecha derecha"],
 ["Riega el brote que crece", "Trepa por el tallo", "Alcanza la bandera"],
 ["El pato nada. Síguelo", "Salta a la primera piedra", "Cruza la roca", "Pisa la última piedra"],
 ["¿Dónde vive la paloma? Síguela", "Entra al palomar", "Rebota sobre la estrella"],
 ["Están arriba. Elige la cuerda o las rocas", "Reúnete con los niños"],
 ["Imita dos saltos del chico", "Saluda"],
 ["Duermo bajo el pino. Espera", "Camina al atardecer"],
 ["Elige la semilla pequeña", "Pasa bajo la rama", "Sube a la flor"],
 ["Espera a la gente", "Corre al botón", "Toca la campana"],
 ["Sube por la cuerda que está cerca", "Toca el farol"],
 ["Escoge la carta", "Entrégala al abrirse la ventana"],
 ["Deja dormir al guardia. Avanza en verde", "Pasa en verde"],
 ["Sube al techo", "Pisa la bandera"],
 ["Recoge la alfombra", "Lanza desde la raya"],
 ["Toma jugo para beber", "Cae sobre la caja"],
 ["Ese vagón es mío. Sube", "Llega al letrero"],
 ["Para saltar usa el resorte", "Aterriza en el puente"],
 ["Tira de la campana del pueblo · Mantén Acción", "Abre la capilla", "Rebota en la estrella"],
 ["Dejan de llorar. Libera la primera estrella", "Libera la segunda estrella", "Ve con los niños"],
 ["Mira abajo. Pisa la roca", "Baja a la piedra", "Cruza la otra piedra", "Salta al puente"],
 ["Llama al carro", "Sube al elevador", "Aterriza en la casa"],
 ["Van al oeste. Sigue a los viajeros", "Sube por la cuerda", "Salta al oeste"],
 ["Usa la capa para volar", "Entra al refugio"]]
const game16Calls=[["¿Quieres enviar la carta? Tómala", "Dásela a la paloma"],
 ["Sube por la cadena", "Recoge la carta", "Déjala sobre el banco"],
 ["Salta dos veces con la chica", "Toma la cinta"],
 ["Pasa entre los pinos", "Sube por el centro", "Llega al otro pino"],
 ["Salta al suelo firme", "Pisa la roca", "Cae en la última piedra"],
 ["Entra al patio por la casa", "Abre la ventana", "Rebota en la estrella"],
 ["Sube por la cadena que está lejos", "Aterriza en el nido"],
 ["También brilla la luciérnaga. Tómala", "Enciende la lámpara", "Pasa por la luz"],
 ["Lleva el plato al carro", "Lanza desde la raya dorada"],
 ["Elige la flor bonita", "Libera a la primera amiga", "Libera a la segunda"],
 ["Espera al adulto", "Corre al botón", "Empuja la caja desde la izquierda"],
 ["Toma la flecha izquierda", "Sube la cadena", "Toca la bandera"],
 ["Toma el saco para romper el muro", "Lanza antes del muro"],
 ["Aprende el mensaje. Espera junto al libro", "Toma el papel", "Sella el mensaje", "Entrégalo"],
 ["Saca flores para la novia · Mantén Acción", "Salta dos veces con la novia", "Entrega el anillo"],
 ["Cree en la promesa. Toma la luz", "Cruza las espinas", "Cae junto al farol"],
 ["Aquí no hay nadie. Espera bajo el pino", "Ve al atardecer", "Baja la rampa"],
 ["¡Qué miedo! Despierta al dragón", "Salta a la caja", "Cae sobre la pila", "Cruza la puerta"],
 ["¿Cuántos huevos hay? Pisa uno", "Cuenta dos", "Cuenta tres", "Elige el tres", "Díselo a la paloma"],
 ["Entra al mercado de la plaza", "Activa el reloj", "Rebota en la estrella"],
 ["Llama al burro con el silbato", "Rebota en el burro", "Aterriza en el heno"],
 ["Toma el boleto de viaje", "Sube en el elevador", "Entrega la maleta"],
 ["¡Ven! Espera al viajero", "Toca la campana", "Sube por la cuerda", "Saluda"],
 ["Cruza por las piedras. Salta a la primera", "Cae en la segunda", "Pisa la tercera", "Salta a la última", "Descansa en el banco"]]
const game17Calls=[["Toma tinta para escribir", "Recoge el papel", "Entrega la carta a la paloma"],
 ["El precio es cinco. Usa el imán", "Espera bajo las monedas"],
 ["Elige el boleto barato", "Sube al carro"],
 ["Para subir usa la escalera", "Salta a la bandera", "Cae en verde"],
 ["Recoge la tela", "Lanza desde la raya"],
 ["Sobre tu cabeza hay un globo. Libéralo", "Libera el otro globo"],
 ["Elige el zapato reforzado", "Cruza las espinas", "Toma el escudo"],
 ["Para entrar abre la puerta", "Rebota en la estrella"],
 ["De estas cadenas sube por la derecha", "Recoge la señal"],
 ["Me levanto al amanecer. Elige el sol", "Sube la escalera", "Cae en la bandera"],
 ["Para escuchar salta bajo la campana", "Sigue la nota"],
 ["Me acuesto bajo el pino. Espera", "Ve al atardecer"],
 ["Pasa siempre en verde", "Baja las dos palancas"],
 ["Recoge trigo para vender · Mantén Acción", "Vende en el puesto", "Toma el imán", "Espera bajo las monedas"],
 ["Le duele la boca. Toma el vendaje", "Ve a la clínica", "Ayuda al niño"],
 ["Para usar el carro acciona el freno", "Sube al carro", "Salta la onda roja"],
 ["Cúralo hasta que esté sano · Mantén Acción", "Retrocede al escudo"],
 ["Lleva pan al leproso", "Comparte el pan", "Ayuda al compañero", "Rebota en el resorte", "Cae sobre el cierre"],
 ["Ilumina la pregunta. Toma la luciérnaga", "Ilumina el signo", "Recoge la llave", "Abre el candado"],
 ["Salta dos veces con tu tía", "Descansa en el refugio"],
 ["Espera a tu amigo", "Corre a la placa"],
 ["¡Qué buena idea! Enciende el farol", "Sube la escalera", "Abre el escondite"],
 ["Nuestra cesta lleva manzanas. Toma una", "Recoge la cesta", "Lanza desde la raya"],
 ["Sé amable. Libera al viajero", "Libera al compañero", "Saluda"],
 ["Termina el juego. Rebota en el resorte", "Abre el cofre", "Cae en la bandera"]]
const game18Calls=[["Pide un imán al mercader · Acción", "Atrae las cinco monedas"],
 ["Ponte la camisa · Acción", "Cruza las espinas"],
 ["Baja la cuesta en carro · Acción", "Salta el tronco", "Salta el segundo tronco"],
 ["Sigue esta flecha al este", "Salta a la cadena", "Toca la bandera"],
 ["Busca la cara alegre", "Suelta el globo · Acción", "Suelta el otro · Acción"],
 ["Pide pan al médico · Acción", "Dale pan al paciente", "Comparte con el niño"],
 ["Ponte el sombrero · Acción", "Cruza bajo el sol"],
 ["Sigue al abuelo", "Salta la piedra", "Salta la roca"],
 ["Recoge el dinero con el imán · Acción", "Atrae las monedas", "Paga en la tienda · Acción"],
 ["Pasa por ese pino alto", "Salta a la cadena", "Entra en el arco"],
 ["Te levantas al amanecer · Acción", "Salta los escalones", "Alcanza la bandera"],
 ["Ponte el abrigo · Acción", "Cruza el viento"],
 ["Me lavo con agua. Llena la cubeta · Acción", "Pasa sin saltar", "Lleva agua al lavabo"],
 ["Me despierto. Salta a la campana", "Haz la cama · Acción"],
 ["Salta la roca. Descansa después", "Descansa bajo el pino · Acción", "Camina al atardecer"],
 ["Toma la sopa de la cena · Acción", "Rompe la caja", "Rompe la pila"],
 ["Venda la mano · Acción", "Salta la piedra", "Entrega la venda"],
 ["Busca el pie junto a la bota", "Cura al viajero · Mantén Acción"],
 ["Me duele. Busca la venda", "Suelta el globo · Acción", "Libera el otro · Acción"],
 ["Pide ayuda a tu primo · Acción", "Corre al botón verde", "Cruza la puerta"],
 ["Sigue la cinta de tu amiga", "Salta la piedra", "Salta el tronco"],
 ["Recoge mis cartas · Acción", "Lanza al carro · Acción"],
 ["Nuestros carros llevan trigo · Acción", "Salta la valla", "Salta la otra valla"],
 ["Sé generoso. Toma el pan · Acción", "Comparte con el guardia", "Dale pan al niño"],
 ["Huye del león celoso", "Salta la caja", "Enciende el farol · Acción"]]
const game19Calls=[["Compro un imán. Recógelo", "Espera bajo las monedas", "Sube en la cabina"],
 ["Elige la ropa de trabajo", "Cruza la ventana", "Descansa en la silla"],
 ["Para cerrar toma la llave cuadrada", "Sube en la cabina", "Cierra la puerta"],
 ["Para comprar elige tres monedas", "Sube al carro"],
 ["Para bajar salta a la roca", "Cae sobre la piedra", "Llega a la flor"],
 ["Para crear púrpura toma rojo", "Mezcla con azul", "Salta al primer farol", "Salta al segundo", "Salta al tercero"],
 ["Ponte el pantalón grueso", "Cruza las espinas"],
 ["¿Qué es esto? Tira de la tela · Mantén Acción", "Sube la cadena", "Pasa por el cartel"],
 ["Para mirar enciende la lámpara", "Tira del tapiz · Mantén Acción", "Abre el escondite"],
 ["Gira la rueda. Se levanta el tramo", "Sube los escalones", "Cae en la bandera"],
 ["Primero abre la ventana", "Espera bajo el pino", "Camina al atardecer"],
 ["Me visto con el abrigo", "Cruza el viento"],
 ["Tenemos un regalo. Tómalo", "Lanza desde la raya"],
 ["Para abrir mueve la palanca", "Toma la llave de flecha", "Abre el cerrojo", "Abre la ventana"],
 ["Levanta el brazo. Libera al primero", "Libera al segundo", "Saluda"],
 ["Toma el corazón", "Sube en la cabina", "Entrega el corazón"],
 ["Para llamar salta bajo la campana", "Ve con la enfermera"],
 ["¿Te duele? Toma la venda", "Cura la rodilla · Mantén Acción"],
 ["Toma el bastón de la abuela", "Salta dos veces con ella"],
 ["Recoge la respuesta", "Sella el papel", "Entrega a la paloma"],
 ["Espera al vecino", "Corre a la placa", "Cae en la fuente"],
 ["Busca tus maletas", "Sube al carro"],
 ["Tiene sueño. Pasa en verde", "Cruza en verde"],
 ["Elige el pan humilde", "Comparte con el niño", "Comparte con el vecino", "Abre la puerta"]]
export const game20Calls=[["La tienda vende imanes · Acción", "Atrae las monedas"],
 ["Ponte el vestido · Acción", "Cruza el hielo"],
 ["Sigue estos colores. Toca el rojo", "Enciende el farol · Acción", "Salta a la cadena"],
 ["Mueve el cuerpo. Libera el globo · Acción", "Rescata al otro · Acción"],
 ["Toma la venda para el ojo · Acción", "Salta la roca", "Lleva la venda a la clínica"],
 ["Sigue a tu tío", "Salta el tronco", "Salta el otro"],
 ["Ponte la falda · Acción", "Cruza las espinas"],
 ["Despierta al dragón malo · Acción", "Salta la caja", "Entra por la puerta sin saltar"],
 ["Elige el carro caro · Acción", "Salta la valla", "Salta el tronco"],
 ["Elige el color azul", "Salta al primer farol", "Salta al segundo", "Salta al tercero"],
 ["Pisa esa roca blanca", "Salta a la cadena", "Enciende el farol · Acción"],
 ["Ajusta el cinturón · Acción", "Cruza el viento", "Recoge la bolsa · Acción"],
 ["Nos levantamos. Activa el verde · Acción", "Salta los escalones", "Llega a la bandera"],
 ["Llegas temprano. Descansa · Acción", "Camina al atardecer"],
 ["Toma el desayuno · Acción", "Rompe la caja", "Enciende el farol · Acción"],
 ["Busca la pierna junto a la bota", "Cura la pierna · Mantén Acción"],
 ["Me peino con el peine · Acción", "Ponte el casco · Acción", "Cruza las chispas"],
 ["Toma pan para el enfermo · Acción", "Dale pan", "Comparte con el vecino"],
 ["Alivia el dolor. Libera el globo · Acción", "Suelta el otro · Acción"],
 ["Le duele el brazo. Toma la venda · Acción", "Salta la piedra", "Entrega en la clínica"],
 ["Pide ayuda a tu prima · Acción", "Corre al sol"],
 ["Sigue a la vecina", "Salta el arroyo", "Salta el otro"],
 ["Recoge sus cobijas · Acción", "Lanza al carro · Acción"],
 ["Reta al corredor orgulloso", "Salta la carga", "Alcanza la bandera"]]
const game21Calls=[["Sé paciente. Descansa bajo el pino · Acción", "Camina al atardecer"],
 ["Para jugar salta al resorte", "Cruza el agua", "Atrapa la pelota"],
 ["Salió de la casa. Entra a pie", "Salta a la estrella"],
 ["Bajó a la piedra. Salta", "Salta a la isla", "Ve al farol"],
 ["Escuchó la campana. Salta para tocarla", "Busca al guardia"],
 ["Toma la medicina · Acción", "Cura a la niña · Mantén Acción"],
 ["Haz deporte. Toca la bandera", "Salta al resorte", "Cruza la alberca"],
 ["Entra en la casa del puerto", "Ve al muelle", "Salta a la estrella"],
 ["Para ir a la isla salta a la piedra", "Salta a la roca", "Llega a la palmera"],
 ["Para llegar sigue el oeste", "Salta a la cadena", "Entra en el arco"],
 ["Toma la luz que ganó · Acción", "Cruza las espinas", "Abre el arco · Acción"],
 ["Rescata al equipo. Suelta el globo · Acción", "Libera al otro · Acción"],
 ["Toma el escudo del ejército · Acción", "Cruza la ola"],
 ["Sigue al pastor", "Salta la oveja", "Salta la otra"],
 ["Recoge el premio con el imán · Acción", "Atrae las monedas", "Gira la válvula · Acción"],
 ["Llamó con dos campanadas. Salta", "Toca la segunda al saltar"],
 ["Ayuda al maestro · Acción", "Corre a la escuela"],
 ["A veces sale vapor. Espera · Acción", "Cruza en verde", "Pasa la salida de vapor"],
 ["Para no perderse toma el mapa · Acción", "Busca el norte", "Salta a la cadena"],
 ["Cruza la carretera. Salta la roca", "Salta la piedra", "Llega al cartel"],
 ["Corre rápido desde la roca", "Salta la caja", "Enciende el farol · Acción"],
 ["Entra a pie en la posada", "Salta a la estrella"],
 ["Llama al animal · Acción", "Salta al burro", "Ve al farol"],
 ["Agua para la boca · Acción", "Enjuaga · Mantén Acción"],
 ["El hambre puede doler. Toma pan · Acción", "Comparte con el niño", "Comparte con la madre"]]
const game22Calls=[["El bulto azul es tuyo. Tómalo", "Lanza desde la raya"],
 ["Volvió el viajero. Sube la cadena", "Toma el farol", "Dáselo al vecino"],
 ["Lanzó el saco. Recógelo", "Lanza antes de la grieta"],
 ["Entró en la casa. Abre la puerta", "Rebota en la estrella"],
 ["Toma el escudo", "Pasa bajo la roca"],
 ["Salta dos veces con el rey", "Golpea el ladrillo al saltar"],
 ["Llegué al segundo piso. Sube", "Baja por la rampa"],
 ["Recoge la venda para la oreja", "Cura al conejo · Mantén Acción"],
 ["Despierta al dragón enojado", "Salta a la caja", "Aterriza en el arco"],
 ["El pueblo celebró. Salta a la campana", "Salta a la segunda"],
 ["Espera bajo la roca. Entonces avanza", "Camina al atardecer", "Abre el pasadizo"],
 ["Llegaron los viajeros. Sube", "Ve al vecino", "Cae junto a la bandera"],
 ["Toma la red", "Usa la semilla", "Pasa bajo la rama", "Lanza la red antes de la telaraña"],
 ["Trabajó en la estatua. Empújala", "Baja la palanca"],
 ["Cuestan cinco. Toma el imán", "Espera bajo las monedas", "Paga al mercader"],
 ["Come el pan del almuerzo", "Salta sobre la caja", "Usa la semilla", "Pasa bajo la rama"],
 ["Tienen fiebre. Libera el globo", "Suelta el segundo"],
 ["El viajero espera. Toma la piedra", "Espera al viajero", "Corre a la placa", "Sujeta la puerta"],
 ["Para salir entra en la casa", "Rebota en la estrella", "Cruza la puerta"],
 ["Para encontrar el paso enciende el farol", "Enciende el segundo", "Abre el escondite"],
 ["Ponte el casco para ir seguro", "Pasa bajo la roca"],
 ["Estás cansado. Cruza en verde", "Descansa en la silla"],
 ["El compañero salta. Imítalo dos veces", "Aterriza en la bolsa"],
 ["Lava la mano. Recoge agua", "Entrégala a la clínica"],
 ["Lleva la medicina al enfermo", "Cúralo · Mantén Acción", "Salta al amanecer"]]
const game23Calls=[["El pan es suyo. Tómalo", "Recoge el plato", "Lanza desde la raya"],
 ["Persigue al ratón egoísta", "Salta a la caja", "Toma el queso"],
 ["Toma el balón de fútbol", "Lanza antes de la red"],
 ["Rebota como un jugador", "Cae sobre la red"],
 ["Llegaste. Sube la cadena", "Toca la campana"],
 ["El niño oró. Inclínate", "Salta dos veces", "Rebota en el saco", "Rebota otra vez"],
 ["Despierta al gigante", "Cae sobre la pila", "Come la manzana", "Rompe la puerta"],
 ["Para marcar gol toma el balón", "Lanza antes de la red"],
 ["Peleó con el escudo. Tómalo", "Cruza el viento"],
 ["Espera y luego avanza", "Ve al atardecer", "Abre la puerta"],
 ["Toma la luz del campeón", "Recoge la cena", "Cruza las espinas", "Equilibra la placa"],
 ["Escucharon la campana. Toma el plato", "Devuelve el plato", "Salta bajo la campana"],
 ["Elige la cesta honda", "Recoge el balón", "Lanza antes de la red"],
 ["Se levantan los escalones. Toma la cena", "Ponla en la placa", "Sube los escalones", "Cae en la bandera"],
 ["Salta hacia la costa", "Cae en la roca", "Llega a la arena"],
 ["Perdió un diente. Libera el globo", "Libera al otro", "Abre la trampilla", "Baja por la rampa"],
 ["Toma la maleta", "Sube al carro"],
 ["Sube por la ruta alta", "Llega al mapa"],
 ["Para buscar usa la vela", "Abre el escondite"],
 ["El gato es peligroso. Despiértalo", "Salta al saco", "Cruza la puerta"],
 ["Entra en la casa del barrio", "Rebota en la estrella"],
 ["Toma la venda para la cabeza", "Llévala a la clínica"],
 ["Trae agua para el pie", "Lava el pie · Mantén Acción"],
 ["Llama al ganado", "Rebota en la vaca", "Recoge la comida", "Ponla en la mesa"]]
const game24Calls=[["Sigue al perro fiel", "Libera el globo · Acción", "Libera el otro · Acción"],
 ["Llegó la carta. Busca el buzón", "Salta a la cadena", "Recoge el correo · Acción"],
 ["Hoy es martes. Pisa el día de ayer", "Descansa bajo el pino · Acción", "Ve al atardecer"],
 ["Habló de la campana roja. Toca el rojo", "Salta a la campana"],
 ["Cayó el premio. Salta a la piedra", "Salta a la roca", "Toma la estrella · Acción"],
 ["Por fin se abre. Cruza en verde", "Rebota en el globo", "Llega al puesto"],
 ["Vas a la derecha. Salta a la cadena", "Busca el azul"],
 ["Pasa la tarde bajo el toldo · Acción", "Camina al atardecer"],
 ["El niño gritó. Síguelo", "Salta a la campana", "Haz sonar la otra"],
 ["Respondió con una carta. Tómala · Acción", "Entrega a la paloma"],
 ["El carro subió. Activa el verde · Acción", "Salta al escalón", "Llega a la bandera"],
 ["Cruza el valle. Salta a la roca", "Salta a la piedra", "Pasa bajo el arco"],
 ["Lanza la pelota. Recógela · Acción", "Apunta al aro · Acción"],
 ["Llama al pescador · Acción", "Salta al pez", "Ve a la red"],
 ["Recoge la venda para la nariz · Acción", "Salta los escalones", "Entrégala en la clínica"],
 ["Para viajar toca la campana · Acción", "Salta al resorte", "Rebota otra vez", "Salta al último"],
 ["Entra en la estación", "Cruza la puerta", "Salta a la estrella"],
 ["Para volver ve al oeste", "Salta a la cadena", "Busca la luz"],
 ["Evita el peligro. Despierta al dragón", "Salta la caja", "Entra sin saltar"],
 ["Ve despacio. Descansa · Acción", "Cruza en verde", "Ve a la bandera"],
 ["Para descansar elige la silla · Acción", "Ve al atardecer"],
 ["Agua para el corazón · Acción", "Ayuda al corredor · Mantén Acción"],
 ["Pan para el hombre del parche en el ojo · Acción", "Dale pan", "Comparte con la niña"],
 ["Toma la cuerda de la espalda · Acción", "Suelta el globo · Acción", "Suelta el otro · Acción"]]
const game25Calls=[["El médico espera. Ve a la clínica", "Libera un globo", "Libera el otro"],
 ["Toma el pan de la cena", "Salta sobre la caja"],
 ["Elige el farol bonito", "Cruza las espinas"],
 ["Ponte los zapatos", "Cruza el hielo"],
 ["Activa el carro loco", "Cae en el saco", "Llega al banco"],
 ["Para planear toma el mapa", "Balancéate en la liana", "Entrega a la paloma"],
 ["Come el pescado", "Salta sobre la caja"],
 ["Agua para la fiebre. Tómala", "Llévala a la clínica"],
 ["Cambió el clima. Usa el viento", "Cae en la nube"],
 ["Busca el ramo lindo", "Cruza las espinas"],
 ["El precio es cinco. Usa el imán", "Espera bajo las monedas", "Empuja la estatua desde la izquierda", "Paga cinco"],
 ["Para cocinar toma la sartén", "Toma el huevo", "Salta sobre la caja"],
 ["Ayuda al niño triste · Mantén Acción", "Saluda"],
 ["Elige la talla tres", "Cruza el viento"],
 ["Llegaste pronto. Espera en la silla", "Ve al atardecer"],
 ["Comparte la alegría. Toma el pan", "Dale pan al niño", "Comparte con el vecino", "Salta la onda en la placa", "Rebota en los escalones"],
 ["Toma el café amargo", "Salta sobre la caja", "Salta la onda en la placa", "Rebota en los escalones"],
 ["Visita al mercader rico", "Sube al carro"],
 ["No seas cobarde. Activa al león", "Cae en la caja", "Salta la última onda", "Rebota en los escalones"],
 ["El testigo honesto señala el globo. Libéralo", "Suelta el otro", "Toma la llave grande"],
 ["Es difícil. Busca la llave grande", "Abre el cerrojo", "Sube la escalera", "Cae en la bandera"],
 ["Para opinar toma la luciérnaga", "Enciende el farol"],
 ["Quizás sea el papel. Tómalo", "Sella el mensaje"],
 ["El camino corto pasa por la piedra", "Salta a la roca", "Abre la puerta"],
 ["Sin duda es la carta. Tómala", "Dásela a la paloma"]]
const game26Calls=[["Para curar abre la ventana", "Toma la venda", "Venda al herido · Mantén Acción"],
 ["La manzana te hace fuerte", "Cruza el muro"],
 ["Ponte el abrigo", "Cruza el viento"],
 ["¿Vuelves a tener hambre? Come pan", "Salta sobre la caja"],
 ["Toca muchas veces la campana", "Toca la segunda", "Toca la tercera", "Espera bajo el pino", "Ve al atardecer"],
 ["Come la carne", "Salta sobre la caja"],
 ["Hay que decidir. Toma la carta", "Dásela a la paloma"],
 ["El sabio usa la luciérnaga. Tómala", "Enciende el farol", "Saluda al vecino"],
 ["¿Quién puede tener razón? Lee", "Recoge el papel", "Sella la prueba"],
 ["Come en el banquete", "Salta sobre la caja", "Recoge el plato"],
 ["Para respirar sube con el viento", "Toca la campana", "Abre la puerta"],
 ["Para dar gracias toma el jarrón", "Equilíbrate en el balcón", "Salta dos veces frente al vecino"],
 ["Para pagar toma el imán", "Espera bajo las monedas", "Paga cinco"],
 ["Recoge el dinero", "Sube al carro y salta las vías"],
 ["Prueba algo delicioso. Toma la miel", "Salta sobre la caja"],
 ["Ponte la túnica", "Cruza el agua"],
 ["Toma el presente", "Cruza en verde", "Dáselo a mamá"],
 ["Alivia la tristeza. Toma la flor", "Llévala al hospital", "Saluda al niño"],
 ["Practica la paciencia. Espera bajo la palma", "Ve al atardecer"],
 ["Come el dulce", "Salta sobre la caja"],
 ["Puedes confiar. Ayuda al herido · Mantén Acción", "Devuelve el saludo"],
 ["Para alegrarse comparte el pan. Tómalo", "Sirve al vecino", "Sirve a mamá"],
 ["Probablemente llegue hoy. Toma la carta", "Dásela a la paloma"],
 ["Está oscuro. Por eso toma la luciérnaga", "Enciende el farol"],
 ["Busca la verdad en el libro", "Toma la prueba", "Sella el papel", "Entrégalo en casa"]]
const game27Calls=[["Salta al aire fresco", "Aterriza en la vía"],
 ["Pan para compartir · Acción", "Da pan al niño", "Comparte con el guardia"],
 ["Come el huevo del desayuno · Acción", "Rompe la caja", "Rompe la pila"],
 ["La cuenta es cinco. Imán · Acción", "Recoge cinco monedas", "Paga cinco · Acción"],
 ["Toma el hermoso cristal · Acción", "Cruza las espinas"],
 ["Siéntate tranquilo · Acción", "Ve al atardecer"],
 ["No seas tonto. Huye del carro", "Salta las cajas", "Cruza la bandera"],
 ["Muestra bondad. Toma el pan · Acción", "Da pan al minero", "Comparte con el vecino"],
 ["Techo débil. Toma la semilla · Acción", "Pasa bajo la rama", "Cruza el arco"],
 ["Busca calor en el sol", "Derrite el hielo · Acción"],
 ["Toma la sopa · Acción", "Rompe el cajón"],
 ["Elige la ropa de trabajo · Acción", "Cruza el fuego"],
 ["Haz feliz al niño. Regalo · Acción", "Salta las tablas", "Entrégalo en la clínica"],
 ["Vas a gastar dos. Elige dos · Acción", "Salta la vía", "Salta la segunda"],
 ["La oferta de plata. Imán · Acción", "Recoge cinco monedas"],
 ["Elige el futuro. Centro paseo, derecha carrera", "Pasa la puerta"],
 ["Para esperar usa el reloj · Acción", "Ve al atardecer"],
 ["Huye del enojo del dragón", "Salta las cajas", "Enciende el farol · Acción"],
 ["Ruta fácil. Salta al resorte", "Cruza el agua", "Ve a la bandera"],
 ["Para perdonar toma el pan · Acción", "Dáselo al guardia", "Comparte con el vecino"],
 ["Vuelve a creer. Luz · Acción", "Cruza las espinas", "Sube en elevador · Acción"],
 ["Paso largo. Salta a la piedra", "Salta a la roca", "Última piedra. Salta"],
 ["Seguramente espera correo. Carta · Acción", "Dásela a la paloma"],
 ["Además del farol toma la luciérnaga · Acción", "Enciende el farol · Acción", "Cruza la puerta"]]
const game28Calls=[["Venda para la herida · Acción", "Cura al herido · Mantén Acción"],
 ["Come el almuerzo · Acción", "Rompe la caja"],
 ["Ponte la camisa · Acción", "Cruza la ráfaga"],
 ["¿Vuelves a tener sed? Agua · Acción", "Rompe la caja", "Rompe la pila"],
 ["Ponte el sombrero · Acción", "Cruza bajo el sol"],
 ["Huye del necio", "Salta el saco", "Entra sin saltar"],
 ["Para pensar lee el libro · Acción", "Entrega el mensaje a la paloma"],
 ["Uvas para el vino · Acción", "Aplasta las uvas en la caja", "Llena la botella · Acción"],
 ["Hora de probarse la bota · Acción", "Cruza las espinas"],
 ["Usa la fuerza. Empuja · Acción", "Lleva la caja por el centro"],
 ["Toma la bendición · Acción", "Salta a la piedra", "Entrégala en la clínica"],
 ["Para ahorrar usa el imán · Acción", "Recoge cinco monedas", "Guárdalas en el cofre · Acción"],
 ["Vamos a probar el queso · Acción", "Rompe la caja"],
 ["Ponte el manto · Acción", "Cruza el viento", "Ve a la roca"],
 ["Lee sobre el pasado · Acción", "Busca el atardecer"],
 ["Vas a prometer ayuda. Agua · Acción", "Cura al herido · Mantén Acción"],
 ["Cumple la promesa. Pan · Acción", "Dáselo al guardia", "Comparte con el vecino"],
 ["Come el pastel sabroso · Acción", "Rompe la caja"],
 ["Sigue la paloma de la paz", "Suelta un globo · Acción", "Suelta el otro · Acción"],
 ["Sé valiente. Escudo · Acción", "Cruza el viento", "Salta al arco"],
 ["Sin temer a la roca, huye", "Salta la caja", "Ve a la bandera"],
 ["Para no equivocarse toma la luz · Acción", "Enciende el farol izquierdo · Acción"],
 ["Sin embargo queda otra nota. Tómala · Acción", "Sella la nota · Acción", "Entrégala en el castillo"],
 ["Aunque sople el viento toma la carta · Acción", "Dásela a la paloma"]]
const game29Calls=[["Ten cuidado. Ponte el casco", "Pasa bajo la rama"],
 ["Lee la regla. Espera en el cartel", "Toma el aviso", "Entrégalo a la paloma", "Sube a la balsa"],
 ["La estrella trae el éxito. Tómala", "Cruza las espinas"],
 ["Busca cada letra. Toma la luciérnaga", "Enciende la lámpara", "Toma la L", "Toma la U", "Completa LUZ con la Z"],
 ["Lee la frase. Espera en el libro", "Toma la hoja", "Sella la hoja"],
 ["Para sembrar toma la semilla", "Plántala en la tierra", "Cae sobre la flor", "Sube y salta en verde"],
 ["Corrige el error. Toma el gis", "Corrige el papel", "Envíalo con la paloma"],
 ["Salta dos veces frente al trabajador", "Toca la campana"],
 ["Para cobrar el salario toma el imán", "Espera bajo las monedas", "Guarda cinco en la bolsa"],
 ["Para dirigir el viaje elige el este", "Sube la cadena", "Ve a la bandera"],
 ["Pan para la limosna. Tómalo", "Dáselo al niño", "Comparte con el vecino"],
 ["Para congregarse espera al niño", "Corre a la placa", "Toca la campana"],
 ["Medicina para el ministerio. Tómala", "Entrégala en el hospital"],
 ["Recoge el mapa del mundo", "Llama a la barca", "Cruza en la balsa", "Deja el mapa en la mesa"],
 ["Salta bajo la lengua de la campana", "Golpea la otra desde abajo"],
 ["Tras el relámpago enciende el farol", "Abre el paso oculto", "Gira la rueda"],
 ["En la cocina usa la olla", "Toma la sopa", "Salta sobre la caja"],
 ["La creación comienza con la semilla. Tómala", "Siembra", "Toma agua", "Rebota en la flor"],
 ["Entra en la sala por arriba", "Rebota en la estrella"],
 ["Para ganar elige el escudo", "Cruza las espinas"],
 ["Evita caer. Aterriza en la piedra", "Salta a la roca", "Sube y salta en verde"],
 ["Busca el papel. Toma la luciérnaga", "Enciende la luz", "Recoge el papel"],
 ["Busca la razón. Espera en el libro", "Toma la hoja", "Sella la hoja"],
 ["El propósito es enviar la carta. Tómala", "Dásela a la paloma"],
 ["Recoge la caja", "Lanza desde la marca dorada"]]
const game30Calls=[["Corrige la mentira con tiza · Acción", "Salta la cerca", "Envía la corrección a la paloma"],
 ["Evita el fracaso. Huye del dragón", "Salta el saco", "Busca la bandera"],
 ["Para cumplir el encargo elige norte · Acción", "Salta a la cadena", "Entrega en la ranura"],
 ["Semilla para la tierra · Acción", "Plántala en la tierra", "Salta a la flor"],
 ["Resuelve el problema. Luciérnaga · Acción", "Enciende el farol · Acción"],
 ["Sigue al jefe", "Salta la primera vía", "Salta la segunda"],
 ["Escapa de la tormenta", "Salta el carro", "Entra en casa sin saltar"],
 ["Recoge la tarea · Acción", "Lanza al carro · Acción"],
 ["Para obedecer ve al oeste", "Salta a la cadena", "Busca al guardia"],
 ["Ayuda a la comunidad. Suelta un globo · Acción", "Libera el otro · Acción"],
 ["Muestra hospitalidad. Sábanas · Acción", "Salta la vía", "Entrégalas en la clínica"],
 ["Empieza la oración con el niño · Acción", "Corre a la capilla"],
 ["Para el sermón salta a la campana", "Abre el libro · Acción"],
 ["La unidad nos ayuda. Venda · Acción", "Cura al herido · Mantén Acción"],
 ["Hay sequía. Cruza al sol", "Derrite el hielo · Acción", "Ve al pozo"],
 ["Para cosechar toma semillas · Acción", "Salta al brote", "Recoge trigo · Acción"],
 ["Tira de la raíz · Acción", "Lánzala a las ramas · Acción"],
 ["Supera la dificultad. Verde · Acción", "Salta la escalera", "Busca la bandera"],
 ["Para arreglar la cerca empuja · Acción", "Lleva las tablas al centro"],
 ["Resiste la tentación. Huye del mazo", "Salta la caja", "Entra sin saltar"],
 ["Para la prueba salta al resorte", "Cruza el agua", "Busca la bandera"],
 ["Para luchar ponte la capa · Acción", "Cruza el viento"],
 ["Lee la consecuencia. Nota · Acción", "Sella el papel · Acción", "Entrega en el castillo"],
 ["Para demostrar tu valor toma el escudo · Acción", "Llévalo a la paloma"],
 ["Para admitir el error busca luz · Acción", "Enciende el farol · Acción", "Abre la puerta · Acción"]]
const game31Calls=[["Empieza el trabajo. Empuja desde la izquierda", "Baja la palanca"],
 ["Ejercita la memoria. Espera en el libro", "Toma la hoja", "Dásela a la paloma"],
 ["Para lograr salir gira la rueda", "Sube la escalera", "Cae en la bandera"],
 ["Entra en la iglesia", "Rebota en la estrella"],
 ["Forma la palabra SUR. Toma la luciérnaga", "Enciende la luz", "Busca la S", "Añade la U", "Completa SUR con la R", "Abre la puerta"],
 ["Para cantar salta bajo la campana", "Golpea la otra desde abajo", "Toma la nota"],
 ["Cruza el mar. Salta a la piedra", "Cae en la isla", "Aterriza en la arena"],
 ["Descubre el secreto. Enciende la luz", "Tira de la palanca", "Abre el paso"],
 ["Tu deber es rescatar. Lanza la estrella", "Libera el segundo globo", "Abre el candado"],
 ["Para ayudar toma la venda", "Entrégala en la clínica", "Activa la palanca"],
 ["Lleva la ofrenda. Toma la llave", "Recoge la medicina", "Cura al viajero · Mantén Acción"],
 ["El idioma es español. Lee el libro", "Toma la hoja", "Sella la hoja"],
 ["Evita la lluvia. Salta a la piedra", "Cae en la roca", "Salta al techo"],
 ["Para oír salta bajo la campana", "Golpea la segunda"],
 ["Come el fruto rojo", "Salta sobre la caja", "Abre con la llave"],
 ["Haz crecer la planta. Toma agua", "Trepa por el brote", "Aterriza en la bandera", "Salta la onda en la placa", "Tira de la palanca"],
 ["Entra en la habitación", "Rebota en la estrella", "Salta la onda", "Tira de la palanca"],
 ["Para resolver el acertijo toma la carta", "Dásela a la paloma", "Salta dos ondas en la placa", "Baja la palanca"],
 ["Para romper el muro toma el saco", "Lanza antes del muro"],
 ["Toma la madera", "Lanza desde la marca"],
 ["Para soportar el peso toma la llave", "Empuja la estatua desde la izquierda", "Abre la cerradura"],
 ["Para vencer toma el farol encendido", "Cruza las espinas"],
 ["Haz brotar una hoja. Toma la semilla", "Planta la semilla", "Rebota en la flor", "Aterriza en la bandera"],
 ["Para afirmar tu fe toma la luciérnaga", "Enciende el farol", "Abre la puerta"]]
const game32Calls=[["Mira por el telescopio", "Alcanza la oveja"],
 ["Salta dos veces junto al siervo", "Espera junto a la oveja"],
 ["Para la cosecha toma la semilla", "Planta la semilla", "Rebota en la flor", "Cae en el trigo"],
 ["Para la reunión espera al pastor", "Corre a la placa", "Ve a la casa"],
 ["Canta la alabanza. Salta bajo la campana", "Golpea la otra desde abajo"],
 ["Busca la solución en la carta. Tómala", "Dásela a la paloma"],
 ["Salta dos veces junto al vecino", "Abre la ventana"],
 ["Recoge la semilla", "Plántala", "Rebota en la flor", "Aterriza en la bandera"],
 ["Para resistir ponte el abrigo", "Atraviesa el viento"],
 ["Tu responsabilidad es la ropa. Tómala", "Lanza desde la marca"],
 ["Para servir rescata con la estrella", "Libera el otro globo"],
 ["Haz el esfuerzo. Empuja desde la izquierda", "Pasa por la puerta"],
 ["Espera al huésped", "Corre a la placa", "Abre la casa"],
 ["Ve al culto en la capilla", "Salta dos veces junto al pastor"],
 ["Ayuda al prójimo. Toma medicina", "Entrégala en la clínica", "Saluda al vecino"],
 ["Sube al cielo con el viento", "Cae en la nube"],
 ["Imita el trueno. Salta bajo la campana", "Activa el elevador", "Llega a la bandera"],
 ["Para florecer toma la semilla", "Siembra", "Rebota sobre la flor", "Aterriza en la bandera"],
 ["Vuelve a intentar el salto. Pisa el resorte", "Cae en el barco"],
 ["Para no perder al rebaño huye del león", "Cae en la caja", "Alcanza la oveja"],
 ["La lucha contra el frío. Toma el manto", "Cruza la ráfaga", "Deslízate"],
 ["Busca el argumento. Toma la luciérnaga", "Enciende la lámpara", "Lee el libro sin moverte"],
 ["Lee la causa. Toma la hoja", "Sella el papel", "Entrégalo en la ranura"],
 ["No puedes negar ayuda. Toma la carta", "Dásela a la paloma", "Abre la casa"]]
const game33Calls=[["Para reconocer el sello mira el escudo", "Recoge la carta", "Salta a la piedra", "Envíala con la paloma"],
 ["No basta suponer. Toma la luciérnaga", "Ilumina el farol"],
 ["Activa la rueda de la torre", "Sube los peldaños", "Cae en la bandera"],
 ["Ilumina la mina", "Toma la bomba", "Explota el muro", "Abre el paso"],
 ["Los celos despiertan al dragón. Huye", "Cae en el saco", "Salta a la caja", "Cruza el arco"],
 ["Para estudiar espera junto al libro", "Recoge la hoja", "Sella la hoja"],
 ["Recoge la bolsa", "Lanza desde la marca"],
 ["Cumple el compromiso. Lanza la estrella", "Libera el otro globo"],
 ["Para recoger plata toma el imán", "Espera bajo las monedas", "Abre el cofre"],
 ["Lleva la salvación. Toma medicina", "Entrégala en la clínica", "Saluda"],
 ["Busca la santidad en la estrella", "Cruza las espinas"],
 ["Entra en el teatro", "Rebota sobre la estrella"],
 ["La eternidad. Espera bajo el reloj", "Ve al atardecer"],
 ["Tienes el derecho de pasar. Empuja a la derecha", "Baja la palanca"],
 ["La riqueza viaja en carro. Sube", "Aterriza en la bandera"],
 ["Salta dos veces con el rey", "Toma la corona", "Llévala al trono"],
 ["Recobra la confianza. Toma la venda", "Cura al herido · Mantén Acción"],
 ["La traición soltó al león. Huye", "Salta a la caja", "Cae en el saco", "Ve al arco"],
 ["Muestra compasión. Toma pan", "Sirve al niño", "Comparte con el vecino"],
 ["Para contar toca la campana", "Toca la segunda", "Recoge el dos", "Envía el número a la paloma"],
 ["De hecho hay luz. Toma la luciérnaga", "Cruza el arco", "Enciende el farol"],
 ["En definitiva toma la hoja", "Sella la hoja", "Ponla en la ranura"],
 ["Para levantar la escalera tira de la palanca", "Sube los escalones", "Cae en la bandera"],
 ["El destino está al este. Elige este", "Sube por la cadena", "Llega a la señal"],
 ["La apariencia engaña. Enciende el farol", "Descubre el paso", "Mira por el telescopio"]]
const game34Calls=[["Para apoyar a los cautivos lanza la estrella", "Libera el otro globo"],
 ["La redención requiere la llave de flecha. Tómala", "Abre el candado"],
 ["Busca la evidencia en el cuadro", "Toma la hoja", "Envíala con la paloma"],
 ["Comparte la gracia. Toma medicina", "Entrégala en la clínica"],
 ["Para sugerir una salida toma la luciérnaga", "Enciende el farol", "Abre la puerta"],
 ["Tras arrepentirse necesita una venda. Tómala", "Ayúdalo · Mantén Acción", "Activa la luz siete segundos"],
 ["Recoge la ley escrita", "Pon el sello", "Pon la hoja en el libro"],
 ["Sirve con humildad. Toma pan", "Dale pan al vecino", "Comparte con el niño"],
 ["El perdón libera. Lanza la estrella", "Libera el segundo globo", "Abre el candado"],
 ["Alivia la pobreza. Toma la cesta", "Recoge el pan", "Entrégalo en la clínica"],
 ["En efecto falta luz. Enciende el farol", "Toma la carta", "Envía con la paloma"],
 ["Busca la libertad. Toma la llave grande", "Abre el candado", "Libera al guardia"],
 ["Equilibra la justicia. Empuja desde la izquierda", "Mueve la palanca"],
 ["Vuelve al pueblo", "Salta dos veces con el vecino", "Salta dos veces con el niño"],
 ["Para la viuda toma agua del pozo", "Ayúdala · Mantén Acción", "Enciende el farol"],
 ["Supera la desconfianza. Toma el escudo", "Cruza las espinas"],
 ["En la soledad espera bajo el pino", "Ve al atardecer", "Tira de la palanca"],
 ["Alivia la decepción. Toma el pan", "Comparte con el niño", "Sirve a mamá"],
 ["Te quiere traicionar. Huye del guardia", "Cae en la caja", "Salta a la pila", "Cruza la puerta"],
 ["Muestra ternura. Lanza una estrella", "Libera el otro globo", "Espera en la silla"],
 ["Sigue el anhelo de luz. Toma el farol", "Cruza las espinas"],
 ["Si bien hay sombra toma la luciérnaga", "Enciende el farol"],
 ["Así pues toma la hoja", "Sella la hoja", "Ponla en la ranura"],
 ["La providencia da agua. Toma la jarra", "Llénala en el pozo", "Llévala a la clínica", "Sirve al niño"],
 ["Extrae la esencia · Mantén Acción", "Toma el frasco", "Dáselo a la paloma"]]
const game35Calls=[["Para rechazar el oro toma la carta · Acción", "Salta la primera red", "Devuélvela a la paloma"],
 ["Busca la conclusión. Luciérnaga · Acción", "Enciende la luz · Acción", "Lee el libro"],
 ["Escucha a la conciencia. Nota · Acción", "Sella el papel · Acción", "Entrégalo en el castillo"],
 ["Busca el cuadro del museo", "Entra sin saltar", "Salta a la estrella"],
 ["Evita la guerra. Escudo · Acción", "Cruza las espinas", "Sigue a la paloma"],
 ["Busca la sabiduría en el libro · Acción", "Dáselo a la paloma"],
 ["Para preguntar toma la luz · Acción", "Enciende el farol · Acción", "Habla con el vecino"],
 ["Acaba con la esclavitud. Llave grande · Acción", "Salta la escalera", "Abre la cerradura"],
 ["Entra en el palacio", "Salta a la estrella"],
 ["Busca oro. Imán · Acción", "Recoge cinco monedas"],
 ["Muestra misericordia. Suelta el globo · Acción", "Salta al resorte", "Libera el otro · Acción"],
 ["Muestra gratitud. Sigue al niño", "Salta la primera red", "Salta la segunda red"],
 ["Activa la señal del juez · Acción", "Corre a la estatua"],
 ["Busca el ladrillo del edificio", "Entra sin saltar", "Salta a la estrella"],
 ["Para defender al niño toma luz · Acción", "Cruza las espinas", "Busca al niño"],
 ["Vamos a trabajar. Empuja · Acción", "Lleva la piedra al centro"],
 ["Dale consuelo. Toma las sábanas · Acción", "Salta los escalones", "Entrega en la clínica"],
 ["Para reconciliar toma la venda · Acción", "Cura al herido · Mantén Acción"],
 ["Huye de la angustia del gigante", "Salta el saco", "Llega a la bandera"],
 ["No obstante toma la nota · Acción", "Sella la nota · Acción", "Entrégala al castillo"],
 ["Para regresar ve al norte", "Salta la cadena", "Cruza el arco"],
 ["Dado que hay correo toma la carta · Acción", "Dásela a la paloma"],
 ["Ahora bien busca la luciérnaga · Acción", "Enciende la lámpara · Acción"],
 ["Para empezar salta a la campana", "Pasa la puerta sin saltar"]]
const game36Calls=[["Para convencer al guía toma el mapa · Acción", "Toca la campana", "Envíalo con la paloma"],
 ["Deja la culpa atrás. Huye del dragón", "Salta el tronco", "Enciende el farol · Acción"],
 ["Usa el discernimiento. Hoja sellada · Acción", "Pon otro sello · Acción", "Entrega en la torre"],
 ["Para contradecir al guía busca luz · Acción", "Enciende la lámpara · Acción"],
 ["Muestra arrepentimiento. Libera al niño · Acción", "Baja el otro globo · Acción"],
 ["Demuestra tu fidelidad. Venda · Acción", "Salta en el resorte", "Llévala al hospital"],
 ["Huye del pecado. Evita el tesoro", "Salta la caja", "Busca la luz · Acción"],
 ["Corrige la injusticia. Empuja la estatua · Acción", "Sigue hasta la placa"],
 ["Termina el castigo. Llave grande · Acción", "Salta la escalera", "Abre el candado"],
 ["Cayó el puente. Por consiguiente avisa · Acción", "Envía la carta con la paloma"],
 ["Para advertir del peligro salta a la campana", "Salta a la otra"],
 ["La envidia despierta al león. Corre", "Salta el saco", "Busca el pino"],
 ["Agua para el pobre · Acción", "Cura al herido · Mantén Acción"],
 ["Sigue al guardia del gobierno", "Salta la piedra", "Salta la vía"],
 ["Pan para el huérfano · Acción", "Dáselo al niño", "Comparte con la madre"],
 ["Para oprimir la placa empuja la caja · Acción", "Llévala al centro"],
 ["Para consolar al niño baja el globo · Acción", "Baja el segundo · Acción"],
 ["Muestra lealtad. Medicina · Acción", "Salta en el puente", "Entrega en la clínica"],
 ["Deja atrás el rencor. Huye del gigante", "Salta el carro", "Entra al túnel"],
 ["Busca serenidad. Descansa · Acción", "Contempla el ocaso"],
 ["Apagaron la luz a propósito. Luciérnaga · Acción", "Enciende el farol · Acción"],
 ["Puesto que falta el sello toma la carta · Acción", "Sella el mensaje · Acción", "Entrega en la torre"],
 ["Expresa tu voluntad por escrito · Acción", "Envíala con la paloma"],
 ["Resuelve el misterio. Farol · Acción", "Salta los escalones", "Cruza el arco"]]
const game37Calls=[["Elige el sentido hacia el este", "Toma el mapa", "Dáselo a la paloma"],
 ["Para cambiar de ruta empuja la caja a la derecha", "Activa la palanca"],
 ["De memoria busca la luciérnaga", "Enciende el farol", "Aterriza en la bandera"],
 ["Hacia la cumbre. Tira de la cadena · Mantén Acción", "Trepa por el brote", "Aterriza en la bandera"],
 ["Busca el resplandor de la luciérnaga", "Enciende el farol", "Abre el escondite"],
 ["Practica la virtud. Rescata la estrella", "Sube por la cadena", "Salva la otra estrella"],
 ["Para construir empuja la caja a la derecha", "Activa la palanca"],
 ["Para recibir el premio toma el regalo", "Lánzalo al carro desde la derecha"],
 ["Busca la plenitud. Protégete con la estrella", "Cruza las espinas", "Sube por la cadena"],
 ["La peregrinación empieza en la piedra", "Salta a la roca", "Llega a la última piedra"],
 ["Para sentir alivio toma la medicina", "Entrega en la clínica"],
 ["Imita al profeta. Salta dos veces", "Lee sin moverte un segundo"],
 ["Para ver nacer la flor toma semillas", "Plántalas en la tierra", "Rebota en la flor"],
 ["Para ensalzar la bandera activa el engranaje", "Sube la escalera", "Aterriza en la bandera"],
 ["Para acatar la orden elige el este", "Sube por la cadena", "Aterriza en la bandera"],
 ["Para aludir al bosque toma hojas", "Toma papel", "Sella el mensaje"],
 ["Para amonestar salta bajo la campana", "Golpea la segunda al saltar"],
 ["Usa el segundo asiento. Espera dos segundos", "Camina al ocaso"],
 ["Muestra clemencia. Toma la venda", "Ayuda al herido · Mantén Acción"],
 ["Con entereza empuja la estatua a la derecha", "Activa la palanca", "Abre la puerta"],
 ["Toma el número siete", "Entrégalo a la paloma"],
 ["Practica el desprendimiento. Toma pan", "Comparte con el niño", "Dale pan al vecino", "Deslízate cuesta abajo"],
 ["Para leer el periódico toma la luciérnaga", "Enciende el farol", "Lee quieto un segundo"],
 ["Activa internet en la antena", "Descubre la escalera", "Abre el arco de la derecha"]]
const game38Calls=[["La paradoja está en la hoja sellada · Acción", "Riega la flor", "Envíala con la paloma"],
 ["De repente suena la campana. Salta", "Busca al vecino"],
 ["Huye del vicio. Evita el cofre", "Salta la caja", "Busca la flor"],
 ["Salta con perseverancia en el resorte", "Salta otra vez", "Alcanza la bandera"],
 ["No empujes en vano. Estatua · Acción", "Empuja hasta la placa"],
 ["Descansa a solas bajo el pino · Acción", "Mira el ocaso"],
 ["Sigue el sendero. Salta a la piedra", "Salta a la flor", "Recoge la manzana"],
 ["Inicia el cántico. Salta a la campana", "Salta a la segunda"],
 ["Ilumina la profecía. Luciérnaga · Acción", "Enciende el farol · Acción", "Lee la piedra"],
 ["Para matizar el dibujo toma papel · Acción", "Añade tinta · Acción", "Pon el sello"],
 ["Sin desistir espera el verde", "Cruza el puente", "Busca la bandera"],
 ["Cruza el abismo. Salta a la roca", "Salta a la piedra", "Salta a la isla"],
 ["Para ponderar la carga empuja la caja · Acción", "Sigue hasta la placa"],
 ["Para enaltecer al rey toma la corona · Acción", "Salta los escalones", "Alza la bandera"],
 ["Tras cavilar toma la carta · Acción", "Elige la paloma"],
 ["Para pregonar salta a la campana", "Activa la señal · Acción"],
 ["Actúa con sensatez. Descansa · Acción", "Contempla el ocaso"],
 ["Huye de la soberbia del gigante", "Salta el carro", "Cruza el arco sin saltar"],
 ["Sigue con rectitud. Salta a la cadena", "Llega a la bandera"],
 ["Busca el sosiego. Descansa · Acción", "Espera la luz verde", "Ve a la flor"],
 ["La codicia atrae monedas. Imán · Acción", "Busca la moneda", "Abre el cofre · Acción"],
 ["Para leer la lista toma la luciérnaga · Acción", "Enciende el farol · Acción", "Lee la hoja"],
 ["Toma la revista · Acción", "Pon el sello · Acción", "Entrega en el buzón"],
 ["Manzana para el mono · Acción", "Rebota sobre el mono", "Busca el mirador"]]
const game39Calls=[["Para terminar elige la llave cuadrada · Acción", "Tira de la cuerda", "Abre el candado"],
 ["Descansa con prudencia bajo la palmera · Acción", "Mira el ocaso"],
 ["Para enviar toma la carta · Acción", "Dásela a la paloma"],
 ["Hay que tener paciencia. Espera el verde", "Sube a la balsa · Acción"],
 ["Para mover la caja pulsa Acción", "Sigue hasta la placa"],
 ["Para no morir huye de la tormenta", "Salta a la piedra", "Enciende el farol · Acción"],
 ["Descansa un minuto junto al reloj · Acción", "Contempla el ocaso"],
 ["La renuncia al tesoro salva al niño · Acción", "Libera el otro globo · Acción"],
 ["Para hacer caso salta a la cadena izquierda", "Tira de la cuerda"],
 ["Medicina para la aflicción · Acción", "Salta la roca", "Entrega en la clínica"],
 ["Ilumina el salmo. Luciérnaga · Acción", "Enciende el farol · Acción", "Lee el libro"],
 ["Para esclarecer el camino toma luz · Acción", "Salta los escalones"],
 ["Para sopesar empuja la estatua · Acción", "Sigue hasta la placa"],
 ["Para crear vida toma semillas · Acción", "Siembra en el barro", "Salta a la flor"],
 ["Hay que persistir. Salta al resorte", "Alcanza la isla", "Activa la señal · Acción"],
 ["Para ahondar el canal toma la piedra · Acción", "Lanza a las ramas · Acción"],
 ["Navega con mesura. Balsa · Acción", "Espera el verde", "Llega a la roca"],
 ["Con mansedumbre toma la venda · Acción", "Cura al herido · Mantén Acción"],
 ["Parece un siglo. Descansa bajo el pino · Acción", "Mira el atardecer"],
 ["Huye del desasosiego de la tormenta", "Salta a la roca", "Alcanza la arena"],
 ["Evita la avaricia. Imán · Acción", "Reúne cinco monedas", "Dónalas al viajero · Acción"],
 ["Toma la página · Acción", "Salta a la piedra", "Llévala al sello"],
 ["Toma la noticia · Acción", "Envíala con la paloma", "Enciende el farol · Acción"]]
const game40Calls=[["Resuelve el dilema. Toma la hoja sellada", "Salta dos veces con el rey", "Envíala con la paloma"],
 ["Para dar fruto toma semillas", "Plántalas en la tierra", "Rebota en la flor", "Recoge la manzana"],
 ["Salta a la campana con júbilo", "Salta a la segunda"],
 ["Para leer la parábola toma luz", "Enciende el farol", "Lee el libro sin moverte"],
 ["Para discernir elige papel", "Sella la hoja", "Entrégala en la ranura"],
 ["Huye de la insensatez. Despierta al león", "Aterriza en el saco", "Llega al asiento"],
 ["Con templanza espera la cabina", "Descansa bajo el pino", "Camina al ocaso"],
 ["El sacrificio empieza en la cabina", "Libera el primer globo", "Rescata el otro"],
 ["Sin querer cayó un muro. Toma el saco", "Lánzalo desde la izquierda"],
 ["Imita al peregrino. Salta dos veces", "Cruza el arco a pie"],
 ["Sigue la senda. Salta a la piedra", "Aterriza en la roca", "Salta a la última piedra", "Activa la palanca"],
 ["Busca la gloria. Toma la estrella", "Cruza las espinas"],
 ["Para no menoscabar el puente empuja la caja", "Activa la palanca"],
 ["Para fomentar el crecimiento toma semillas", "Siembra en la tierra", "Rebota en la flor", "Abre la ventana"],
 ["Hay que perseverar. Rebota en el resorte", "Aterriza en la piedra"],
 ["Para inferir quién reina toma la corona", "Dásela a la paloma", "Sube en la cabina"],
 ["Para exhortar salta a la campana", "Salta la onda roja", "Sube en la cabina"],
 ["Practica la austeridad. Toma pan", "Recoge la bolsa", "Lánzala desde la franja dorada"],
 ["Actúa con integridad. Toma la medicina", "Entrega en la clínica"],
 ["Huye de la presunción. Despierta al dragón", "Salta a la caja", "Aterriza en la pila", "Cruza el arco a pie"],
 ["Practica la generosidad. Toma pan", "Dale pan al niño", "Comparte con el guardia", "Haz una reverencia"],
 ["Para leer el artículo toma luz", "Enciende el farol", "Lee sin moverte"],
 ["Recoge el mensaje", "Pon el sello", "Entrega al rey", "Cruza la puerta a pie", "Aterriza en el amanecer"]]
export function pathCall(g:any,side:boolean,id:number){
 const b=g.goal(),s=g.s
 if(!s.paired&&!s.trace&&b&&g.task()[3].some((p:any)=>side?(!s.phase&&['other','wrong'].includes(p[3])||p[3]==='falseBlock'&&b[3]==='bump'):p.move==='miss'&&p.z===b.z)){
  const move=side?b[3]:b.move
  if(id===2&&['wait','push','catch'].includes(move))return g.task()[0]+' · '+(move==='wait'?'Espera':move==='push'?'Acción y empuja':'Salta encima')
  if(s.cart&&side&&s.rails?.some((x:number)=>x>s.x&&x-s.x<3.6))return '¡Salta la barrera!'
  if(move==='green'||move==='traffic')return s.clock%4<2.45?'Pasa':'Espera'
  if(move==='clock')return s.clock%2<=1?'¡Ahora! · Acción':'Espera la señal'
  if(move==='heal'||move==='pull')return 'Mantén Acción'
  return g.task()[0]+' · '+(['jump','bounce','bump','echo'].includes(move)?'Salta': ['walk','land','door','dip','touch','dash','catch'].includes(move)?'Avanza':'Acción')
 }
 if(id===19&&s.arena)return s.arena<2?['Fuego · Ve a la izquierda','Onda · Salta','Alas · Mantén Acción'][s.counters]:'Salta sobre el sello · '+['Derecha','Izquierda','Centro'][s.counters]
 if(!b){
  if(id===0&&s.n===0)return 'Corre a los techos ↑'
  return 'Avanza'
 }
 if(id===8&&s.belt)return Math.abs(s.belt-27)<1.55?'¡Ahora! · Acción':s.belt<27?'Espera la zona amarilla':'Se pasó la vasija'
 if(side&&[6,9,10,13].includes(id)&&b[3]==='clock'&&Math.abs(s.x-b[0])<1.23&&Math.abs(s.y-b[1])<1.1)return s.clock%2<=1?'¡Ahora! · Acción':'Espera la señal'
 const dx=side?(b[3]==='toss'?b[4]:b[0]+s.pushed)-s.x:b.x-s.x
 const dir=Math.abs(dx)<(side?.65:.72)?(side?'Aquí':'Recto'):dx<0?'← Izquierda':'Derecha →'
 const op=side?b[3]:b.move
 if(id===16&&op==='winches'&&s.winch)return s.winch===1?'Palanca derecha → · Acción':'← Palanca izquierda · Acción'
 if(id===16&&op==='waveJump')return s.shock>s.x&&s.shock-s.x<3?'¡Salta ahora!':'Espera la onda roja'
 if(id===16&&op==='traffic'&&s.clock%4>=2.45)return 'Rojo · Espera'
 if(id===18&&op==='cage'&&Math.abs(dx)<1.1)return s.ladder?'Subiendo':g.cage(b[0])>.23?'Espera la cabina':'Sube · Acción'
 if((id===18||id===21)&&op==='traffic'&&s.clock%4>=2.45)return 'Rojo · Espera'
 if((id===14||id===16||id===18||id===22||id===24||id===32)&&s.cart)return s.rails.some((x:number)=>x>s.x&&x-s.x<3.6)?'¡Salta la barrera!':'Prepárate para saltar'
 if(id===30&&op==='quake'&&Math.abs(dx)<1.4)return s.shock>1.19?'¡Salta ahora!':s.pulses?'Espera la segunda onda':'Espera la onda'
 if(id===30&&op==='throw'&&dx<10)return dx>0?'Lanza ahora · Acción':'Retrocede a la izquierda'
 if(id===24&&s.n===0&&s.y<2)return Math.abs(s.x-9)<.85?'Vuelve a la clínica · Acción':s.x<9?'Escalera →':'← Escalera'
 if(id===24&&op==='gavel'&&Math.abs(dx)<1.4)return s.shock>1.18?'¡Salta ahora!':'Espera la onda'
 if(id===31&&s.pair)return s.pair===1?Math.abs(s.y-18)<.65?'¡Salta ahora!':'Espera la otra cabina':'Cruzando'
 if(id===14&&s.pair)return s.pair===2?'Cruzando':Math.abs(s.y-18)<.65?'¡Salta ahora!':'Espera al elevador'
 if(id===14&&op==='bird'&&Math.abs(dx)<1&&Math.abs(s.y-b[1])<1)return Math.cos(s.clock*2)<-.3?'Espera la ventana':'¡Entrega! · Acción'
 if(id===13&&op==='sneak'&&s.ghost)return dir+' · Pasa sin ruido · '+Math.ceil(s.ghost)+' s'
 const sentence=g.task()[1].split(/[.!?]| y /)[0]
 const call=id===0?yardCalls[s.n]?.[s.phase]:id===1?marshCalls[s.n]?.[s.phase]:id===2?(op==='refill'?'Recoge agua para el fuego':villageCalls[s.n]?.[s.phase]):id===3?sinaiCalls[s.n]?.[s.phase]:id===4?gateCalls[s.n]?.[s.phase]:id===5?(op==='climb'&&s.n===7?'Sube a la fiesta por la cadena':courtCalls[s.n]?.[s.phase]):id===6?dustCalls[s.n]?.[s.phase]:id===7?twinCalls[s.n]?.[s.phase]:id===8?(s.belt?'Suelta sobre la rejilla':forgeCalls[s.n]?.[s.phase]):id===9?(op==='route'?(s.dir>0?'Vacía el estanque →':'Usa la puerta alta ←'):bathCalls[s.n]?.[s.phase]):id===10?game11Calls[s.n]?.[s.phase]:id===11?game12Calls[s.n]?.[s.phase]:id===12?game13Calls[s.n]?.[s.phase]:id===13?game14Calls[s.n]?.[s.phase]:id===14?game15Calls[s.n]?.[s.phase]:id===15?game16Calls[s.n]?.[s.phase]:id===16?game17Calls[s.n]?.[s.phase]:id===17?game18Calls[s.n]?.[s.phase]:id===18?game19Calls[s.n]?.[s.phase]:id===19?game20Calls[s.n]?.[s.phase]:id===20?game21Calls[s.n]?.[s.phase]:id===21?game22Calls[s.n]?.[s.phase]:id===22?game23Calls[s.n]?.[s.phase]:id===23?game24Calls[s.n]?.[s.phase]:id===24?game25Calls[s.n]?.[s.phase]:id===25?game26Calls[s.n]?.[s.phase]:id===26?game27Calls[s.n]?.[s.phase]:id===27?game28Calls[s.n]?.[s.phase]:id===28?game29Calls[s.n]?.[s.phase]:id===29?game30Calls[s.n]?.[s.phase]:id===30?game31Calls[s.n]?.[s.phase]:id===31?game32Calls[s.n]?.[s.phase]:id===32?game33Calls[s.n]?.[s.phase]:id===33?game34Calls[s.n]?.[s.phase]:id===34?game35Calls[s.n]?.[s.phase]:id===35?game36Calls[s.n]?.[s.phase]:id===36?game37Calls[s.n]?.[s.phase]:id===37?game38Calls[s.n]?.[s.phase]:id===38?game39Calls[s.n]?.[s.phase]:id===39?game40Calls[s.n]?.[s.phase]:null
 const words=call||pathVerbs[op]||(sentence.length<39?sentence:'Usa Acción')
 if(side){
  if(call){
   const vertical=id===10&&op==='climb'?'':b[1]-s.y>1?' · Sube':s.y-b[1]>1?' · Baja':''
   const button=['fill','use','pour','take','serve','buy','light','fragile','chase','warp','thaw','unlock','throw','refill','climb','blast','dish','toss','plant','power','mix','bird','ferry','rescue','link','latch','sweep','bow','free','choice','protect','stool','open','stamp','settle','float','clock','drain','giant','tiny','swap','balance','timed','date','belt','freeze','stop','valve','cool','board','flood','dive','air','spout','either','route','exit','scan','slide','swing','dig','halt','drink','vanish','grapple','stroll','fork','railRun','transfer','soar','pay','winches','cage','shutter','healHeart','spell','loop','cage'].includes(op)?' · Acción':''
   return dir+([9,10].includes(id)&&vertical===' · Sube'&&call.startsWith('Sube ')?'':vertical)+' · '+call+button
  }
  if(op==='echo')return dir+' · Salta dos veces'
  if(op==='pull')return dir+' · Mantén Acción'
  if(op==='throw'&&dx>0&&dx<10)return 'Lanza ahora · Acción'
  if(!['walk','land','dash','catch','bounce','wait','release','crush','crawl','guard','paint','smash','attract','bump','push','rush','sneak','traffic','bossLatch','bump','fragileWalk'].includes(op)&&!words.includes('Acción'))return dir+' · '+words+' · Acción'
 }
 return (op==='eitherRail'?'':dir+' · ')+words
}
export function shortStage(tip:string){
 if(tip.length<=44)return tip
 const first=tip.split(/(?<=[.!?])\s/)[0]
 return first.length<=58?first:first.split(/, | y /)[0]
}
type Blast={start:number,drawn?:number,elapsed:number,px:number,py:number,kind:string,title:string}
const bursts:Blast[]=[]
export function clearBursts(){bursts.length=0}
/** Where coins fly to: the coin counter of the full-screen frame (the old frame kept it top left of the middle). */
export const coinHome={x:0,y:0}
export function burst(kind:string,title:string,anchor?:any){
 if(kind==='hit'||kind==='blast'||kind==='counter')for(let i=bursts.length-1;i>=0;i--)if(['coin','win','gold','contact'].includes(bursts[i].kind))bursts.splice(i,1)
 const now=performance.now(),last=bursts.at(-1)
 if(last&&now-last.start<180&&last.kind===kind&&last.title===title)return
 if(last&&now-last.start<100&&last.kind==='hit'&&kind==='hit')return
 if(bursts.length>=7)bursts.shift()
 bursts.push({kind,title,elapsed:0,start:now,px:anchor?.u??.5,py:anchor?.v??.66})
}
export function paintBursts(c:CanvasRenderingContext2D,w:number,h:number,hero?:{x:number,y:number,h:number}){
 const now=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 for(const b of bursts){
  b.elapsed+=b.drawn===undefined?65:Math.min(65,Math.max(0,now-b.drawn))
  b.drawn=now
 }
 while(bursts.length&&bursts[0].elapsed>2050)bursts.shift()
 const recent=bursts.slice().reverse().filter(b=>b.title&&b.elapsed<1850)
 const featured=recent.find(b=>b.kind==='heart')??recent[0]
 const scale=Math.min(1.25,w/380,h/340)
 for(const b of bursts){
  const t=b.elapsed/1000,hit=b.kind==='hit',gold=b.kind==='gold',small=b.kind==='coin'
  const colors=hit?['#ff432a','#ff9922','#fff7be','#a62a28']:gold?['#ffbf23','#ffffd6','#65ffdf','#ff75c8']:['#ffb124','#fff6a1','#ffffff','#56efb6']
  if(t>1.65||reduced||b.kind==='arrival')continue
  c.save()
  if(hit&&t<.55){
   const shade=c.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)*.5)
   shade.addColorStop(.35,'transparent');shade.addColorStop(1,'#ed2525')
   c.globalAlpha=.8*(1-t/.55);c.fillStyle=shade;c.fillRect(0,0,w,h)
  }
  c.globalAlpha=1
  if(drawContact(c,b,t,w,h,scale)){c.restore();continue}
  for(let j=0;j<(gold?3:1);j++){
   const a=t-j*.21
   if(a<0||a>1.12)continue
   const x=(j===0?b.px:j===1?.22:.78)*w,y=(j===0?b.py:.31+.08*j)*h
   const radius=(small?34:gold?123:112)*scale
   c.globalAlpha=Math.max(0,1-a*2.6)
   const glow=c.createRadialGradient(x,y,0,x,y,radius)
   // Let the child see the next landing through a shower of sparks.
   if(gold&&hero){
    c.globalAlpha*=.53
    glow.addColorStop(0,'transparent');glow.addColorStop(.43,'#ffb12400');glow.addColorStop(.65,'#ffbf23be')
   }else{glow.addColorStop(0,'#fffed5');glow.addColorStop(.36,colors[0])}
   glow.addColorStop(1,'transparent')
   c.fillStyle=glow;c.fillRect(x-radius,y-radius,2*radius,2*radius)
   c.strokeStyle='#fff9d2';c.lineWidth=6*scale
   c.beginPath();c.arc(x,y,radius*Math.min(1,a*3),0,7);c.stroke()
   const n=small?10:hit?42:gold&&hero?31:58
   for(let i=0;i<n;i++){
    const angle=i*2.399+j,life=.52+(i%7)*.098
    if(a>life)continue
    const dx=Math.cos(angle),dy=Math.sin(angle),r=radius*(.45+.1*(i%8))*(1-Math.exp(-4*a))
    const px=x+dx*r,py=y+dy*r+radius*(a*a*.98-a*.54)
    c.globalAlpha=Math.min(1,(life-a)*3.5)
    if(gold&&hero&&hero.h>0){
     const distance=Math.hypot(px-hero.x,py-hero.y+hero.h*.5)/hero.h
     if(distance<.65)continue
     c.globalAlpha*=Math.min(1,(distance-.65)*3)
    }
    c.strokeStyle=colors[i%4];c.lineWidth=scale*(2+i%4)
    const tail=radius*(.03+.18*Math.exp(-5*a))
    c.beginPath();c.moveTo(px,py);c.lineTo(px-dx*tail,py-dy*tail);c.stroke()
    if(i%4===0){c.fillStyle='#fff';c.fillRect(px-4,py,9,1.6);c.fillRect(px,py-4,1.6,9)}
   }
  }
  c.restore()
 }
 if(!featured)return
 const age=featured.elapsed/1000,bad=featured.kind==='hit'
 c.save();c.globalAlpha=Math.min(1,(1.85-age)*4)
 c.translate(w/2,Math.max(26,h*.13))
 const bump=reduced||featured.kind==='arrival'?1:1+.11*Math.sin(age*17)*Math.exp(-age*6)
 c.scale(bump,bump);c.font='900 '+Math.min(20,15+w/120)+'px system-ui'
 const wide=Math.min(w-34,c.measureText(featured.title).width+38)
 c.fillStyle=bad?'#6e1927':'#123e38';c.strokeStyle=bad?'#ff9375':'#ffdf61';c.lineWidth=2.5
 c.beginPath();c.roundRect(-wide/2,-19,wide,38,12);c.fill();c.stroke()
 c.textAlign='center';c.fillStyle=bad?'#fff4e5':'#fff4b1';c.fillText(featured.title,0,6,wide-20)
 c.restore()
}

// Different silhouettes communicate outcomes even with the sound off.
function drawContact(c:CanvasRenderingContext2D,b:Blast,t:number,w:number,h:number,k:number){
 const x=w*b.px,y=h*b.py
 if(b.kind==='bump'){ // a knock without losing a heart: a comic star and a little dust, no red
  if(t>.5)return true
  c.translate(x,y);c.scale(k,k);c.globalAlpha=clamp((.5-t)*4,0,1)
  const r=30*(1-Math.exp(-14*t))+8
  c.fillStyle='#fff3c4';c.strokeStyle='#e8912d';c.lineWidth=4;c.lineJoin='round';c.beginPath()
  for(let i=0;i<16;i++){const a=i*Math.PI/8-.2,q=i%2?r*.52:r;c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}
  c.closePath();c.fill();c.stroke()
  c.fillStyle='#efe0c2'
  for(let i=0;i<7;i++){const a=i*.9+.3,q=r*1.2+46*t;c.beginPath();c.arc(Math.cos(a)*q,Math.sin(a)*q*.7+10,Math.max(.5,5-9*t),0,7);c.fill()}
  return true
 }
 if(b.kind==='heart'){
  const rise=Math.min(1,t/.95)
  c.translate(x+(w*.5-x)*rise,y*(1-.68*rise))
  c.scale(k,k)
  c.globalAlpha=clamp((1.35-t)*3,0,1)
  c.fillStyle='#f95066';c.strokeStyle='#ffdf90';c.lineWidth=3
  c.shadowColor='#ffc669';c.shadowBlur=17
  c.beginPath();c.moveTo(0,24);c.bezierCurveTo(-4,14,-39,-4,-20,-20)
  c.bezierCurveTo(-12,-28,-3,-22,0,-15)
  c.bezierCurveTo(3,-22,12,-28,20,-20)
  c.bezierCurveTo(39,-4,4,14,0,24);c.fill();c.stroke()
  return true
 }
 if(b.kind==='hit'){
  c.translate(x,y)
  c.globalAlpha=Math.max(0,1-t*1.7)
  c.lineJoin='bevel'
  for(let j=0;j<3;j++){
   c.save();c.rotate(j*2.094+.23)
   const r=(1-Math.exp(-18*t))*112*k
   c.beginPath();c.moveTo(-7,-5);c.lineTo(-18,-r*.44);c.lineTo(5,-r*.49);c.lineTo(-6,-r);c.lineTo(23,-r*.37);c.lineTo(2,-r*.33);c.closePath()
   c.fillStyle='#ec1437';c.strokeStyle='#490e21';c.lineWidth=4;c.stroke();c.fill()
   c.beginPath();c.moveTo(0,-6);c.lineTo(-5,-r*.41);c.lineTo(14,-r*.42);c.lineTo(-4,-r*.91);c.strokeStyle='#ffded0';c.lineWidth=3;c.stroke();c.restore()
  }
  return true
 }
 if(b.kind==='counter'){
  c.translate(x,y);c.scale(k,k)
  c.globalAlpha=clamp(1.2-t*1.6,0,1)
  const r=155*(1-Math.exp(-6*t))
  c.strokeStyle='#7cffeb';c.lineWidth=6
  c.beginPath();c.ellipse(0,0,r,r*.44,-.46,0,7);c.stroke()
  for(let i=0;i<28;i++){
   const a=i*2.4+t*1.5,d=r*(.5+.13*(i%5))
   c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d*.6-65*t)
   c.rotate(a+2*t)
   c.fillStyle=['#85fff5','#ffe473','#fff','#177c8e'][i%4]
   c.beginPath();c.moveTo(-7,-4);c.lineTo(14,0);c.lineTo(-7,6);c.fill();c.restore()
  }
  c.globalAlpha=Math.max(0,1-t*2)
  const flash=c.createRadialGradient(0,0,0,0,0,96)
  flash.addColorStop(0,'#ffffed');flash.addColorStop(.37,'#65ffec');flash.addColorStop(1,'#2deef100')
  c.fillStyle=flash;c.fillRect(-96,-96,192,192)
  return true
 }
 if(b.kind==='blast'){
  c.translate(x,y);c.scale(k,k)
  const radius=1-Math.exp(-13*t)
  c.globalAlpha=clamp((1.55-t)*1.45,0,1)
  for(let i=0;i<18;i++){
   const theta=i*2.4,r=(52+i%5*13)*radius
   const a=Math.cos(theta)*r,d=Math.sin(theta)*r-56*t*t
   const size=(21+i%6*5)*radius*(1+t*.3)
   const f=c.createRadialGradient(a,d,1,a,d,size)
   f.addColorStop(0,t<.24?'#fb8b24':'#372b40');f.addColorStop(.71,'#584051cf');f.addColorStop(1,'#32243100')
   c.fillStyle=f;c.fillRect(a-size,d-size,2*size,2*size)
  }
  c.globalAlpha=Math.max(0,1-t*1.3)
  c.strokeStyle='#ffdf84';c.lineWidth=8
  c.beginPath();c.ellipse(0,28,radius*184,radius*44,0,0,7);c.stroke()
  for(let i=0;i<12;i++){
   const a=Math.sin(i*2.4)*51*radius,d=Math.cos(i*2.4)*44*radius-62*t
   const f=c.createRadialGradient(a,d,1,a,d,62*radius+2)
   f.addColorStop(0,'#fffadc');f.addColorStop(.45,'#ffc326');f.addColorStop(.76,'#ed4206');f.addColorStop(1,'#ff300000')
   c.fillStyle=f;c.fillRect(a-65,d-65,130,130)
  }
  for(let i=0;i<32;i++){
   c.save();c.rotate(i*2.4)
   c.fillStyle=i%2?'#ffeb87':'#ff8947';c.fillRect(0,(-106-i%7*15)*radius,3,12+i%3*7);c.restore()
  }
  return true
 }
 if(b.kind==='shatter'||b.kind==='stone'){
  c.translate(x,y);c.scale(k,k);c.globalAlpha=clamp((.92-t)*3,0,1)
  for(let i=0;i<24;i++){
   c.save();c.translate(Math.sin(i*2.4)*t*(150+i%5*32),t*(460*t-180-i%6*48));c.rotate(i+t*13)
   c.fillStyle=b.kind==='stone'?['#5a4553','#847688','#c8bab0'][i%3]:['#e6ac62','#b66630','#ffe1a0'][i%3]
   c.strokeStyle='#47252b';c.lineWidth=2
   c.beginPath();c.moveTo(-6,-5);c.lineTo(b.kind==='stone'?7:17,-4);c.lineTo(8,6);c.lineTo(-9,3);c.closePath();c.fill();c.stroke()
   c.restore()
  }
  return true
 }
 if(b.kind==='guarded'||b.kind==='contact'){
  c.translate(x,y);c.scale(k,k);c.globalAlpha=Math.max(0,1-t)
  c.strokeStyle=b.kind==='guarded'?'#78feff':'#f7de83';c.lineWidth=5
  c.beginPath()
  if(b.kind==='guarded'){
   c.moveTo(0,-64);c.lineTo(56,-42);c.quadraticCurveTo(56,50,0,74);c.quadraticCurveTo(-56,50,-56,-42);c.closePath();c.fillStyle='#52bfff70';c.fill()
  }else c.ellipse(0,26,43+45*t,13+16*t,0,0,7)
  c.stroke();return true
 }
 if(b.kind==='coin'||b.kind==='win'){
  const coins=b.kind==='coin'?1:5
  for(let i=0;i<coins;i++){
   const a=clamp((t-i*.04)*1.5,0,1)
   c.save();c.translate(x+((coinHome.x||w*.31)-x)*a*a+Math.sin(a*Math.PI)*(i-(coins-1)/2)*26,y-52*k+(coinHome.y-y+52*k)*a*a-67*Math.sin(a*Math.PI))
   c.scale(k*(.2+Math.abs(Math.cos(a*10))),k);c.globalAlpha=1-a**4
   c.beginPath();c.arc(0,0,11,0,7);c.fillStyle='#ffc230';c.fill();c.lineWidth=2;c.strokeStyle='#8f4811';c.stroke()
   c.fillStyle='#fff8b8';c.fillRect(-2,-7,4,14);c.restore()
  }
  return true
 }
 return false
}
