/**
 * WHAT IS SEEN ON A ROAD IS HEARD (docs/SOUNDS.md): the road says what happened (`kind`), here stands which recording that is. One table for all 40 roads.
 *   step, land       on the ground this road is really painted with (roadart.ts `groundOf`): stone, wood, grass, earth, snow, metal, water
 *   act              the picture on his action button: a key turns, a lamp is lit, a lever creaks
 *   everything else  the signals of the scenes (emit("wood"), emit("shatter", "¡Suelo roto!") …)
 */
import { sfx } from "../engine";
import { groundOf } from "../roadart";
import { playNote, preload, sound, type SoundName, type SoundOpts } from "../sound";

export type Heard = { /** what the button shows */ grip?: string; /** the words that came with the signal */ data?: unknown; /** seen from the side (not from behind) */ side?: boolean };
type Hit = [SoundName, SoundOpts?];
const STEP: Record<string, SoundName> = { brick: "stepstone", marble: "stepstone", cave: "stepstone", dungeon: "stepstone", sunset: "stepstone", desert: "stepdirt", roof: "stepstone", platstone: "stepstone", wood: "stepwood", platwood: "stepwood", platsteel: "stepmetal", platbrass: "stepmetal", metal: "stepmetal", platgrass: "stepgrass", meadow: "stepgrass", snow: "stepsnow", platsnow: "stepsnow", river: "stepwater" };
const LAND: Partial<Record<SoundName, SoundName>> = { stepstone: "landstone", stepwood: "landwood" };
const ACT: Record<string, Hit> = {
  "🔑": ["key"], "🗝️": ["key"], "💡": ["fire", { vol: 0.5 }], "🩹": ["cloth"], "👋": ["swish", { vol: 0.7 }], "🤝": ["clap", { vol: 0.5 }], "🙇": ["cloth"], "⛏️": ["stone"], "🕹️": ["lever"], "🫸": ["drag", { vol: 0.8 }], "💥": ["punch"],
  "🐴": ["horse", { vol: 0.7 }], "⏬": ["cloth", { pitch: -3 }], "🌀": ["whoosh"], "🌪️": ["whoosh", { pitch: -4 }], "🍞": ["bag"], "💧": ["bubbles", { vol: 0.7 }], "🎯": ["bow"], "⭐": ["boing", { vol: 0.8 }], "🪙": ["coin"], "🕳️": ["swoop"], "✋": ["swish", { vol: 0.45 }],
};
/** The scenes say "wood" for every handle, box and tool: the picture on the button knows which one it was. */
const TOOL: Record<string, Hit> = { "🔑": ["lock"], "🗝️": ["lock"], "💡": ["switch"], "🩹": ["cloth"], "⛏️": ["stone"], "🕹️": ["ratchet"], "🫸": ["woodbig"], "💥": ["woodbig"], "🍞": ["bag"], "💧": ["drip"], "🎯": ["whip", { vol: 0.6 }], "🪙": ["coins"], "🐴": ["horse", { vol: 0.6 }] };
const KIND: Record<string, Hit[]> = {
  bell: [["bell"]], coin: [["coin"]], gem: [["sparkle"], ["glass", { vol: 0.35 }]], pop: [["pop"]], splash: [["splash"]], water: [["splash", { vol: 0.7 }]], blast: [["boom"]], impact: [["thud"], ["ouch", { delay: 0.06, vol: 0.7 }]], shatter: [["brick"]], crumble: [["brick", { pitch: -3 }]],
  hiss: [["sizzle", { vol: 0.6 }]], guarded: [["guard"]], thunder: [["thunder"]], throw: [["whoosh"]], note: [["tick"]], milestone: [["levelup", { vol: 0.8 }]], lose: [["lose"]], light: [["fire", { vol: 0.5 }]], grow: [["magic", { vol: 0.7 }]], door: [["door"]], lift: [["gear"]], well: [["warp"]], defused: [["switch"], ["sparkle", { delay: 0.1 }]],
  hinted: [["magic", { vol: 0.6 }]], heartPrize: [["levelup"]], heartHit: [["ouch"]], wrongAnswer: [["wrong"]], contact: [["block", { vol: 0.5 }]], buzz: [["wrong", { vol: 0.7 }]], jump: [["jump"]],
};
/** What broke, in the words of the scene. */
const BROKE: [RegExp, Hit[]][] = [[/monedas|tesoro|\+\d/i, [["open"], ["coins", { delay: 0.08 }]]], [/hierro/i, [["metal"]]], [/roca|piedra|torre|losa|suelo|pared/i, [["stone"], ["brick", { delay: 0.05 }]]], [/lava/i, [["sizzle"]]], [/placa/i, [["switch"]]], [/pinchos|púas|espinas/i, [["sword", { vol: 0.6 }], ["ouch", { delay: 0.06 }]]], [/golpe/i, [["thud"]]], [/engranaje/i, [["gear"]]], [/reloj/i, [["clock", { vol: 0.7 }]]], [/lámpara/i, [["fire", { vol: 0.5 }]]], [/paso|puerta/i, [["gate"]]]];
const EFFECT: Record<string, Hit> = { breeze: ["wind", { vol: 0.6 }], bridge: ["woodbig"], splash: ["splash"], ring: ["bell"], ride: ["horse", { vol: 0.6 }], unlock: ["lock"], spin: ["whoosh"], soup: ["bubbles"], juice: ["bubbles"], meal: ["plate"], print: ["stamp"], mark: ["write"], cross: ["sparkle"] };
const TUNE = [0, 2, 4, 5, 7, 9, 11, 12];
const play = (hits: Hit[]) => { for (const [n, o] of hits) sound(n, o); };

/** Opens the recordings of this road before it starts, so that the first step is not late. */
export function readyRoad(road: number): void { preload([STEP[groundOf(road, false)] ?? "stepdirt", STEP[groundOf(road, true)] ?? "stepdirt", "land", "landstone", "landwood", "jump", "swish", "coin", "wood", "thud", "ouch", "bell", "brick", "whoosh", "warp", "shatter"]); }
export function roadSound(road: number, kind: string, h: Heard = {}): void {
  const said = typeof h.data === "string" ? h.data : "";
  if (kind === "step" || kind === "land") { const s = STEP[groundOf(road, !!h.side)] ?? "stepdirt"; if (kind === "step") sound(s, { vol: 0.42 }); else sound(LAND[s] ?? "land", { vol: 0.6 }); return; }
  if (kind === "act") { play([ACT[h.grip ?? ""] ?? ACT["✋"]]); return; }
  if (kind === "wood") { play([TOOL[h.grip ?? ""] ?? ["wood"]]); return; }
  if (kind === "pitch") { const n = Math.round(Number(h.data) || 0); playNote(72 + TUNE[((n % 8) + 8) % 8], "glock"); return; }
  if (kind === "effect") { if (EFFECT[said]) play([EFFECT[said]]); return; }
  if (kind === "burst" || kind === "shatter" || kind === "impact") { const b = BROKE.find(([r]) => r.test(said)); if (b) { play(b[1]); return; } }
  if (kind === "burst") { sound("shatter"); return; }
  if (KIND[kind]) { play(KIND[kind]); return; }
  if (kind === "good" || kind === "win" || kind === "bad") sfx(kind);
}
