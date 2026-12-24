/**
 * "Everything you can read, you can hear." Every visible Spanish text in the UI is tappable and is spoken; QuestApp annotates the
 * DOM after each render (data-say) and one delegated handler speaks the tapped text. English glosses (data-en) are never spoken.
 * The strings themselves are collected by scripts/ui-audit.mjs into data/ui-lines.json, which corpus.ts adds to the voice corpus,
 * so each one gets an F5 clip (docs/VOICE.md).
 */
import { sayAs } from "./spoken";
const SYMBOLS = /[\p{Extended_Pictographic}‍️⃣★☆✔✓▶◀→←↑↓·•…⬆⬇🔊]/gu;
/** The text as it should be spoken: no emoji / symbols, single spaces. "" when there is nothing to say. */
export function speakable(t: string): string {
  const s = t.replace(SYMBOLS, " ").replace(/\s+/g, " ").trim();
  return (s.match(/\p{L}/gu) ?? []).length >= 2 ? s : "";
}
const ownText = (el: Element): string => Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? "").join("");
/** Mark every element that carries its own visible Spanish text with data-say. Returns the spoken strings found. */
export function annotateSpeakable(root: ParentNode): string[] {
  const found: string[] = [];
  root.querySelectorAll<HTMLElement>("*").forEach((el) => {
    if (el.closest("[data-en],canvas,script,style")) return;
    const t = sayAs(speakable(ownText(el)));
    if (t) { if (el.dataset.say !== t) el.dataset.say = t; found.push(t); }
    else if (el.dataset.say) delete el.dataset.say;
  });
  return found;
}
/** The text to speak for a tap at `target` (buttons act instead of speaking). */
export function sayTarget(target: EventTarget | null): string | null {
  const el = target instanceof Element ? target : null;
  if (!el || el.closest("button,a,input,select,textarea")) return null;
  const hit = el.closest<HTMLElement>("[data-say]");
  return hit?.dataset.say ?? null;
}
