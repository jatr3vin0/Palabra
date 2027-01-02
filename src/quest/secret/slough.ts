import { schemes } from "../immersive";
import { SPELLED } from "../words";

// The draw, saved state and art use one set of meanings. The renderer will
// animate between these stable states. Never save a half-completed crossing.
export const marshActions = {
  drain: "vacío",
  fill: "lleno",
  turn: "gira",
  release: "suelta",
  tie: "cuerda",
  help: "ayuda",
  step: "piedra",
  lower: "baja",
  raise: "sube",
  pick: "manzana",
  open: "puente",
} as const;
export type MarshAction = keyof typeof marshActions;
export function marshWord(a: MarshAction) {
  return SPELLED.get(marshActions[a])!;
}
export type Basin = {
  bank: "shore" | "island" | "lower";
  barrel: "jetty" | "plate" | "wheel";
  rope: "pack" | "barrel" | "traveler";
  channel: "orchard" | "mill";
  full: boolean;
  plate: boolean;
  rescued: boolean;
  reeds: boolean;
  mill: boolean;
  orchard: boolean;
  handle: boolean;
  causeway: boolean;
};
export function basin(): Basin {
  return {
    bank: "shore",
    barrel: "jetty",
    rope: "pack",
    channel: "mill",
    full: false,
    plate: false,
    rescued: false,
    reeds: false,
    mill: false,
    orchard: false,
    handle: false,
    causeway: false,
  };
}
export function marshPortals(s: Basin) {
  return schemes[1].filter((_, i) => [s.reeds, s.mill, s.orchard][i]);
}
// A tangible effect must exist before a caller reports a successful action.
// Permanent discoveries survive changes in water level. A wrong placement
// never consumes the barrel or strands a player on a disconnected island.
export function operateBasin(old: Basin, a: MarshAction): Basin {
  const s = { ...old };
  switch (a) {
    case "tie":
      if (s.rope === "traveler") return old;
      if (s.rope === "barrel") {
        if (s.barrel !== "jetty") {
          s.barrel = "jetty";
          s.bank = "shore";
        } else s.rope = "pack";
      } else s.rope = "barrel";
      break;
    case "help":
      if (s.rope === "barrel") return old;
      if (s.rope === "traveler") {
        s.rope = "pack";
        s.rescued = true;
      } else if (s.bank === "lower") s.bank = "shore";
      else if (!s.rescued) s.rope = "traveler";
      break;
    case "fill":
      if (s.barrel === "wheel") return old;
      s.full = true;
      break;
    case "drain":
      s.full = false;
      break;
    case "turn":
      s.channel = s.channel === "mill" ? "orchard" : "mill";
      break;
    case "release":
      if (s.barrel !== "jetty" || s.rope !== "barrel") return old;
      if (s.full) {
        s.barrel = "plate";
        s.plate = true;
      } else if (s.channel === "mill") {
        s.barrel = "wheel";
        s.bank = "island";
        s.mill = true;
      } else s.bank = "island";
      break;
    case "step":
      // The three bent reeds converge at the safe step. A burden instead
      // reveals the mill handle in a lower passage.
      if (s.full && s.barrel === "jetty") s.bank = "lower";
      else s.reeds = true;
      break;
    case "lower":
      if (s.bank !== "lower") return old;
      s.handle = true;
      break;
    case "raise":
      if (s.bank === "shore") return old;
      s.bank = "shore";
      if (s.rope === "barrel") s.barrel = "jetty";
      break;
    case "pick":
      if (s.channel !== "orchard") return old;
      s.orchard = true;
      break;
    case "open":
      if (!s.handle || !s.plate || !s.mill) return old;
      s.causeway = true;
      break;
  }
  return (Object.keys(s) as (keyof Basin)[]).some((k) => s[k] !== old[k])
    ? s
    : old;
}
