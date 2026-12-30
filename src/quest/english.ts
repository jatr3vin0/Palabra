/**
 * HOW MUCH ENGLISH (settings, "Ayuda en inglés"). Four steps, and each one does something else (the owner, 30 Dec 2026: until then "Mucho" and "Algo" were the same, and so were "Poco" and "Nada").
 *   0 Mucho   English under everything
 *   1 Algo    only under the words and lines he is learning; the pages, buttons and names of games are Spanish only
 *   2 Poco    under the same words three dots stand in its place: a tap shows it for five seconds
 *   3 Nada    none (a word without a painting still has its meaning on its card: that is the question itself, not help)
 * Every place that writes English asks ONE of these three questions, never the number itself. scripts/inspect/english-help.cjs walks through all four.
 */
import { S } from "./store";
/** What the app itself says: buttons, titles, names of games and places. */
export const menuEn = (): boolean => S().immersion === 0;
/** A word or line he is learning, on a page (`data-en`): with "Poco" it is there, but covered. Also what appears only after a tap (the things in a village). */
export const wordEn = (): boolean => S().immersion < 3;
/** The same painted into a game, where a tap belongs to the game: with "Poco" it is not there. */
export const paintedEn = (): boolean => S().immersion < 2;
/** What each step means, said and written under the four buttons. The English stays with every step: whoever chose "Nada" by mistake must find the way back. */
export const STEPS = [
  { es: "Mucho", en: "A lot", why: "El inglés aparece debajo de todo.", whyEn: "English is shown under everything." },
  { es: "Algo", en: "Some", why: "Inglés solo para las palabras que aprendes.", whyEn: "English only for the words you are learning." },
  { es: "Poco", en: "A little", why: "Toca una palabra para ver el inglés.", whyEn: "Tap a word to see the English." },
  { es: "Nada", en: "None", why: "Sin ayuda en inglés.", whyEn: "No English help." },
] as const;

const OPEN_MS = 5000, COVER = 'body[data-english="2"] [data-en]:not([data-en=always]):not([data-en=asked]):not([data-open] *)',
  DOTS = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='46' height='10'%3E%3Cg fill='%2394a3b8'%3E%3Ccircle cx='7' cy='5' r='4'/%3E%3Ccircle cx='23' cy='5' r='4'/%3E%3Ccircle cx='39' cy='5' r='4'/%3E%3C/g%3E%3C/svg%3E\")";
let shut = 0, open: Element | null = null, at = -1;
function cover(): void { window.clearTimeout(shut); open?.removeAttribute("data-open"); open = null; }
/** The nearest thing around the finger that has English in it. A tap on the field of a game is a move, never a question. */
function around(t: Element): Element | null {
  if (t.closest("[data-peek-only]")) return t.closest("[data-peek]"); // the whole page is one big "go on": only the word itself is the question
  if (t.tagName === "CANVAS" && t.clientWidth * t.clientHeight > innerWidth * innerHeight * 0.4) return null;
  for (let a: Element | null = t, i = 0; a && a !== document.body && i < 7; a = a.parentElement, i++) {
    if (a.matches("[data-en]")) return a.parentElement;
    const n = a.querySelectorAll("[data-en]").length; if (n) return n < 4 ? a : null; // (between two cards of a page nobody asked about both)
  }
  return null;
}
let ready = false;
/** After every change of the app: the step stands on the body, and the finger is listened to (once). */
export function englishOn(): void {
  document.body.dataset.english = String(S().immersion);
  if (ready) return; ready = true;
  document.head.append(Object.assign(document.createElement("style"), { textContent: `${COVER}{background:${DOTS} center/min(46px,100%) 10px no-repeat;text-shadow:none!important}:is(.text-left,[data-dots=left]) [data-en],[data-en][data-dots=left]{background-position-x:left!important}${COVER},${COVER} *{color:transparent!important}` }));
  document.addEventListener("click", (e) => {
    if (S().immersion !== 2 || !(e.target instanceof Element)) return;
    const a = around(e.target); if (!a || a === open) return; // a second tap is meant for the page
    cover(); open = a; at = e.timeStamp; a.setAttribute("data-open", ""); shut = window.setTimeout(cover, OPEN_MS);
  }, true);
}
/** Was this very tap used to look at the English? Then the page stays where it is. */
export const peeked = (e: { timeStamp: number }): boolean => S().immersion === 2 && e.timeStamp === at;
/** Is something uncovered right now? A lesson that goes on by itself waits for the reader. */
export const reading = (): boolean => !!open?.isConnected;
