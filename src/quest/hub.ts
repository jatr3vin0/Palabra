/**
 * The Pilgrim's Road: a vertical scrolling world (City of Destruction at the
 * bottom → Celestial City at the top). Walk (tap / arrows) to an NPC; each NPC
 * runs a different game. The Cross is a story beat: the burden falls, a white
 * robe is given. Also the title scene (choose pilgrim).
 */
import { drawCast } from "./cast";
import { backdrop, clamp, cloud, emoji, hills, lerp, lin, NPC_LOOKS, PAL, person, pilgrimLook, rng, rr, txt, type Look } from "./draw";
import { DH, DW, type Dir, type Pt, type Scene } from "./engine";
import { walkSound } from "./sound";
import { stage } from "./stage";
import { S } from "./store";

import { VILLAGES, type Village } from "./villageData";
export const WH = 5600;
export type Npc = { id: string; name: string; game: string; y: number; side: -1 | 1; look: Look; greet: { es: string; en: string } };
export type Zone = { id: string; es: string; en: string; y0: number; y1: number; pal: keyof typeof PAL; say: string };

export const ZONES: Zone[] = [
  { id: "ciudad", es: "La Ciudad de la Destrucción", en: "The City of Destruction", y0: 4700, y1: 5600, pal: "sunset", say: "La Ciudad de la Destrucción" },
  { id: "pantano", es: "El Pantano del Desánimo", en: "The Slough of Despond", y0: 4000, y1: 4700, pal: "water", say: "El Pantano del Desánimo" },
  { id: "puerta", es: "La Puerta Estrecha", en: "The Narrow Gate", y0: 3350, y1: 4000, pal: "meadow", say: "La Puerta Estrecha" },
  { id: "interprete", es: "La Casa del Intérprete", en: "The Interpreter's House", y0: 2500, y1: 3350, pal: "castle", say: "La Casa del Intérprete" },
  { id: "cruz", es: "La Cruz", en: "The Cross", y0: 2150, y1: 2500, pal: "meadow", say: "La Cruz" },
  { id: "colina", es: "La Colina Dificultad", en: "The Hill Difficulty", y0: 1750, y1: 2150, pal: "desert", say: "La Colina Dificultad" },
  { id: "palacio", es: "El Palacio Hermoso", en: "The Palace Beautiful", y0: 1250, y1: 1750, pal: "castle", say: "El Palacio Hermoso" },
  { id: "valle", es: "El Valle de la Humillación", en: "The Valley of Humiliation", y0: 900, y1: 1250, pal: "cave", say: "El Valle de la Humillación" },
  { id: "feria", es: "La Feria de la Vanidad", en: "Vanity Fair", y0: 550, y1: 900, pal: "sunset", say: "La Feria de la Vanidad" },
  { id: "montes", es: "Los Montes Deleitables", en: "The Delectable Mountains", y0: 200, y1: 550, pal: "snow", say: "Los Montes Deleitables" },
  { id: "celeste", es: "La Ciudad Celestial", en: "The Celestial City", y0: 0, y1: 200, pal: "meadow", say: "La Ciudad Celestial" },
];

