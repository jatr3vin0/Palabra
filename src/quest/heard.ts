/**
 * "Nothing is written that cannot be heard" for everything the 55 games draw on the board. One rule in the engine, so no game can break it:
 * a text whose words have no clip loses its letters and keeps its picture or number ("OLA 2 / 4" becomes "2 / 4", "¡Se escapó!" disappears).
 * The DOM part of the same rule is speakable.ts; scripts/inspect/games.mjs lists every text this filter had to change.
 */
import { hasClip, partOfClip } from "~/lib/voice";
import { speakable } from "./speakable";

const known = new Map<string, string>();
export const silenced = new Set<string>();

/** The meaning beside a word that is being explained (games/caption.ts) may stand there although nobody says it. */
export const allow = (s: string): void => void known.set(s, s);
export function heardText(raw: string): string {
  if (!/\p{L}{2}/u.test(raw)) return raw;
  const old = known.get(raw);
  if (old !== undefined) return old;
  const words = speakable(raw), bare = words.replace(/[^\p{L}\s]+/gu, " ").replace(/\s+/g, " ").trim();
  let out = raw;
  if (!hasClip(words) && !hasClip(bare) && !partOfClip(bare)) {
    silenced.add(raw);
    out = raw.replace(/[\p{L}¡!¿?…]+/gu, " ").replace(/(\s*[·:,.]\s*)+/g, "  ").replace(/\s{3,}/g, "  ").trim();
    if (!/\p{Extended_Pictographic}|\d/u.test(out)) out = "";
  }
  if (known.size > 4000) known.clear();
  known.set(raw, out);
  return out;
}
