// One voice for every game: the shared player in ~/lib/voice, whose single audio element is unlocked by the first tap (iPhone refuses
// a fresh one) and still sounds with the ringer switched off. This only decides the ORDER: a called word is never pushed out by chatter.
import { speakSpanish, stopSpeaking } from "~/lib/voice";
import { told } from "./caption";
type Request = { text: string; target: boolean };
export function gameRadio() {
  let live = true,
    playing: Request | undefined,
    next: Request | undefined;
  function start(r: Request) {
    playing = r;
    if (!r.target) told(r.text);
    speakSpanish(r.text, undefined, () => {
      if (!live || playing !== r) return;
      playing = undefined;
      const waiting = next;
      next = undefined;
      if (waiting) start(waiting);
    });
  }
  function send(text: string, target = false) {
    if (!live || !text) return;
    const r = { text, target };
    if (!playing) start(r);
    else if (target || !next?.target) next = r;
  }
  function close() {
    live = false;
    next = undefined;
    if (playing) stopSpeaking();
    playing = undefined;
  }
  function answered(text: string) {
    if (next?.text === text) next = undefined;
  }
  return { send, close, answered };
}