const L = (i: number, over: Partial<Look> = {}): Look => ({ ...NPC_LOOKS[i % NPC_LOOKS.length], ...over });
// y positions: every NPC stands beside the road; sorted bottom→top.
export const NPCS: Npc[] = [
  { id: "evangelista", name: "Evangelista", game: "aviones", y: 5350, side: 1, look: L(0), greet: { es: "¡Hola, peregrino! Sigue la luz.", en: "Hello, pilgrim! Follow the light." } },
  { id: "obstinado", name: "Obstinado", game: "comecocos", y: 5100, side: -1, look: L(1), greet: { es: "¡No quiero ir! Atrápame si puedes.", en: "I don't want to go! Catch me if you can." } },
  { id: "flexible", name: "Flexible", game: "parejas", y: 4880, side: 1, look: L(2), greet: { es: "Yo voy contigo. ¿Jugamos un momento?", en: "I'll go with you. Shall we play a moment?" } },
  { id: "esperanza", name: "Esperanza", game: "aventura", y: 4150, side: 1, look: L(3), greet: { es: "¡Vamos juntos! El mundo es grande. ¡Corre y salta conmigo!", en: "Let's go together! The world is big. Run and jump with me!" } },
  { id: "servicial", name: "Servicial", game: "comecocos", y: 3250, side: -1, look: L(7), greet: { es: "Hay fantasmas en el laberinto. ¿Me ayudas a buscar las palabras?", en: "There are ghosts in the maze. Will you help me find the words?" } },
  { id: "resplandeciente", name: "Un Resplandeciente", game: "vuelo", y: 4720, side: -1, look: L(2), greet: { es: "Los ángeles vuelan alto. ¿Quieres volar conmigo?", en: "Angels fly high. Do you want to fly with me?" } },
  { id: "hipocresia", name: "Hipocresía", game: "bandejas", y: 4540, side: 1, look: L(6), greet: { es: "Gira la ruleta y prueba tu suerte. ¡Pero cuidado!", en: "Spin the wheel and try your luck. But be careful!" } },
  { id: "ignorancia", name: "Ignorancia", game: "ahorcado", y: 3550, side: 1, look: L(1), greet: { es: "Yo no sé muchas palabras. ¿Me ayudas a adivinar?", en: "I don't know many words. Will you help me guess?" } },
  { id: "caridad", name: "Caridad", game: "carrera", y: 2940, side: 1, look: L(4), greet: { es: "¡Vamos a correr juntos! Responde rápido.", en: "Let's run together! Answer quickly." } },
  { id: "ayuda", name: "Ayuda", game: "piedras", y: 4450, side: -1, look: L(4), greet: { es: "Cuidado con el pantano. Pisa las piedras en orden.", en: "Careful with the swamp. Step on the stones in order." } },
  { id: "buenavoluntad", name: "Buena Voluntad", game: "calle", y: 3800, side: 1, look: L(5), greet: { es: "La puerta está abierta. Cruza el camino con cuidado.", en: "The gate is open. Cross the road carefully." } },
  { id: "mundano", name: "Sr. Mundano", game: "bandejas", y: 3560, side: -1, look: L(6), greet: { es: "Yo te enseño un camino fácil. Primero ordena esto.", en: "I'll show you an easy way. First sort this." } },
  { id: "interprete", name: "El Intérprete", game: "simon", y: 3200, side: 1, look: L(0, { robe: "#6b4fb3" }), greet: { es: "Mira bien y recuerda lo que ves.", en: "Look closely and remember what you see." } },
  { id: "paciencia", name: "Paciencia", game: "frases", y: 2950, side: -1, look: L(3), greet: { es: "Con paciencia se arman las frases.", en: "With patience, sentences come together." } },
  { id: "pasion", name: "Pasión", game: "laberinto", y: 2700, side: 1, look: L(7), greet: { es: "¡Lo quiero todo ahora! Pero busca bien el camino.", en: "I want it all now! But look well for the way." } },
  { id: "temeroso", name: "Temeroso", game: "escalada", y: 2020, side: -1, look: L(2, { robe: "#8a8f9a" }), greet: { es: "La colina es muy alta. ¡Sube con valor!", en: "The hill is very high. Climb with courage!" } },
  { id: "descuidado", name: "Descuidado", game: "serpiente", y: 1850, side: 1, look: L(1, { robe: "#d98c3f" }), greet: { es: "Yo no miro por dónde voy. ¡Ayúdame!", en: "I don't look where I'm going. Help me!" } },
  { id: "discrecion", name: "Discreción", game: "conecta", y: 1680, side: -1, look: L(7, { robe: "#e08aa8" }), greet: { es: "Bienvenido al palacio. Une cada palabra con su dibujo.", en: "Welcome to the palace. Match each word with its picture." } },
  { id: "prudencia", name: "Prudencia", game: "deletrea", y: 1520, side: 1, look: L(3, { robe: "#5aa6a0" }), greet: { es: "Escribe bien cada palabra.", en: "Spell every word well." } },
  { id: "piedad", name: "Piedad", game: "parejas", y: 1360, side: -1, look: L(2, { robe: "#e0b04a" }), greet: { es: "Recoge lo bueno y deja lo malo.", en: "Gather the good and leave the bad." } },
  { id: "apolion", name: "Apolión", game: "ladrillos", y: 1170, side: 1, look: L(6, { robe: "#a03030", hair: "#222" }), greet: { es: "¡Alto, peregrino! Rompe mis muros si puedes.", en: "Halt, pilgrim! Break my walls if you can." } },
  { id: "valiente", name: "Pastor Valiente", game: "carriles", y: 1000, side: -1, look: L(5, { robe: "#3a5f3a" }), greet: { es: "El valle es oscuro. Corre por el carril correcto.", en: "The valley is dark. Run in the right lane." } },
  { id: "mercader", name: "Mercader", game: "frases", y: 840, side: 1, look: L(4, { robe: "#c25b9a" }), greet: { es: "¡Monedas, monedas! Deja caer tu moneda.", en: "Coins, coins! Drop your coin." } },
  { id: "pregonero", name: "Pregonero", game: "invasores", y: 720, side: -1, look: L(1, { robe: "#d1a23a" }), greet: { es: "¡Vienen las palabras! Dispara a la correcta.", en: "The words are coming! Shoot the right one." } },
  { id: "fiel", name: "Fiel", game: "empuja", y: 610, side: 1, look: L(0, { robe: "#2f7d6e" }), greet: { es: "Yo soy Fiel. Empuja cada caja a su lugar.", en: "I am Faithful. Push each box to its place." } },
  { id: "gigante", name: "Gigante Desesperación", game: "honda", y: 500, side: -1, look: L(6, { robe: "#4b4b6a", hair: "#999" }), greet: { es: "Estás en mi castillo oscuro. Usa tu honda.", en: "You are in my dark castle. Use your sling." } },
  { id: "conocimiento", name: "Pastor Conocimiento", game: "conecta", y: 440, side: 1, look: L(3, { robe: "#7a8a3a" }), greet: { es: "Desde aquí se ve todo. Busca lo que digo.", en: "From here you can see everything. Find what I say." } },
  { id: "vigilante", name: "Pastor Vigilante", game: "invasores", y: 330, side: -1, look: L(5, { robe: "#4a7ab8" }), greet: { es: "Vigila bien y apunta.", en: "Watch well and aim." } },
  { id: "sincero", name: "Pastor Sincero", game: "piedras", y: 250, side: 1, look: L(2, { robe: "#3a9a9a" }), greet: { es: "El lago está tranquilo. Pesca con calma.", en: "The lake is calm. Fish calmly." } },
];
/** How many road stretches the pilgrim has cleared (0..10). Stretch k lets him pass from zone k into zone k+1. */
export const ROAD_STRETCHES = ZONES.length - 1;
export function zoneStops(k: number): { npcs: Npc[]; vills: Village[] } {
  const z = ZONES[k];
  return { npcs: NPCS.filter((n) => n.y >= z.y0 && n.y < z.y1), vills: VILLAGES.filter((v) => v.gate.y >= z.y0 && v.gate.y < z.y1) };
}
/** What the pilgrim must do before the road ahead of zone k opens: play a couple of the stops here, then run the stretch. */
export function roadStatus(k: number): { have: number; need: number; total: number; ready: boolean; todo: string[] } {
  const { npcs, vills } = zoneStops(k);
  const st = S().stars, vd = S().vdone ?? [];
  const played = npcs.filter((n) => (st[n.game] ?? 0) > 0), left = npcs.filter((n) => !((st[n.game] ?? 0) > 0));
  const vplayed = vills.filter((v) => vd.includes(v.id)), vleft = vills.filter((v) => !vd.includes(v.id));
  const total = npcs.length + vills.length, have = played.length + vplayed.length;
  const need = Math.min(k === 0 ? 1 : 2, total);
  return { have, need, total, ready: have >= need, todo: [...left.map((n) => n.name), ...vleft.map((v) => v.title.es)] };
}
/** Which platformer level the road stretch k is played on: spread over the 32 levels so the road gets harder as you go. */
export function roadLevel(k: number): { world: number; level: number } {
  const d = Math.min(31, Math.round(k * 3.1));
  return { world: Math.floor(d / 4), level: d % 4 };
}
export const CROSS_Y = 2330;
export const CELESTE_Y = 90;
export const START_Y = 5480;

