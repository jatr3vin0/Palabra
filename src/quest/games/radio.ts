// One voice for every game: the shared player in ~/lib/voice, whose single audio element is unlocked by the first tap (iPhone refuses
// a fresh one) and still sounds with the ringer switched off. This only decides the ORDER: a called word is never pushed out by chatter.
import { speakSpanish, stopSpeaking } from "~/lib/voice";
import { told } from "./caption";
type Request = { text: string; target: boolean; first: boolean };
export function gameRadio() {
  const introductions: Request[] = [];
  let live = true,
    playing: Request | undefined,
    next: Request | undefined;
  function start(r: Request) {
    playing = r;
    if (!r.target) told(r.text);
    speakSpanish(r.text, undefined, () => {
      if (!live || playing !== r) return;
      playing = undefined;
      const waiting = introductions.shift() ?? next;
      if (waiting === next) next = undefined;
      if (waiting) start(waiting);
    });
  }
  function send(text: string, target = false, first = false) {
    if (!live || !text) return;
    if (playing?.text === text || introductions.some(q => q.text === text)) return;
    const r = { text, target, first };
    if (!playing) start(r);
    else if (first) {
      // Only a first encounter survives fast collection. Discard chatter.
      if (!next?.target) next = undefined;
      introductions.push(r);
    } else if (target || !next?.target) next = r;
  }
  function close() {
    live = false;
    introductions.length = 0;
    next = undefined;
    if (playing) stopSpeaking();
    playing = undefined;
  }
  function answered(text: string) {
    if (next?.text === text) next = undefined;
  }
  return { send, close, answered };
}
