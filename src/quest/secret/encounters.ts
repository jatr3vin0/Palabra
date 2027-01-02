import { places } from "./places";

export type Memory = Record<string, number>;
type Choice = {
  text: string;
  changes: Memory;
  result: string;
  gift?: number;
  disabled?: boolean;
};
type Station = { line: string; choices: Choice[] };
const choice = (
  text: string,
  changes: Memory,
  result: string,
  gift = 0,
): Choice => ({ text, changes, result, gift });
const show = (line: string, ...choices: Choice[]): Station => ({
  line,
  choices,
});
const rest = (
  s: Memory,
  k: string,
  line: string,
  text = "Recoger",
  gift = 1,
) =>
  s["rest" + k]
    ? show("Ya recogiste lo que había aquí.")
    : show(
        line,
        choice(
          text,
          { ["rest" + k]: 1 },
          gift === 1 ? "Recuperaste fuerzas." : "Encontraste provisiones.",
          gift,
        ),
      );

// Only shared with the on-demand map. The actual actions below check their own
// prerequisites. A player can follow a different route, or solve a later step early.
export function direction(n: number, s: Memory): [string, string] {
  if (s.done) return ["D", "La salida está abierta. Todavía puedes explorar."];
  switch (n) {
    case 5:
      return !s.wet
        ? ["b", "Llena el cántaro en la llave del agua."]
        : !s.damp
          ? ["a", "Rocía el polvo en lugar de barrer."]
          : !s.oil
            ? ["d", "Recoge aceite del otro lado de la pared."]
            : !s.fire
              ? ["e", "Usa el aceite por detrás de la chimenea."]
              : ["f", "Abre la puerta del patio."];
    case 6:
      return !s.plug
        ? ["h", "Levanta el rastrillo del taller."]
        : !s.drain
          ? ["a", "Destapa el desagüe."]
          : !s.still
            ? ["b", "Desvía la cascada."]
            : !s.crown
              ? ["c", "Recoge la corona del fondo."]
              : !s.lit
                ? ["e", "Refleja la luz de la corona."]
                : ["f", "Devuelve la corona al trono."];
    case 7:
      return !s.free
        ? ["c", "Deja la carga al pie de la cruz."]
        : !s.span
          ? ["d", "Ya puedes cruzar el puente de cuerda."]
          : ["r", "Recoge el rollo sellado."];
    case 9:
      return !s.signal
        ? ["c", "Pasa por el centro sin tocar las cadenas y toca la campana."]
        : !s.invite
          ? ["f", "Habla con Discreción."]
          : ["d", "Abre las puertas de la armería."];
    case 13:
      return !s.bread && !s.key
        ? [
            "a",
            "En la panadería hay medio pan. También hay una llave en el tapanco.",
          ]
        : !s.trace && !s.key
          ? ["b", "Compara las migajas de la bodega con el pan."]
          : !s.gate
            ? ["c", "Abre el establo."]
            : !s.rescue
              ? ["e", "Libera al prisionero."]
              : ["g", "Vuelve con el huésped a la silla vacía."];
    case 15:
      return !s.ore
        ? ["a", "Recoge plata en la veta."]
        : s.weight !== 2
          ? ["d", "Coloca dos lingotes en el contrapeso."]
          : ["e", "Usa la jaula cuando esté a nivel."];
    case 17:
      return !s.glass
        ? ["g", "Pídele el espejo a Conocimiento."]
        : !s.east
          ? ["a", "Dirige el reflejo hacia Cautela."]
          : !s.west
            ? ["b", "Manda la luz al mirador."]
            : !s.high
              ? ["c", "Apunta a las puertas de la ciudad."]
              : ["e", "Mira por el anteojo."];
    default:
      return s.net
        ? ["p", "El Resplandeciente puede cortar la red."]
        : !s.nest
          ? ["a", "La marca verdadera es el nido."]
          : !s.stone
            ? ["c", "La piedra blanca nunca cambia de lugar."]
            : !s.sign
              ? ["e", "Voltea la señal del pozo."]
              : ["f", "Desata el nudo de la red."];
  }
}
export function station(n: number, k: string, s: Memory): Station {
  const prize = () =>
    rest(s, k, "Hay una bolsa junto a la pared.", "Abrir la bolsa", 2);
  if (s.done && k === "D") return show("La salida está abierta.");
  if (n === 5)
    switch (k) {
      case "h":
        return show(
          s.fire
            ? "Intérprete · Ahora sabes por qué no se apagaba."
            : "Intérprete · Mientras mirabas el fuego, ¿quién estaba al otro lado?",
        );
      case "g":
        return show("El cántaro está vacío. La llave está a la izquierda.");
      case "b":
        return s.wet
          ? show("El cántaro está lleno.")
          : show(
              "Gotea agua limpia.",
              choice("Llenar el cántaro", { wet: 1 }, "Ya tienes agua."),
            );
      case "a":
        return s.damp
          ? show("Se ven huellas de aceite.")
          : show(
              "El suelo está cubierto de polvo.",
              choice(
                "Barrer",
                { dust: 1 },
                "¡La nube crece! La escoba lo empeora.",
              ),
              ...(s.wet
                ? [
                    choice(
                      "Rociar agua",
                      { damp: 1, dust: 0 },
                      "El polvo baja. Hay una abertura en el muro.",
                    ),
                  ]
                : []),
            );
      case "c":
        return show(
          s.fire
            ? "La llama sigue viva."
            : "El agua no llega a la fuente del fuego.",
          choice(
            "Echar agua",
            { steam: 1 },
            "El vapor dibuja una rendija detrás de la chimenea.",
          ),
        );
      case "d":
        return s.oil
          ? show("Ya tienes la aceitera.")
          : show(
              "Una aceitera junto a la pared.",
              choice(
                "Llevar aceite",
                { oil: 1 },
                "Hay una mecha tras el muro.",
              ),
            );
      case "e":
        return s.fire
          ? show("El fuego calienta el pestillo.")
          : s.damp && s.oil
            ? show(
                "El aceite corre hacia la mecha.",
                choice(
                  "Alimentar la llama",
                  { fire: 1 },
                  "Se levantó el cerrojo del patio.",
                ),
              )
            : show(
                "Una grieta llena de polvo. Hace falta aceite y limpiar el otro lado.",
              );
      case "f":
        return s.fire && !s.done
          ? show(
              "El metal está caliente.",
              choice(
                "Levantar el pestillo",
                { done: 1 },
                "La puerta se abre.",
                3,
              ),
            )
          : show(s.done ? "Ya está abierto." : "El cerrojo está frío.");
      case "p":
        return s.paid
          ? show("Paciencia · Tu hermano ya recibió su parte.")
          : s.fire
            ? show(
                "Paciencia · Sabía que ibas a volver.",
                choice(
                  "Aceptar el regalo",
                  { paid: 1, patient: 1 },
                  "Esperar valió la pena.",
                  3,
                ),
              )
            : show(
                "Paciencia · Si guardas tu parte hasta que arda la llama, te daré mi escudo.",
              );
      case "q":
        return s.paid
          ? show("Pasión · Ya te gastaste tu parte.")
          : show(
              "Pasión · ¿Para qué esperar? Yo te pago ahorita.",
              choice("Cobrar ahora", { paid: 1 }, "Elegiste las monedas.", 2),
            );
    }
  if (n === 6)
    switch (k) {
      case "g":
        return show(
          s.garden
            ? "Inocencia · Mira cómo brotaron las flores."
            : "Inocencia · Mientras él rastrillaba, nadie miraba hacia arriba.",
        );
      case "h":
        return s.plug
          ? show("Quedan hojas secas.")
          : show(
              "Algo brilla entre las hojas.",
              choice(
                "Levantar el rastrillo",
                { plug: 1 },
                "Una llave de cobre.",
              ),
            );
      case "a":
        return s.plug
          ? show(
              "El agua sigue el canal.",
              choice(
                s.drain ? "Cerrar" : "Destapar",
                { drain: 1 - (s.drain || 0) },
                s.drain ? "Vuelve a subir el agua." : "El nivel del agua baja.",
              ),
            )
          : show("Falta la llave que se perdió entre las hojas.");
      case "b":
        return show(
          "Dos canales salen de aquí.",
          choice(
            s.still ? "Llenar la fuente" : "Regar el vivero",
            { still: 1 - (s.still || 0) },
            s.still ? "La cascada regresa." : "La cascada cambia de dirección.",
          ),
        );
      case "c":
        return s.crown
          ? show("Queda una marca circular.")
          : s.still && s.drain
            ? show(
                "Hay oro bajo la piedra.",
                choice(
                  "Tomar la corona",
                  { crown: 1 },
                  "La corona refleja el sol.",
                ),
              )
            : show(
                "La corriente es fuerte. Hay que bajar el agua y detener la cascada.",
              );
      case "e":
        return s.crown && !s.lit
          ? show(
              "Los rayos entran por las ranuras.",
              choice("Reflejar la luz", { lit: 1 }, "La luz llega al vivero."),
            )
          : show(
              s.lit
                ? "La claraboya está abierta."
                : "El metal dorado reflejaría la luz.",
            );
      case "d":
        return s.lit && s.still && !s.garden
          ? show(
              "Ya entran agua y luz.",
              choice("Sembrar", { garden: 1 }, "Floreció el vivero.", 3),
            )
          : show(
              s.garden
                ? "El jardín está en flor."
                : "Las semillas necesitan agua y luz.",
            );
      case "f":
        return s.lit && !s.done
          ? show(
              "El trono espera.",
              choice(
                "Devolver la corona",
                { done: 1 },
                "Se abrieron las puertas del jardín.",
                1,
              ),
            )
          : show(
              s.done
                ? "La corona está en su lugar."
                : "Falta iluminar la claraboya.",
            );
      case "q":
        return show("La corona y la claraboya se reflejan juntas.");
    }
  if (n === 7)
    switch (k) {
      case "g":
      case "d":
        return s.free && !s.span && k === "d"
          ? show(
              "Las tablas ya sostienen tus pasos.",
              choice(
                "Tender el puente",
                { span: 1 },
                "Se extiende el paso hacia el durmiente.",
              ),
            )
          : show(
              s.free
                ? "Tus huellas son ligeras."
                : "Las tablas se hunden bajo tu carga.",
            );
      case "h":
        return show(
          "Evangelista · No tienes que comprar tu libertad. Mira hacia la cruz.",
        );
      case "c":
        return s.free
          ? show("Tu carga quedó al pie de la cruz.")
          : show(
              "Aquí puedes descansar.",
              choice(
                "Dejar la carga",
                { free: 1 },
                "¡Ya puedes correr sin el peso!",
                1,
              ),
            );
      case "r":
        return s.span && !s.done
          ? show(
              "Un mensajero dejó el rollo.",
              choice(
                "Guardar el rollo",
                { done: 1 },
                "El sello abre la salida.",
              ),
            )
          : show(
              s.done
                ? "El rollo está a salvo."
                : "Extiende el puente de cuerda.",
            );
      case "e":
        return s.span && !s.rescue
          ? show(
              "El durmiente se agita.",
              choice("Despertarlo", { rescue: 1 }, "Ya no caminará solo.", 3),
            )
          : show(
              s.rescue
                ? "El peregrino te saluda."
                : "Necesita una salida segura.",
            );
      case "f":
        return show("El atajo por fuera del muro termina en un barranco.");
      case "p":
        return rest(s, k, "Agua del manantial.", "Beber");
      case "a":
      case "b":
        return show("Las huellas profundas terminan en la cruz.");
    }
  if (n === 9)
    switch (k) {
      case "g":
        return show(
          "Vigilante · Fíjate hasta dónde llegan sus garras. No te salgas del centro.",
        );
      case "h":
        return rest(
          s,
          k,
          "Gran Corazón · Yo iré al frente. Toma mi escudo.",
          "Aceptar",
          3,
        );
      case "a":
      case "b":
        return s[k]
          ? show("La cadena está tensa.")
          : show(
              "El último eslabón está suelto.",
              choice("Acortar la cadena", { [k]: 1 }, "El león retrocede."),
            );
      case "c":
        return s.signal
          ? show("El camino ya es seguro.")
          : show(
              "Los viajeros esperan tu señal.",
              choice(
                "Tocar la campana",
                { signal: 1 },
                "Los leones se retiran.",
              ),
            );
      case "f":
        return s.signal && !s.invite
          ? show(
              "Discreción · ¿A quién trajiste contigo?",
              choice(
                "Abrir a los demás",
                { invite: 1 },
                "La armería te espera.",
              ),
            )
          : show(
              s.invite
                ? "Discreción · Adelante."
                : "Discreción · Aún quedan viajeros afuera.",
            );
      case "d":
        return s.invite && !s.done
          ? show(
              "Un escudo junto al portón.",
              choice(
                "Abrir la armería",
                { done: 1 },
                "El escudo resistirá un golpe.",
                3,
              ),
            )
          : show(
              s.done ? "El portón está abierto." : "Pide permiso a Discreción.",
            );
      case "q":
        return rest(
          s,
          k,
          "Caridad · Para compartir con los demás.",
          "Recibir pan",
        );
      case "e":
        return show(
          "Los retratos muestran a dos leones con las cadenas cortas.",
        );
    }
  if (n === 13)
    switch (k) {
      case "h":
        return show(
          s.rescue
            ? "Gayo · Nos falta servir la cena."
            : "Gayo · ¿Quién dejó la mitad de su pan y no volvió a cenar?",
        );
      case "g":
        return s.rescue && !s.done
          ? show(
              "El huésped espera detrás de ti.",
              choice(
                "Invitarlo a la mesa",
                { done: 1 },
                "El lugar vacío vuelve a tener dueño.",
                1,
              ),
            )
          : show(
              s.done
                ? "¡Ya estamos todos!"
                : "Un caminito de migajas va hacia el horno.",
            );
      case "a":
        return s.bread
          ? show("Llevas medio pan.")
          : show(
              "Alguien partió un pan.",
              choice(
                "Llevar la mitad",
                { bread: 1 },
                "Compara el pan con las migajas.",
              ),
            );
      case "b":
        return s.bread && !s.trace
          ? show(
              "Hay harina bajo la reja.",
              choice(
                "Comparar el pan",
                { trace: 1 },
                "¡Es el mismo! El rastro lleva al establo.",
              ),
            )
          : show(
              s.trace
                ? "El rastro sigue al establo."
                : "Falta la otra mitad del pan.",
            );
      case "q":
        return s.key
          ? show("La llave está contigo.")
          : show(
              "Una llave colgada de la viga.",
              choice("Descolgarla", { key: 1 }, "Abre el establo."),
            );
      case "c":
        return (s.key || s.trace) && !s.gate
          ? show(
              "Oyes golpes en el corral.",
              choice(
                s.key ? "Girar la llave" : "Seguir las huellas",
                { gate: 1 },
                "Se abrió el establo.",
              ),
            )
          : show(
              s.gate
                ? "Está abierto."
                : "Hay una entrada por el tapanco y otra desde la bodega.",
            );
      case "d":
        return s.bread && !s.ally
          ? show(
              "Fiel · Si compartes, distraigo al guardia.",
              choice(
                "Compartir el pan",
                { ally: 1 },
                "Fiel te cubre la espalda.",
                3,
              ),
            )
          : show(
              s.ally
                ? "Fiel · Cuenta conmigo."
                : "Fiel · Pagué la cena de nuestro amigo.",
            );
      case "e":
        return s.gate && !s.rescue
          ? show(
              "El peregrino está encerrado.",
              choice(
                "Levantar la tranca",
                { rescue: 1 },
                "¡Libre! Llévalo a su lugar en la mesa.",
              ),
            )
          : show(s.rescue ? "La celda está vacía." : "Falta abrir el establo.");
      case "f":
        return rest(s, k, "Una olla para todos.", "Comer");
    }
  if (n === 15)
    switch (k) {
      case "g":
        return s.sold
          ? show("Demas · Ya hicimos el trato.")
          : show(
              "Demas · ¡Pasa por las tablas viejas! Ahí hay más plata.",
              choice(
                "Aceptar el trato",
                { sold: 1, greed: 1 },
                "Las tablas crujen bajo la plata.",
                2,
              ),
            );
      case "h":
        return show(
          "Esperanza · Dos piedras equilibran la jaula. Si te llevas las tres, se atora.",
        );
      case "a":
        return s.ore
          ? show("Llevas tres lingotes.")
          : show(
              "Plata sobre una grieta.",
              choice(
                "Sacar tres lingotes",
                { ore: 1, weight: 0 },
                "La jaula se hunde. Busca el contrapeso.",
              ),
            );
      case "b":
      case "f":
        return show(
          "La marca de equilibrio señala dos. En la cubeta hay " +
            (s.weight || 0) +
            ".",
        );
      case "d":
        return s.ore && !s.done
          ? show(
              "Peso en la cubeta · " + s.weight + " / 3",
              {
                ...choice(
                  "Agregar plata",
                  { weight: s.weight + 1 },
                  "La jaula sube.",
                ),
                disabled: s.weight >= 3,
              },
              {
                ...choice(
                  "Quitar plata",
                  { weight: s.weight - 1 },
                  "La jaula baja.",
                ),
                disabled: s.weight <= 0,
              },
            )
          : show(
              s.done ? "La jaula está fija." : "Necesitas plata de la veta.",
            );
      case "e":
        return s.weight === 2 && !s.done
          ? show(
              "Las dos marcas coinciden.",
              choice("Fijar la jaula", { done: 1 }, "Se abrió la salida."),
            )
          : show(
              s.done
                ? "Quedó fija."
                : "El contrapeso debe coincidir con la marca.",
            );
      case "c":
        return s.ore && !s.cart
          ? show(
              "La vía termina en una grieta.",
              choice(
                "Soltar la vagoneta",
                { cart: 1 },
                "Un golpe abre la pared de sal.",
              ),
            )
          : show(
              s.cart ? "La galería está abierta." : "La rueda necesita plata.",
            );
      case "q":
        return s.weight === 2 && !s.rescue
          ? show(
              "Un minero espera la jaula.",
              choice("Rescatarlo", { rescue: 1 }, "Subió contigo.", 3),
            )
          : show(
              s.rescue ? "Está a salvo." : "La jaula tiene que estar a nivel.",
            );
      case "p":
        return s.cart ? prize() : show("Un golpe fuerte rompería esta pared.");
    }
  if (n === 17)
    switch (k) {
      case "g":
        return s.glass
          ? show("Conocimiento · Mira hacia el risco de Error.")
          : show(
              "Conocimiento · ¿Ves los tres reflejos?",
              choice("Pedir el espejo", { glass: 1 }, "Llevas el espejo."),
            );
      case "h":
        return show(
          "Vigilante · Desde Error puedes llamar a Cautela. También hay un jardín.",
        );
      case "a":
        return s.glass
          ? show(
              "Dos cumbres reflejan el sol.",
              choice(
                "Apuntar a Cautela",
                { east: 1 },
                "Cautela recibió la luz.",
              ),
              choice(
                "Apuntar al jardín",
                { garden: 1 },
                "Se iluminó una segunda senda.",
              ),
            )
          : show("Aquí cabe un espejo.");
      case "b":
        return s.east && !s.west
          ? show(
              "Un rayo llega de Error.",
              choice(
                "Mandarlo al mirador",
                { west: 1 },
                "Se enciende el tercer risco.",
              ),
            )
          : show(
              s.west
                ? "El mirador ya tiene luz."
                : "Falta la señal del risco de Error.",
            );
      case "c":
        return s.west && !s.high
          ? show(
              "Las puertas brillan a lo lejos.",
              choice(
                "Iluminar las puertas",
                { high: 1 },
                "Ya se ve la ciudad desde el anteojo.",
              ),
            )
          : show(
              s.high
                ? "La señal cruzó el valle."
                : "Espera la señal de Cautela.",
            );
      case "e":
        return s.high && !s.done
          ? show(
              "El cristal refleja una ciudad.",
              choice(
                "Mirar por el anteojo",
                { done: 1 },
                "Recibiste la advertencia del pastor.",
                3,
              ),
            )
          : show(
              s.done
                ? "La ciudad sigue a la vista."
                : "Necesitas las tres señales.",
            );
      case "d":
        return s.garden
          ? rest(s, k, "Hay agua en el jardín.", "Beber")
          : show("La entrada no recibe luz.");
      case "p":
        return show(
          "Sincero · No confíes en quien te diga que tires la advertencia.",
        );
      case "q":
        return rest(
          s,
          k,
          "Experiencia · Guarda esto para el viaje.",
          "Guardar",
          3,
        );
    }
  if (n === 18) {
    if (s.net && k !== "p")
      return show("La red te frena. Busca al Resplandeciente junto al pozo.");
    switch (k) {
      case "g":
        return s.lie
          ? show("Adulador · ¿Todavía dudas de mí?")
          : show(
              "Adulador · Mira el arco roto. Te juro que es por ahí.",
              choice(
                "Seguirlo",
                { net: 1, lie: 1 },
                "¡Era una trampa! La red pesa.",
              ),
              choice(
                "Comprobar la señal",
                { warned: 1 },
                "La brújula apunta al nido.",
              ),
            );
      case "h":
      case "r":
        return show(
          "La advertencia dice que busques el nido y luego la piedra blanca.",
        );
      case "a":
        return s.nest
          ? show("La primera marca es verdadera.")
          : show(
              "Una pluma blanca marca el camino.",
              choice(
                "Marcar el nido",
                { nest: 1 },
                "Busca la piedra del mismo color.",
              ),
            );
      case "b":
      case "d":
        return s.lie
          ? show("Hay restos de una red.")
          : show(
              "Una flecha recién pintada.",
              choice(
                "Seguir la flecha",
                { net: 1, lie: 1 },
                "¡Caíste en una red!",
              ),
            );
      case "c":
        return s.nest && !s.stone
          ? show(
              "Una pluma labrada en la roca.",
              choice(
                "Girar la piedra",
                { stone: 1 },
                "La sombra cae sobre el pozo.",
              ),
            )
          : show(
              s.stone ? "La piedra apunta al pozo." : "¿Dónde viste una pluma?",
            );
      case "e":
        return s.stone && !s.sign
          ? show(
              "La señal apunta en sentido contrario.",
              choice(
                "Voltear el letrero",
                { sign: 1 },
                "La mentira quedó al descubierto.",
              ),
            )
          : show(
              s.sign
                ? "El camino apunta al nudo."
                : "Las marcas de los patios revelan la mentira.",
            );
      case "p":
        return s.net
          ? show(
              "Resplandeciente · Quédate quieto.",
              choice(
                "Cortar la red",
                { net: 0 },
                "¡Libre! Las marcas de piedra no mienten.",
              ),
            )
          : show("Resplandeciente · Mira las sombras, no la pintura.");
      case "q":
        return s.sign && !s.rescue
          ? show(
              "Otro peregrino quedó atrapado.",
              choice(
                "Cortar las cuerdas",
                { rescue: 1 },
                "Los dos quedaron libres.",
                3,
              ),
            )
          : show(
              s.rescue
                ? "Está a salvo."
                : "Primero desenreda la mentira del pozo.",
            );
      case "f":
        return s.sign && !s.done
          ? show(
              "La red quedó floja.",
              choice(
                "Desatar el nudo",
                { done: 1 },
                "El camino verdadero queda libre.",
              ),
            )
          : show(
              s.done ? "Ya puedes pasar." : "La señal del pozo está al revés.",
            );
    }
  }
  return places[n].labels[k] ? prize() : show(places[n].lesson);
}

// Optional discoveries have consequences beyond the room. Never allow a perk
// to take the last point of health or bypass the scripture.
export function benefit(n: number, s: Memory) {
  if (!s) return "";
  if (n === 5 && s.patient)
    return "Paciencia te protege de una nube de ceniza.";
  if (n === 6 && s.garden)
    return "El vivero te devuelve un corazón al usar la rejilla.";
  if (n === 7 && s.rescue)
    return "El peregrino te avisa antes de cada embestida.";
  if (n === 9 && (s.a || s.b))
    return "Cada cadena corta alarga tu contraataque.";
  if (n === 13 && s.ally)
    return "Fiel distrae al guardia y te da más tiempo para atacar.";
  if (n === 15 && s.cart)
    return "El freno aprovecha la vagoneta y causa más daño.";
  if (n === 17 && s.garden)
    return "El reflejo te avisa cuando se acerca la ráfaga.";
  if (n === 18 && s.rescue)
    return "El peregrino devuelve la primera lluvia de flechas que te alcance.";
  return "";
}