export const pathX = (y: number) => 360 + Math.sin(y / 310) * 150 + Math.sin(y / 97) * 24;

const mixHex = (a: string, b: string, t: number): string => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};
export function zoneAt(y: number): Zone {
  return ZONES.find((z) => y >= z.y0 && y < z.y1) ?? ZONES[ZONES.length - 1];
}

export type HubHooks = {
  npc(n: Npc): void;
  zone(z: Zone): void;
  crossStart(): void;
  crossDone(): void;
  celeste(): void;
  village(v: Village): void;
  barrier(k: number): void;
};

// ---------------------------------------------------------------- scenery
type Deco = { x: number; y: number; k: number; s: number };
const deco: Deco[] = (() => {
  const r = rng(99);
  const a: Deco[] = [];
  for (let y = 80; y < WH; y += 64) {
    for (let i = 0; i < 2; i++) {
      const side = r() < 0.5 ? -1 : 1;
      const off = 135 + r() * 200;
      const d = { x: clamp(pathX(y) + side * off, 20, 700), y: y + r() * 40, k: Math.floor(r() * 5), s: 0.55 + r() * 0.5 };
      // keep NPCs, their name tags and the Cross clear
      const blocked = NPCS.some((n) => Math.abs(d.x - clamp(pathX(n.y) + n.side * 150, 70, 650)) < 120 && d.y > n.y - 200 && d.y < n.y + 90) || Math.abs(d.y - CROSS_Y) < 160;
      if (!blocked) a.push(d);
    }
  }
  return a.sort((p, q) => p.y - q.y);
})();

function tree(g: CanvasRenderingContext2D, x: number, y: number, s: number, c1: string, c2: string): void {
  g.fillStyle = "rgba(10,30,20,.22)";
  g.beginPath(); g.ellipse(x, y, 34 * s, 10 * s, 0, 0, 6.283); g.fill();
  g.fillStyle = "#7a5230"; g.fillRect(x - 6 * s, y - 40 * s, 12 * s, 42 * s);
  g.fillStyle = lin(g, x, y - 120 * s, x, y - 30 * s, [[0, c1], [1, c2]]);
  g.beginPath();
  for (const [dx, dy, r] of [[0, 78, 38], [-26, 56, 28], [26, 56, 28]] as const) { g.moveTo(x + dx * s + r * s, y - dy * s); g.arc(x + dx * s, y - dy * s, r * s, 0, 6.283); }
  g.fill();
}
function drawDeco(g: CanvasRenderingContext2D, d: Deco, sy: number, zone: Zone): void {
  const p = PAL[zone.pal];
  const dark = zone.pal === "cave" || zone.pal === "sunset";
  if (d.k <= 1) tree(g, d.x, sy, d.s, dark ? "#5c7a6a" : "#6fd16f", dark ? "#2f4a45" : "#2f9a57");
  else if (d.k === 2) { g.fillStyle = "#8c93a3"; g.beginPath(); g.ellipse(d.x, sy - 8 * d.s, 26 * d.s, 17 * d.s, 0, 0, 6.283); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(d.x - 8 * d.s, sy - 14 * d.s, 10 * d.s, 5 * d.s, 0, 0, 6.283); g.fill(); }
  else if (d.k === 3) { emoji(g, zone.pal === "water" ? "🪷" : "🌼", d.x, sy - 10, 26 * d.s, false); }
  else { g.fillStyle = p.h2; g.beginPath(); g.ellipse(d.x, sy - 4, 30 * d.s, 12 * d.s, 0, 0, 6.283); g.fill(); }
}

