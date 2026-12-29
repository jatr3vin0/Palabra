import { SPELLED, type Word } from "./words";

// Same recording, different sense. Only reviewed constructions get a new identity.
// A picture reference illustrates a form. It never transfers the owner's progress.
type Reading = [pattern: RegExp, gloss: string, picture?: string];
const uses: Record<string, Reading[]> = {
  // A mine or food cart on the roads is not the red car in the Mexican word bank.
  carro: [[/^(?:sube al carro|salta el carro|llama al carro|repara el carro|activa el carro loco|lanza (?:al carro|las (?:mantas|cobijas) al carro)|carro por la|baja la cuesta en carro|no seas tonto huye del carro|un carro salta|la riqueza viaja en carro|lánzalo al carro|para usar el carro|lleva (?:el plato|la sopa) al carro|maneja el carro sobre los rieles)/,"cart"]],
  bajo: [[/bajo el tronco/, "under"]],
  cuenta: [[/cuenta hasta/, "count!", "contar"]],
  tira: [[/tira el dado/, "roll!"]],
  juego: [[/^juego con/, "I play", "jugar"]],
  lleva: [[/lleva mucho tiempo/, "has been"]],
  tiempo: [[/(mucho tiempo|de tiempo|tiempo completo)/, "time", "reloj"]],
  desayuno: [[/^desayuno chilaquiles/, "I have breakfast"]],
  compra: [[/quién compra/, "buys", "comprar"]],
  toca: [[/toca el (acordeón|clarinete)/, "plays music", "música"]],
  pago: [[/dónde pago/, "I pay", "pagar"]],
  suelta: [[/agujeta está suelta/, "loose"]],
  como: [[/como el (hogar|oxígeno)/, "like"]],
  marca: [[/marca mi número/, "dial!", "teléfono"]],
  recibo: [[/recibo mi paga/, "I receive", "recibir"]],
  cocina: [[/cocina (el chayote|con mandil)/, "cooks", "cocinar"]],
  entre: [[/entre en pánico/, "go into"]],
  rico: [[/tamal está muy rico/, "delicious"]],
  prueba: [[/prueba esta salsa/, "taste!"]],
  lanza: [[/lanza su lazo/, "throws", "lanzar"], [/géiser lanza/, "shoots out"]],
  vivo: [[/está vivo/, "alive"]],
  suelo: [[/suelo tomar/, "I usually"]],
  paga: [[/paga al cajero/, "pay!", "pagar"]],
  este: [[/(^| )este (?!de |del )/, "this"]],
  cuarto: [[/cuarto mes/, "fourth"]],
  plancha: [[/plancha los pantalones/, "irons (verb)"]],
};
const forms = new Map<Reading, Word>();
export function contextualForm(line: string, token: string): Word | undefined {
  const readings = uses[token];
  if (!Array.isArray(readings)) return;
  const normalized = line.toLowerCase().replace(/[^\p{L}\s]/gu, "");
  const use = readings.find(([re]) => re.test(normalized));
  if (!use) return;
  let form = forms.get(use);
  if (!form) {
    const [, en, pic] = use;
    form = { id: "sense-" + token + "-" + readings.indexOf(use), es: token, en,
      emoji: pic ? SPELLED.get(pic)?.emoji ?? "" : "", cat: "context" };
    forms.set(use, form);
  }
  return form;
}
