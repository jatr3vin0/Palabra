/**
 * THE ENGLISH OF EVERY TEXT ON THE APP'S OWN SCREENS. A page only writes "Otra vez"; paint/jsx-runtime.ts puts "again" under it, everywhere, as long as the help in English is on
 * (settings: Ayuda en inglés). A new text gets its line here (not when the page writes its own English beside it: <Gloss>); scripts/inspect/bare.cjs finds the ones that were forgotten (must be 0).
 */
const T = `
(las repetimos en todos los juegos)=we repeat them in every game|(práctica, no dan insignia)=practice, no badge|(un juego + un tema)=one game + one topic|Acciones y órdenes=Actions and orders|
|Ajustes=Settings|Aldeas del camino=Villages on the road|Algo=Some|Argumentos y debate=Arguments and debate
Armadura=Armor|Borrar progreso=Delete progress|Borrar todo=Delete all|Camino=Road|Instalar=Install|Pon Palabra en tu pantalla de inicio.=Put Palabra on your home screen.|Así juegas sin internet y tu progreso no se pierde.=That way you play without internet and your progress is not lost.|Toca Compartir.=Tap Share.|Toca Agregar a inicio.=Tap Add to Home Screen.|Abre Palabra desde ahí.=Open Palabra from there.|Copias=Copies|Copias del progreso=Copies of the progress|El juego guarda una copia cada día.=The game keeps a copy every day.|¿Volver a esta copia?=Go back to this copy?|Lo de ahora también se guarda.=What you have now is kept too.|Guardar copia=Save a copy|Abrir copia=Open a copy|Copia guardada.=Copy saved.|Ese archivo no es de Palabra.=That file is not from Palabra.|Descansar=Rest|Después=Later|
El camino a Belén=The road to Bethlehem|El camino está cerrado=The road is closed|El camino sigue=The road goes on|El mercado del pueblo=The village market|El pretérito=The past tense|El tiempo y cómo son las cosas=The weather, and what things are like|El tiempo y los planes=Weather and plans
El viaje y el camino=The journey and the road|Emociones y relaciones=Emotions and relationships|Es hora de descansar=Time to rest|Esta semana=This week|Esta semana:=This week:|Expresiones de uso común=Common expressions|Exámenes oficiales=Official exams|Fe y vida interior=Faith and inner life
Habla con:=Talk to:|Harapos y descalzo=Rags and bare feet|Ideas abstractas=Abstract ideas|Jugar con estas palabras=Play with these words|La Armadura de Dios=The Armor of God|La armadura ayuda a jugar. Nunca cambia lo que aprendes ni los exámenes.=Armor helps you play. It never changes what you learn, nor the exams.
La casa de Obed-Edom=The house of Obed-Edom|La ciudad y el camino=The city and the road|La comida y la mesa=Food and the table|La comunidad y la iglesia=Community and church|La familia y los amigos en detalle=Family and friends, up close|La llamada de los discípulos=The calling of the disciples
La naturaleza y el mundo=Nature and the world|La primera vez que consigas=The first time you get|ganas un cofre del tesoro.=you win a treasure chest.|La ropa y las compras=Clothes and shopping|La rutina del día y el cuerpo=The daily routine and the body|La salud y el cuerpo=Health and the body
|Leer la carta=Read the letter|Lengua literaria y bíblica=Literary and biblical language|Liga y rivales=League and rivals|Listo=Done|Los números y el tiempo=Numbers and time|Límite diario=Daily limit
|Luego=Later|Mando: palanca=Controls: stick|Mando: flechas=Controls: arrows|Matices y conectores=Nuances and connectors|
Mucho=A lot|Nada=None|Poco=A little|Opiniones y acuerdos=Opinions and agreements|Padres=Parents|Palabras de mi mundo=Words of my world|Palabras difíciles=Difficult words|Palabras nuevas=New words|Palabras nuevas que ya conoce=New words already known|Para padres=For parents|Crea un PIN=Create a PIN|PIN incorrecto=Wrong PIN|Peregrinos fantasma=Ghost pilgrims
Precisión y estilo=Precision and style|Primero llega a la Cruz=First reach the Cross|Primero llega a la Cruz.=First reach the Cross.|Problemas y soluciones=Problems and solutions|Repasos=Reviews|Sabiduría y proverbios=Wisdom and proverbs|Salir=Leave|Seguir=Go on|Seguir el camino=Follow the road
¡Seguir el camino!=Follow the road!|Seguir explorando=Keep exploring|Sentimientos y carácter=Feelings and character|Sigue jugando para aprender más palabras.=Keep playing to learn more words.|Sin liga, el juego sigue completo. Sin notificaciones, nunca.=Without the league the game is still complete. Never any notifications.
Sociedad y justicia=Society and justice|Sonidos: sí=Sounds: on|Sonidos: no=Sounds: off|Música: sí=Music: on|Música: no=Music: off|Sí=Yes|No=No|Termina el juego=Finish the game|Toca cada dibujo para oír la palabra.=Tap every picture to hear the word.|Todavía no la tienes=You do not have it yet|Trabajo y responsabilidad=Work and responsibility
Tu progreso está guardado.=Your progress is saved.|Tócalo para abrirlo=Tap it to open it|Tú=You|Usen estas palabras hoy en casa.=Use these words at home today.|Ver mi álbum=See my album|Volver=Back|Voz lenta: no=Slow voice: off|Voz lenta: sí=Slow voice: on
Vuelve mañana para mantener tu racha.=Come back tomorrow to keep your streak.|millas=miles|puntos=points|puntos para pasar a tu rival=points to pass your rival|¡A buscarla!=Let's find it!|¡A jugar!=Let's play!|¡Cofre del campamento!=Camp chest!|¡Correr!=Run!|¡Gracias!=Thank you!
¡Hola! — Primeros saludos=Hello! First greetings|¡Jugar!=Play!|¡Ninguna todavía!=None yet!|¡Un cofre!=A chest!|¡Vamos!=Let's go!|¡Misión cumplida!=Mission complete!|¡Casi lo logras!=So close!|moneda=coin|monedas=coins
Con las monedas comprarás armadura. Primero llega a la Cruz.=With coins you will buy armor. First reach the Cross.|Palabras que practicaste:=Words you practised:|Otra vez=Again|Abrir=Open|Otro juego=Another game|Al camino=To the road|A la aldea=To the village|Siguiente nivel=Next level|Mundo siguiente=Next world|Niveles=Levels
Muy bien, peregrino.=Well done, pilgrim.|pronto=soon|Palabras=Words|Explorar=Explore|¡Subiste!=You went up!|¡Mejoraste!=You got better!|más=more|Nivel máximo=Top level|Armadura gloriosa=Glorious armor|¿Borrar todo el progreso?=Delete all progress?
Escucha=Listen|¿Quién juega?=Who is playing?|Jugador nuevo=New player|¿Cómo te llamas?=What is your name?|Elige tu animal=Choose your animal|Editar=Edit|Listo=Done|El teléfono está lleno=The phone is full|No puedo guardar tu camino=I cannot save your road|Mi peregrino=My pilgrim|Cargando=Loading|`;
const EN = new Map(T.split(/[|\n]/).filter((x) => x.includes("=")).map((x) => [x.slice(0, x.indexOf("=")).trim(), x.slice(x.indexOf("=") + 1).trim()] as const));
const DECOR = /[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D★☆✔✓▶◀→←↑↓·•⬆⬇]/gu;
const seen = new Map<string, string>();
/** The English of a text of the app, "" when it is none (a word, a name, a line with its own help). */
export function uiEn(t: string): string {
  const old = seen.get(t); if (old !== undefined) return old;
  const k = t.replace(DECOR, " ").replace(/\s+/g, " ").trim(), exam = /^(Examen oficial|Repaso) ([ABC]\d)$/.exec(k);
  const en = exam ? `${exam[1] === "Repaso" ? "Review" : "Official exam"} ${exam[2]}` : (EN.get(k) ?? "");
  if (seen.size > 3000) seen.clear();
  seen.set(t, en); return en;
}