function landmark(g: CanvasRenderingContext2D, z: Zone, sy: number, t: number): void {
  const cx = (dy: number) => pathX(z.y0 + dy);
  g.save();
  if (z.id === "cruz") {
    const x = pathX(CROSS_Y) + 190, y = sy;
    const gr = g.createRadialGradient(x, y - 150, 10, x, y - 150, 230);
    gr.addColorStop(0, "rgba(255,244,170,.85)"); gr.addColorStop(1, "rgba(255,244,170,0)");
    g.fillStyle = gr; g.fillRect(x - 240, y - 400, 480, 480);
    g.fillStyle = "#6fcf7f"; g.beginPath(); g.ellipse(x, y + 4, 150, 42, 0, 0, 6.283); g.fill();
    g.fillStyle = lin(g, x - 12, y - 250, x + 12, y, [[0, "#d9a066"], [1, "#8a5a2c"]]);
    g.fillRect(x - 13, y - 250, 26, 250); g.fillRect(x - 70, y - 190, 140, 24);
  } else if (z.id === "ciudad") {
    for (let i = 0; i < 4; i++) { const x = 40 + i * 70, h = 150 + (i % 2) * 80; g.fillStyle = "#4a2f4f"; g.fillRect(x, sy - 600 - h + 80, 56, h); g.fillStyle = `rgba(255,${120 + i * 20},60,${0.55 + Math.sin(t * 5 + i) * 0.25})`; g.beginPath(); g.arc(x + 28, sy - 600 - h + 70, 18 + Math.sin(t * 6 + i) * 3, 0, 6.283); g.fill(); }
  } else if (z.id === "puerta") {
    const x = cx(260) - 0, y = sy;
    g.fillStyle = "#c9a56b"; rr(g, x - 70, y - 170, 140, 170, 70); g.fill();
    g.fillStyle = "#6a4528"; rr(g, x - 38, y - 130, 76, 130, 38); g.fill();
    g.fillStyle = "#fff6c8"; g.beginPath(); g.arc(x + 18, y - 60, 5, 0, 6.283); g.fill();
  } else if (z.id === "interprete") {
    const x = pathX(2900) - 200;
    g.fillStyle = "#e9d3a6"; g.fillRect(x - 70, sy - 120, 140, 120);
    g.fillStyle = "#b8452f"; g.beginPath(); g.moveTo(x - 90, sy - 120); g.lineTo(x, sy - 190); g.lineTo(x + 90, sy - 120); g.fill();
    g.fillStyle = "#ffe27a"; g.fillRect(x - 40, sy - 90, 28, 28); g.fillRect(x + 14, sy - 90, 28, 28);
  } else if (z.id === "palacio") {
    const x = pathX(1500) + 200;
    g.fillStyle = "#d8dff2";
    for (const dx of [-90, -30, 30, 90]) g.fillRect(x + dx - 20, sy - 200 - (dx % 60 ? 20 : 0), 40, 200);
    g.fillStyle = "#ffcf5a";
    for (const dx of [-90, -30, 30, 90]) { g.beginPath(); g.moveTo(x + dx - 24, sy - 200 - (dx % 60 ? 20 : 0)); g.lineTo(x + dx, sy - 250 - (dx % 60 ? 20 : 0)); g.lineTo(x + dx + 24, sy - 200 - (dx % 60 ? 20 : 0)); g.fill(); }
  } else if (z.id === "feria") {
    for (let i = 0; i < 6; i++) { g.fillStyle = ["#ff6b81", "#ffd43b", "#4dabf7"][i % 3]; g.beginPath(); g.moveTo(40 + i * 120, sy - 260); g.lineTo(100 + i * 120, sy - 260); g.lineTo(70 + i * 120, sy - 210); g.fill(); }
  } else if (z.id === "montes") {
    g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(60, sy - 20); g.lineTo(200, sy - 300); g.lineTo(340, sy - 20); g.fill();
    g.fillStyle = "#dff0ff"; g.beginPath(); g.moveTo(400, sy - 20); g.lineTo(540, sy - 260); g.lineTo(680, sy - 20); g.fill();
  } else if (z.id === "celeste") {
    const x = 360, y = sy;
    const gr = g.createRadialGradient(x, y - 100, 20, x, y - 100, 380);
    gr.addColorStop(0, "rgba(255,240,150,.95)"); gr.addColorStop(1, "rgba(255,240,150,0)");
    g.fillStyle = gr; g.fillRect(0, y - 500, 720, 600);
    g.fillStyle = "#ffe27a";
    for (const [dx, h] of [[-140, 190], [-70, 250], [0, 310], [70, 250], [140, 190]] as const) { g.fillRect(x + dx - 26, y - h, 52, h); g.beginPath(); g.moveTo(x + dx - 30, y - h); g.lineTo(x + dx, y - h - 50); g.lineTo(x + dx + 30, y - h); g.fill(); }
  }
  g.restore();
}

