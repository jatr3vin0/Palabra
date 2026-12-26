/**
 * THE OWN SOUNDS OF EVERY GAME (docs/SOUNDS.md). The old general calls of a game, c.sfx("pop") …, are played with the recording given here; without an entry the
 * general one is used. Special moments call a recording by its name: c.sfx("drum1"). All names: src/quest/data/sfx.json; what they are: scripts/sfx/sounds.txt.
 *   hit = what is heard when something bursts (fx.burst) and the game itself made no sound in that moment
 */
import type { SoundName } from "../sound";
export type Kit = Partial<Record<"pop" | "flip" | "tick" | "jump" | "win" | "bad" | "hit", SoundName>>;
export const GENERAL: Required<Kit> = { pop: "pop", flip: "swish", tick: "tap", jump: "jump", win: "win", bad: "wrong", hit: "soft" };
export const KITS: Record<string, Kit> = {
  conecta: { pop: "zap", flip: "switch", tick: "metalsmall", jump: "field", win: "levelup", bad: "zapbig", hit: "tin" },
  parejas: { pop: "drip", flip: "card", tick: "chip", jump: "slide", win: "cheer", bad: "splash", hit: "bubbles" },
  bandejas: { pop: "chain", flip: "plate", tick: "block", jump: "gear", win: "cheer", bad: "shatter", hit: "tin" },
  aviones: { pop: "boom", flip: "jet", tick: "metalsmall", jump: "swoop", win: "cheer", bad: "metal", hit: "tin" },
  piedras: { pop: "drip", flip: "flap", tick: "stepwater", jump: "jump", win: "cheer", bad: "splash", hit: "bubbles" },
  simon: { pop: "drum1", flip: "drum2", tick: "drum3", jump: "drum4", win: "cheer", bad: "ogrelaugh", hit: "timpani" },
  frases: { pop: "lock", flip: "lever", tick: "switch", jump: "whistle", win: "train", bad: "brake", hit: "woodbig" },
  ahorcado: { pop: "popbig", flip: "flap", tick: "drip", jump: "blow", win: "cheer", bad: "whip", hit: "splash" },
  laberinto: { pop: "key", flip: "gate", tick: "stepgrass", jump: "landstone", win: "win", bad: "lock", hit: "brick" },
  empuja: { pop: "wood", flip: "gate", tick: "block", jump: "hydraulic", win: "levelup", bad: "lock", hit: "metal" },
  escalada: { pop: "land", flip: "swoop", tick: "stepstone", jump: "jump", win: "cheer", bad: "wind", hit: "plank" },
  columnas: { pop: "swoop", flip: "kalimba", tick: "glass", jump: "harp", win: "levelup", bad: "shatter", hit: "metalsmall" },
  pildoras: { pop: "swish", flip: "switch", tick: "plate", jump: "drip", win: "cheer", bad: "glass", hit: "bubbles" },
  carriles: { pop: "coins", flip: "slide", tick: "stepwater", jump: "swoop", win: "cheer", bad: "woodbig", hit: "splash" },
  burbujas: { pop: "blow", flip: "bubbles", tick: "drip", jump: "boing", win: "cheer", bad: "splash", hit: "pop" },
  adivina: { pop: "lock", flip: "gear", tick: "ratchet", jump: "lever", win: "cheer", bad: "gate", hit: "anvil" },
  buscaminas: { pop: "stone", flip: "bell", tick: "switch", jump: "drip", win: "cheer", bad: "boom", hit: "brick" },
  calle: { pop: "coins", flip: "wave", tick: "stepgrass", jump: "jump", win: "cheer", bad: "splash", hit: "wood" },
  deletrea: { pop: "wood", flip: "lock", tick: "switch", jump: "hydraulic", win: "cheer", bad: "stone", hit: "plank" },
  piramide: { pop: "glass", flip: "warp", tick: "stepstone", jump: "boing", win: "cheer", bad: "shatter", hit: "brick" },
  pompas: { pop: "popbig", flip: "bubbles", tick: "blow", jump: "jump", win: "cheer", bad: "splash", hit: "drip" },
  vuelo: { pop: "swish", flip: "flap", tick: "drum3", jump: "swoop", win: "cheer", bad: "thunder", hit: "wood" },
  bombas: { pop: "boom", flip: "lever", tick: "switch", jump: "jump", win: "cheer", bad: "boombig", hit: "woodbig" },
  defensor: { pop: "boom", flip: "servo", tick: "switch", jump: "field", win: "cheer", bad: "boombig", hit: "metal" },
  justa: { pop: "punch", flip: "swoop", tick: "metal", jump: "flap", win: "cheer", bad: "shatter", hit: "wood" },
  ladrillos: { pop: "woodbig", flip: "chain", tick: "brick", jump: "swoop", win: "cheer", bad: "stone", hit: "plank" },
  zona: { pop: "boom", flip: "jet", tick: "switch", jump: "swoop", win: "cheer", bad: "boombig", hit: "metal" },
  aventura: { pop: "brick", flip: "gate", tick: "glock", jump: "jump", win: "cheer", bad: "thunder", hit: "stone" },
  barriles: { pop: "woodbig", flip: "lever", tick: "ratchet", jump: "jump", win: "cheer", bad: "plank", hit: "metal" },
  invasores: { pop: "boom", flip: "zapbig", tick: "switch", jump: "field", win: "cheer", bad: "shatter", hit: "metal" },
  neon: { pop: "popbig", flip: "glock", tick: "zap", jump: "field", win: "cheer", bad: "zapbig", hit: "punch" },
  bloques: { pop: "anvil", flip: "gear", tick: "metal", jump: "whoosh", win: "cheer", bad: "brick", hit: "landstone" },
  campanas: { pop: "blow", flip: "bell", tick: "switch", jump: "gong", win: "cheer", bad: "shatter", hit: "cymbal" },
  gemas: { pop: "shatter", flip: "chip", tick: "glass", jump: "swoop", win: "cheer", bad: "boom", hit: "stone" },
  escuadron: { pop: "boom", flip: "field", tick: "servo", jump: "warp", win: "cheer", bad: "boombig", hit: "metal" },
  comecocos: { pop: "popbig", flip: "warp", tick: "soft", jump: "magic", win: "cheer", bad: "squish", hit: "thud" },
  tunel: { pop: "squish", flip: "warp", tick: "switch", jump: "zapbig", win: "levelup", bad: "shatter", hit: "metal" },
  selva: { pop: "jump", flip: "open", tick: "clave", jump: "flap", win: "cheer", bad: "woodbig", hit: "punch" },
  flipper: { pop: "cowbell", flip: "lever", tick: "switch", jump: "boing", win: "cheer", bad: "fire", hit: "metal" },
  comando: { pop: "zap", flip: "lever", tick: "switch", jump: "jump", win: "cheer", bad: "boom", hit: "metal" },
  meteoros: { pop: "stone", flip: "warp", tick: "servo", jump: "jet", win: "cheer", bad: "boombig", hit: "brick" },
  rayo: { pop: "boom", flip: "switch", tick: "lever", jump: "field", win: "levelup", bad: "thunder", hit: "tin" },
  serpiente: { pop: "chop", flip: "warp", tick: "bushes", jump: "guard", win: "cheer", bad: "thud", hit: "wood" },
  honda: { pop: "brick", flip: "bow", tick: "stepdirt", jump: "whoosh", win: "cheer", bad: "thunder", hit: "stone" },
};
