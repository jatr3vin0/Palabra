// Complete spoken sentences, heard and trimmed as units. Never splice articles,
// nouns or prepositions. A lesson card is a separate listening exercise.
export const routeUrl = "/secret/rutas-d607017a.mp3";
export const lines = {
  "key": "Busca la llave en el último cofre.",
  "passage": "Para abrir el paso, elige el dibujo correcto.",
  "puzzle": "Elige el dibujo para activar el reto.",
  "turn": "Toca para girar.",
  "pot": "Lleva la olla al reloj.",
  "drop0": "Lleva la ficha al molino.",
  "drop1": "Lleva la ficha a la campana.",
  "drop2": "Lleva la ficha a la fuente.",
  "drop3": "Lleva la ficha a la montaña.",
  "drop4": "Lleva la ficha al cristal.",
  "drop5": "Lleva la ficha al puente.",
  "drop6": "Lleva la ficha al reloj.",
  "drop7": "Lleva la ficha a la estrella.",
  "drop8": "Lleva la ficha al botón.",
  "gate": "Abre la puerta con la llave.",
  "open": "Abre el cofre para sacar la llave.",
  "read": "Abre el pergamino.",
  "return": "¡Volveré pronto!",
  "good": "¡Así se hace!",
  "win": "¡Ganaste una medalla!",
  "next": "Siguiente nivel.",
  "bell": "Escucha y toca las campanas en orden.",
  "amulet": "Toca la campana para abrir un atajo.",
  "choose": "Escucha y elige el dibujo.",
  "h1": "La campana suena a la una.",
  "h2": "La campana suena a las dos.",
  "h3": "La campana suena a las tres.",
  "h4": "La campana suena a las cuatro.",
  "h6": "La campana suena a las seis.",
  "h7": "La campana suena a las siete.",
  "h8": "La campana suena a las ocho.",
  "h9": "La campana suena a las nueve.",
  "counter": "¡Devuelve el fuego!",
  "danger": "¡Alerta!",
  "right": "Mueve la piedra a la derecha.",
  "left": "Mueve la piedra a la izquierda.",
  "up": "Mueve la piedra hacia arriba.",
  "down": "Mueve la piedra hacia abajo.",
  "bravo": "¡Bravo!",
  "watch": "Escucha y toca la imagen.",
  "drop9": "Lleva la ficha al espejo.",
  "milk": "Lleva la leche al molino.",
  "hint": "Toca el botón que brilla."
} as const;
const offsets = {"key": [0.046, 2.4984],
  "passage": [2.6527, 2.9022],
  "puzzle": [5.6633, 2.6725],
  "turn": [8.4441, 1.4415],
  "pot": [9.994, 1.9185],
  "drop0": [12.0208, 2.0424],
  "drop1": [14.1715, 2.1403],
  "drop2": [16.4201, 2.139],
  "drop3": [18.6675, 2.1178],
  "drop4": [20.8936, 2.2362],
  "drop5": [23.2381, 2.1585],
  "drop6": [25.5049, 2.1069],
  "drop7": [27.7202, 2.191],
  "drop8": [30.0195, 2.1046],
  "gate": [32.2325, 1.9966],
  "open": [34.3375, 2.344],
  "read": [36.7897, 1.4924],
  "return": [38.3905, 1.3665],
  "good": [39.8653, 1.2792],
  "win": [41.2529, 1.8233],
  "next": [43.1845, 1.5176],
  "bell": [44.8105, 2.8335],
  "amulet": [47.7524, 2.5626],
  "choose": [50.4233, 1.9736],
  "h1": [52.5052, 2.2625],
  "h2": [54.8761, 2.2752],
  "h3": [57.2596, 2.3115],
  "h4": [59.6795, 2.2095],
  "h6": [61.9973, 2.2847],
  "h7": [64.3903, 2.3134],
  "h8": [66.8121, 2.2333],
  "h9": [69.1538, 2.2503],
  "counter": [71.5124, 1.6102],
  "danger": [73.2309, 1.02],
  "right": [74.3593, 2.298],
  "left": [76.7656, 2.3765],
  "up": [79.2504, 2.2196],
  "down": [81.5784, 2.3173],
  "bravo": [84.004, 0.9417],
  "watch": [85.0541, 2.1368],
  "drop9": [87.2992, 2.0661],
  "milk": [89.4736, 2.1565],
  "hint": [91.7385, 2.0243]} as const;
export const routeClips = new Map<string,readonly [number,number]>();
for (const k of Object.keys(lines) as (keyof typeof lines)[]) routeClips.set(lines[k], offsets[k]);

// Cards may come from anywhere in the learner's deck (including verbs). The
// carried object is always the illustrated token, so the fallback is grammatical.
export function deliveryLine(chapter:number, mark:string, card:string) {
  const item=card.replace(/^(?:la|el) /,"");
  if(chapter===2 && mark==="A" && item==="leche")return lines.milk;
  if(chapter===4 && mark==="Q" && item==="olla")return lines.pot;
  const destinations=[
    [lines.drop0,lines.drop1,lines.drop2],
    [lines.drop3,lines.drop4,lines.drop5],
    [lines.drop2,lines.drop6,lines.drop7],
    [lines.drop5,lines.drop8,lines.drop9],
    [lines.drop2,lines.drop0,lines.drop5]
  ];
  return destinations[chapter-2]["AQI".indexOf(mark)];
}

const hours:Record<number,string>={1:lines.h1,2:lines.h2,3:lines.h3,4:lines.h4,6:lines.h6,7:lines.h7,8:lines.h8,9:lines.h9};
export const clockCalls=hours;
export function chooseHour(previous:number){
  const options=Object.keys(hours).map(Number).filter(h=>h!==previous);
  return options[Math.floor(Math.random()*options.length)];
}