// ---------------------------------------------------------------- hub scene
export class HubScene implements Scene {
  px = pathX(START_Y);
  py = START_Y;
  tx = this.px;
  ty = this.py;
  face = 1;
  walk = 0;
  t = 0;
  cam = WH - DH;
  zone: Zone = ZONES[0];
  near: string | null = null;
  crossT = -1;
  crossFired = false;
  celesteFired = false;
  frozen = false;
  banner = 0;
  look: () => Look;
  vnear: string | null = null;
  limitY = 0;
  road = 0;
  barrierFired = false;
  constructor(public hooks: HubHooks, startY?: number, atVillage?: string) {
    this.vnear = atVillage ?? null;
    if (startY != null) { this.py = this.ty = startY; this.px = this.tx = pathX(startY); }
    this.look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);
    this.cam = clamp(this.py - 640, 0, WH - DH);
    this.zone = zoneAt(this.py);
    this.crossFired = S().stage >= 1;
    this.setRoad(S().road ?? 0);
    if (this.py < this.limitY) { this.py = this.ty = this.limitY + 60; this.px = this.tx = pathX(this.py); }
  }
  /** The road is closed ahead of zone `r` until its stretch has been run. */
  setRoad(r: number): void {
    this.road = clamp(r, 0, ROAD_STRETCHES);
    if (this.road >= ROAD_STRETCHES) this.limitY = 0;
    else { // the barricade sits just past the zone's last stop, so everyone in the zone stays reachable
      const { npcs, vills } = zoneStops(this.road);
      const top = Math.min(...npcs.map((n) => n.y), ...vills.map((v) => v.gate.y), Infinity);
      this.limitY = Math.min(ZONES[this.road].y0 + 36, top - 90);
    }
    this.barrierFired = false;
  }
  setFrozen(f: boolean): void { this.frozen = f; if (f) { this.tx = this.px; this.ty = this.py; } }
  down(p: Pt): void {
    if (this.frozen || this.crossT >= 0) return;
    const wx = p.x, wy = p.y + this.cam;
    const n = NPCS.find((n) => Math.hypot(this.npcX(n) - wx, n.y - 40 - wy) < 70);
    if (n && n.y > this.limitY + 20) { this.tx = this.npcX(n) - n.side * 60; this.ty = n.y + 6; this.near = null; return; }
    if (this.limitY > 0 && wy < this.limitY + 30) this.barrierFired = false; // tapping the closed road re-opens its sign
    this.tx = clamp(wx, 40, 680);
    this.ty = Math.max(this.limitY, clamp(wy, 60, WH - 30));
  }
  dir(): void {}
  gateX(v: Village): number { return clamp(pathX(v.gate.y) + v.gate.side * 210, 80, 640); }
  npcX(n: Npc): number { return clamp(pathX(n.y) + n.side * 150, 70, 650); }
  held: (d: Dir) => boolean = () => false;
  update(dt: number): void {
    this.t += dt;
    if (this.crossT >= 0) {
      this.crossT += dt;
      if (this.crossT > 2.6 && this.crossT - dt <= 2.6) this.hooks.crossDone();
      this.walk = 0;
    } else if (!this.frozen) {
      let vx = 0, vy = 0;
      if (this.held("left")) vx -= 1;
      if (this.held("right")) vx += 1;
      if (this.held("up")) vy -= 1;
      if (this.held("down")) vy += 1;
      if (vx || vy) { this.tx = this.px + vx * 80; this.ty = this.py + vy * 80; }
      const dx = this.tx - this.px, dy = this.ty - this.py, d = Math.hypot(dx, dy);
      if (d > 4) {
        const v = Math.min(d, 300 * dt);
        this.px += (dx / d) * v; this.py += (dy / d) * v;
        // stay near the road
        const off = this.px - pathX(this.py);
        if (Math.abs(off) > 260) this.px = pathX(this.py) + Math.sign(off) * 260;
        this.px = clamp(this.px, 40, 680);
        if (Math.abs(dx) > 3) this.face = dx > 0 ? 1 : -1;
        this.walk = 1;
      } else this.walk = Math.max(0, this.walk - dt * 6);
      walkSound(dt, this.walk > 0.9, "stepdirt");
    }
    if (this.py < this.limitY) { this.py = this.limitY; this.ty = Math.max(this.ty, this.limitY); }
    if (this.limitY > 0 && this.crossT < 0 && !this.frozen) {
      if (this.py <= this.limitY + 24 && !this.barrierFired && this.walk < 0.9) { this.barrierFired = true; this.tx = this.px; this.ty = this.py; this.hooks.barrier(this.road); }
      else if (this.py > this.limitY + 110) this.barrierFired = false;
    }
    this.cam += (clamp(this.py - 640, 0, WH - DH) - this.cam) * Math.min(1, dt * 5);
    const z = zoneAt(this.py);
    if (z.id !== this.zone.id) { this.zone = z; this.banner = 3.2; this.hooks.zone(z); }
    this.banner = Math.max(0, this.banner - dt);
    if (this.crossT < 0 && !this.frozen) {
      if (!this.crossFired && Math.abs(this.py - CROSS_Y) < 70 && S().stage < 1) {
        this.crossFired = true; this.crossT = 0; this.hooks.crossStart();
      }
      if (!this.celesteFired && this.py < CELESTE_Y + 160) { this.celesteFired = true; this.hooks.celeste(); }
      // whatever is closest wins: a village gate or an NPC (they can stand near each other)
      let vg: Village | null = null, vd = 80;
      for (const v of VILLAGES) { const d = Math.hypot(this.gateX(v) - this.px, v.gate.y - this.py); if (d < vd) { vg = v; vd = d; } }
      let nearest: Npc | null = null, nd = 105;
      for (const n of NPCS) { const d = Math.hypot(this.npcX(n) - this.px, n.y - this.py); if (d < nd && (!vg || d < vd)) { nearest = n; nd = d; } }
      if (nearest && this.near !== nearest.id && this.walk < 0.5) { this.near = nearest.id; this.hooks.npc(nearest); }
      if (!nearest) this.near = null;
      if (vg && !nearest && this.vnear !== vg.id && this.walk < 0.5) { this.vnear = vg.id; this.hooks.village(vg); }
      if (!vg) this.vnear = null;
    }
  }
  draw(g: CanvasRenderingContext2D): void {
    const cy = this.cam + DH / 2;
    const z = zoneAt(cy);
    const zi = ZONES.indexOf(z);
    const nz = ZONES[clamp(cy < (z.y0 + z.y1) / 2 ? zi + 1 : zi - 1, 0, ZONES.length - 1)];
    const k = clamp(Math.abs(cy - (z.y0 + z.y1) / 2) / ((z.y1 - z.y0) / 2), 0, 1);
    const w = k > 0.55 ? (k - 0.55) / 0.45 * 0.5 : 0;
    const A = PAL[z.pal], B = PAL[nz.pal];
    g.fillStyle = lin(g, 0, 0, 0, DH, [[0, mixHex(A.top, B.top, w)], [0.55, mixHex(A.mid, B.mid, w)], [1, mixHex(A.bot, B.bot, w)]]);
    g.fillRect(0, 0, DW, DH);
    if (A.stars) { const r = rng(5); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(this.t * 2 + i))})`; g.beginPath(); g.arc(r() * DW, r() * 500, 1.6, 0, 6.283); g.fill(); } }
    cloud(g, ((this.t * 10) % (DW + 300)) - 100, 160, 1, 0.8);
    cloud(g, ((this.t * 6 + 350) % (DW + 300)) - 100, 300, 0.7, 0.6);
    hills(g, DW, 520 - this.cam * 0.05, 36, mixHex(A.h1, B.h1, w), 3, this.cam * 0.2);
    hills(g, DW, 640 - this.cam * 0.08, 46, mixHex(A.h2, B.h2, w), 8, this.cam * 0.35);
    // ground
    g.fillStyle = lin(g, 0, 380, 0, DH, [[0, mixHex(A.h2, B.h2, w)], [1, mixHex(A.ground, B.ground, w)]]);
    g.fillRect(0, 560, DW, DH - 560);
    // road
    const y0 = this.cam - 40, y1 = this.cam + DH + 40;
    for (const [wd, col] of [[112, "rgba(80,55,20,.35)"], [96, "#d9bd82"], [82, "#f1dfb0"]] as const) {
      g.strokeStyle = col; g.lineWidth = wd; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath();
      for (let y = y0; y <= y1; y += 14) { const sx = pathX(y), sy = y - this.cam; if (y === y0) g.moveTo(sx, sy); else g.lineTo(sx, sy); }
      g.stroke();
    }
    g.strokeStyle = "rgba(160,120,60,.35)"; g.lineWidth = 3; g.setLineDash([16, 18]);
    g.beginPath();
    for (let y = y0; y <= y1; y += 14) { const sx = pathX(y), sy = y - this.cam; if (y === y0) g.moveTo(sx, sy); else g.lineTo(sx, sy); }
    g.stroke(); g.setLineDash([]);
    // landmarks
    for (const zz of ZONES) {
      const ly = zz.id === "cruz" ? CROSS_Y : zz.id === "celeste" ? CELESTE_Y + 80 : zz.id === "puerta" ? 3700 : zz.id === "ciudad" ? 5560 : zz.id === "interprete" ? 3000 : zz.id === "palacio" ? 1500 : zz.id === "feria" ? 760 : zz.id === "montes" ? 430 : -999;
      const sy = ly - this.cam;
      if (sy > -400 && sy < DH + 300) landmark(g, zz, sy, this.t);
    }
    // depth-sorted things
    type Th = { y: number; f: () => void };
    const th: Th[] = [];
    for (const d of deco) {
      const sy = d.y - this.cam;
      if (sy < -140 || sy > DH + 60) continue;
      if (Math.abs(d.x - pathX(d.y)) < 70) continue;
      th.push({ y: d.y, f: () => drawDeco(g, d, sy, zoneAt(d.y)) });
    }
    for (const n of NPCS) {
      const sy = n.y - this.cam;
      if (sy < -160 || sy > DH + 80) continue;
      th.push({ y: n.y, f: () => this.drawNpc(g, n, sy) });
    }
    for (const v of VILLAGES) {
      const sy = v.gate.y - this.cam;
      if (sy < -200 || sy > DH + 100) continue;
      th.push({ y: v.gate.y, f: () => this.drawGate(g, v, sy) });
    }
    const me = this.look();
    th.push({ y: this.py, f: () => person(g, this.px, this.py - this.cam, 1.0, me, this.t, { walk: this.walk, face: this.face, fall: this.crossT >= 0 ? clamp(this.crossT / 1.8, 0, 1) : S().stage >= 1 ? 0 : 0, glow: this.crossT >= 0 }) });
    th.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    if (this.limitY > 0) this.drawBarrier(g);
    // cross: robe flash
    if (this.crossT >= 0 && this.crossT < 2.6) { g.fillStyle = `rgba(255,250,200,${Math.max(0, Math.sin(this.crossT * 1.2)) * 0.35})`; g.fillRect(0, 0, DW, DH); }
    // vignette
    const v = g.createRadialGradient(DW / 2, DH / 2, 380, DW / 2, DH / 2, 760);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,20,50,.28)");
    g.fillStyle = v; g.fillRect(0, 0, DW, DH);
    // banner
    if (this.banner > 0) {
      const a = clamp(Math.min(this.banner, 3.2 - this.banner + 0.0) * 1.6, 0, 1);
      g.save(); g.globalAlpha = a;
      txt(g, this.zone.es, DW / 2, 230, { size: 44, color: "#fff", stroke: "rgba(25,35,80,.9)", sw: 10, shadow: true });
      if (S().immersion < 2) txt(g, this.zone.en, DW / 2, 276, { size: 26, color: "#ffe9a3", stroke: "rgba(25,35,80,.9)", sw: 7 });
      g.restore();
    }
  }
  /** The closed road: fog over everything beyond, and a barricade across the path. */
  private drawBarrier(g: CanvasRenderingContext2D): void {
    const by = this.limitY - 26 - this.cam; // screen y of the barricade
    const ahead = ZONES[Math.min(this.road + 1, ZONES.length - 1)];
    if (by > 0) {
      const fog = lin(g, 0, 0, 0, by, [[0, "rgba(14,20,52,.88)"], [0.7, "rgba(20,28,70,.72)"], [1, "rgba(30,40,90,.38)"]]);
      g.fillStyle = fog; g.fillRect(0, 0, DW, Math.min(by, DH));
    }
    if (by < -120 || by > DH + 120) return;
    const x = pathX(this.limitY - 26);
    g.save();
    g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(x, by + 6, 150, 16, 0, 0, 6.283); g.fill();
    // thorn bushes either side
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) {
      const bx = x + sx * (118 + i * 34), bw = 38 - i * 3;
      g.fillStyle = i % 2 ? "#3c6b2f" : "#2c5424"; g.beginPath(); g.ellipse(bx, by - 6, bw, 24 + (i % 2) * 6, 0, 0, 6.283); g.fill();
      g.strokeStyle = "#7a4a2a"; g.lineWidth = 3;
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(bx + k * 10, by - 18); g.lineTo(bx + k * 12, by - 40 - (k % 2) * 6); g.stroke(); }
    }
    // posts + rails with warning stripes
    g.fillStyle = "#6a4528"; g.fillRect(x - 124, by - 92, 18, 96); g.fillRect(x + 106, by - 92, 18, 96);
    for (const ry of [-74, -40]) {
      g.save(); g.beginPath(); g.rect(x - 128, by + ry, 256, 22); g.clip();
      g.fillStyle = "#fff6e0"; g.fillRect(x - 128, by + ry, 256, 22);
      g.fillStyle = "#e5483a"; for (let i = -2; i < 12; i++) { g.beginPath(); g.moveTo(x - 128 + i * 30, by + ry + 22); g.lineTo(x - 128 + i * 30 + 15, by + ry + 22); g.lineTo(x - 128 + i * 30 + 37, by + ry); g.lineTo(x - 128 + i * 30 + 22, by + ry); g.fill(); }
      g.restore();
      g.strokeStyle = "rgba(60,30,10,.7)"; g.lineWidth = 3; g.strokeRect(x - 128, by + ry, 256, 22);
    }
    // sign
    const pulse = 1 + Math.sin(this.t * 4) * 0.05;
    g.translate(x, by - 128); g.scale(pulse, pulse);
    rr(g, -118, -34, 236, 62, 16); g.fillStyle = "#fff6c8"; g.fill(); g.strokeStyle = "#8a5a2b"; g.lineWidth = 5; g.stroke();
    const ready = roadStatus(this.road).ready;
    if (ready) { rr(g, -122, -38, 244, 70, 18); g.fillStyle = "rgba(120,255,170,.55)"; g.fill(); }
    txt(g, ready ? "🏃 ¡Listo para correr!" : "🚧 Camino cerrado", 0, -12, { size: ready ? 22 : 24, color: ready ? "#0b5a2c" : "#6a2a12" });
    txt(g, `→ ${ahead.es}`, 0, 12, { size: 17, color: "#25305a" });
    g.restore();
  }
  private drawGate(g: CanvasRenderingContext2D, v: Village, sy: number): void {
    const x = this.gateX(v), done = (S().vdone ?? []).includes(v.id), got = S().villages?.[v.id]?.length ?? 0;
    // little arch with a signboard: "go in and explore"
    g.fillStyle = "rgba(0,0,0,.22)"; g.beginPath(); g.ellipse(x, sy + 6, 64, 14, 0, 0, 6.283); g.fill();
    g.fillStyle = "#8a5a2b"; g.fillRect(x - 54, sy - 118, 16, 122); g.fillRect(x + 38, sy - 118, 16, 122);
    g.fillStyle = "#a8743a"; rr(g, x - 66, sy - 134, 132, 26, 10); g.fill();
    emoji(g, "🏘️", x, sy - 70, 54);
    g.font = "800 19px sans-serif";
    const w = Math.max(120, g.measureText(v.title.es).width + 28);
    rr(g, x - w / 2, sy + 12, w, 30, 15); g.fillStyle = "rgba(255,255,255,.94)"; g.fill();
    txt(g, v.title.es, x, sy + 27, { size: 18, color: "#25305a" });
    const b = Math.sin(this.t * 4 + v.gate.y) * 5;
    if (!done) { rr(g, x - 17, sy - 178 + b, 34, 34, 17); g.fillStyle = "#7ee2a8"; g.fill(); txt(g, got ? `${got}` : "★", x, sy - 160 + b, { size: 22, color: "#0b4d2c" }); }
    else txt(g, "✔", x, sy - 160, { size: 30, color: "#2fa04a", stroke: "#fff", sw: 6 });
  }
  private drawNpc(g: CanvasRenderingContext2D, n: Npc, sy: number): void {
    const x = this.npcX(n);
    drawCast(g, n.id, x, sy, 0.95, this.t + n.y, { face: x > this.px ? -1 : 1, glad: this.near === n.id ? 0.35 : 0 });
    const st = S().stars[n.game] ?? 0;
    // name tag
    g.font = "800 20px sans-serif";
    const w = Math.max(80, g.measureText(n.name).width + 26);
    rr(g, x - w / 2, sy + 8, w, 30, 15); g.fillStyle = "rgba(255,255,255,.92)"; g.fill();
    txt(g, n.name, x, sy + 24, { size: 19, color: "#25305a" });
    if (st > 0) txt(g, "★".repeat(st), x, sy + 52, { size: 18, color: "#ffc41a", stroke: "#fff", sw: 4 });
    if (st === 0 || this.near === n.id) {
      const b = Math.sin(this.t * 4 + n.y) * 6;
      rr(g, x - 17, sy - 178 + b, 34, 34, 17); g.fillStyle = "#ffd93d"; g.fill();
      txt(g, st === 0 ? "!" : "▶", x, sy - 160 + b, { size: 26, color: "#5a3a00" });
    }
  }
}

// ---------------------------------------------------------------- title
export class TitleScene implements Scene {
  t = 0;
  update(dt: number): void { this.t += dt; }
  draw(g: CanvasRenderingContext2D): void {
    const H = stage.b, L = stage.l, W = stage.r - L, s = S();
    g.save(); g.translate(L, 0); backdrop(g, W, H, "meadow", this.t); g.restore();
    // Sideways the pilgrim stands on the left and the choices on the right.
    const x = stage.wide ? L + W * 0.25 : DW / 2, y = stage.wide ? H - 84 : H * 0.655, top = y - 70;
    // a little road
    g.fillStyle = "rgba(255,240,190,.9)";
    g.beginPath(); g.moveTo(x - 70, H); g.quadraticCurveTo(x - 10, (H + top) / 2, x - 30, top); g.lineTo(x + 30, top); g.quadraticCurveTo(x + 40, (H + top) / 2, x + 150, H); g.fill();
    person(g, x, y, stage.wide ? 2.05 : 2.5, pilgrimLook(s.gender ?? "boy", s.skin, 0, {}), this.t, { glow: false });
  }
}
