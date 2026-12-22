import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";
import { pitches } from "./choir";
import { chimeBus } from "./radio";
import { S } from "../store";

export const organOrders = [
  "Listen to both Spanish notes, then echo them on green beats",
  "Remember three notes and play them backwards",
  "Play the first two notes together, then finish the phrase",
] as const;

const keysX = [150, 360, 570];
const pigments = ["#f9937e", "#8fc9ff", "#69eac3"];
const gold = "#ffe49c", red = "#ff7554", green = "#9dffc9";
const durations = [1.13, .88, .77];
const dirs: Dir[] = ["left", "up", "right"];
type Signal = "wait" | "wrong" | "early" | "late" | "note" | "strike";
type Mode = "listen" | "lead" | "beat" | "recoil" | "hit";

export function organWard(c: GameCtx) {
  const vocabulary = arenaWords(c);
  const words: Word[] = [], cards: (HTMLCanvasElement | undefined)[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const notes = new Uint8Array(3);
  const aim: Pt = { x: 360, y: 751 }, impact: Pt = { x: 360, y: 751 };
  let phase = 0, slots = 3, count = 2, sample = 0, answered = 0, serial = 0, speaking = false, begun = false;
  let state: Mode = "listen", effect: Signal = "wait";
  let wait = .22, clock = 0, lit = 0, hintFor = 0, pressed = -1, chord = 0, wrong = false;
  let requested = "", cause = "";

  function icon(word: Word) {
    const saved = art.get(word.id);
    if (saved || typeof document === "undefined") return saved;
    const view = document.createElement("canvas");
    view.width = 152;
    view.height = 108;
    const g = view.getContext("2d");
    if (!g) return;
    c.item(g, word, word.emoji ? "w2p" : "w2e", 76, 53, 77);
    art.set(word.id, view);
    return view;
  }

  function scoreWindow(earned: boolean) { return durations[phase] + (earned ? .22 : 0); }
  function expression() { return phase === 1 ? notes[count - 1 - answered] : notes[answered]; }
  function chordMask() { return (1 << notes[0]) | (1 << notes[1]); }
  function inChord() { return phase === 2 && answered === 0; }

  function restart(delay: number) {
    sample = answered = chord = 0;
    state = "listen";
    speaking = begun = false;
    wait = delay;
    requested = "";
    clock = 0;
    serial++;
  }

  function reset(stage: number, order: number) {
    phase = stage;
    wrong = false;
    cause = "";
    pressed = -1;
    effect = "wait";
    slots = vocabulary.deal(words, Math.floor((order - 1) / 2));
    count = phase > 0 ? 3 : 2;
    const root = order % slots;
    notes[0] = root;
    notes[1] = (root + 1) % slots;
    notes[2] = (root + 2) % slots;
    for (let i = 0; i < slots; i++) cards[i] = icon(words[i]);
    restart(.22);
  }

  function call() {
    if (speaking || state !== "listen" || wait > 0 || sample >= count) return;
    speaking = true;
    clock = 0;
    requested = words[notes[sample]].es;
    c.setPrompt({ say: requested, es: requested, en: "Listen and remember the Spanish notes" });
    return requested;
  }

  function started(which: number) {
    if (serial === which && speaking) begun = true;
  }

  function ended(which: number) {
    if (serial !== which || !speaking) return;
    speaking = begun = false;
    sample++;
    serial++;
    wait = .30;
  }

  function fail(reason: Signal) {
    wrong = true;
    cause = reason === "wrong" ? "False note · listen to the same phrase" :
      reason === "early" ? "Too early · wait for the green beat" : "Missed beat · try the same phrase again";
    state = "recoil";
    wait = .88;
    effect = reason;
    speaking = begun = false;
    serial++;
  }

  function tone(index: number) {
    if (S().muted) return;
    const bus = chimeBus();
    if (!bus || bus.state !== "running") return;
    const now = bus.currentTime, osc = bus.createOscillator(), gain = bus.createGain();
    osc.frequency.value = pitches[index];
    osc.type = "triangle";
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.06, now + .013);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .34);
    osc.connect(gain).connect(bus.destination);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(now);
    osc.stop(now + .35);
  }

  function press(index: number) {
    if (index < 0 || index >= slots || (state !== "beat" && state !== "lead")) return;
    impact.x = keysX[index];
    pressed = index;
    lit = .27;
    if (state === "lead") return fail("early");
    if (inChord()) {
      const bit = 1 << index;
      if (!(chordMask() & bit)) return fail("wrong");
      if (chord & bit) return;
      tone(index);
      chord |= bit;
      if (chord !== chordMask()) {
        effect = "note";
        return;
      }
      answered = 2;
    } else {
      if (expression() !== index) return fail("wrong");
      tone(index);
      answered++;
    }
    if (answered === count) {
      state = "hit";
      effect = "strike";
      return;
    }
    state = "lead";
    wait = phase === 0 ? .46 : .36;
    effect = "note";
  }

  function down(p: Pt) {
    if (p.y < 651 || p.y > 867) return;
    for (let i = 0; i < slots; i++) if (Math.abs(p.x - keysX[i]) < 91) press(i);
  }

  function best() {
    if (!inChord()) return expression();
    return chord & (1 << notes[0]) ? notes[1] : notes[0];
  }

  function next() {
    if (state !== "beat") return;
    aim.x = keysX[best()];
    return aim;
  }

  function hint() { if (state === "beat") hintFor = .63; }
  function cancel() {
    if (state === "beat" && inChord() && chord) {
      chord = 0;
      state = "lead";
      wait = .45;
    }
  }

  function step(dt: number, earned: boolean) {
    lit = Math.max(0, lit - dt);
    hintFor = Math.max(0, hintFor - dt);
    wait = Math.max(0, wait - dt);
    clock += dt;
    if (state === "recoil" && !wait) {
      wrong = false;
      restart(.12);
    } else if (state === "listen") {
      // Keep the visual score available if playback cannot start. Once audio
      // starts, only its actual end may move the conductor to the next word.
      if (speaking && !begun && clock > 2.05) ended(serial);
      if (!speaking && !wait && sample >= count) {
        state = "lead";
        wait = .65;
        c.setPrompt({ say: "", sub: phase === 1 ? "En orden inverso" : "Tu turno" });
      }
    } else if (state === "lead" && !wait) {
      state = "beat";
      clock = 0;
    } else if (state === "beat" && clock > scoreWindow(earned)) fail("late");
    const signal = effect;
    effect = "wait";
    return signal;
  }

  function instruction() {
    if (state === "recoil") return cause;
    if (state === "listen") return requested || "Listen to the complete phrase";
    if (state === "lead") return "Amber · wait for green";
    if (inChord()) return "Green · play both notes";
    return phase === 1 ? "Green · play the phrase backwards" : "Green · play the next note";
  }

  function paint(g: G, earned: boolean, fit: number) {
    slab(g, 33, 480, 654, 410, phase === 0 ? "#26294b" : phase === 1 ? "#342f51" : "#382949", 18);
    const cue = wrong ? red : state === "beat" ? green : gold;
    line(g, 68, 626, 652, 626, "#111c38", 13);
    line(g, 68, 626, 68 + 584 * (state === "beat" ? Math.max(0, 1 - clock / scoreWindow(earned)) : 1),
      626, cue, 7);
    for (let n = 0; n < count; n++) {
      const x = 360 + (n - (count - 1) * .5) * 83;
      const passed = state === "listen" ? sample > n : answered > n;
      oval(g, x, 571, 17 * fit, 17, passed ? green : "#4e5374");
      ring(g, x, 571, 22, state === "listen" && speaking && sample === n ? gold : "#8e8db9");
    }
    for (let i = 0; i < slots; i++) {
      const x = keysX[i], held = !!(chord & (1 << i)) && inChord();
      const active = (i === pressed && lit) || held || (hintFor && state === "beat" && i === best());
      slab(g, x - 91, 646, 182, 222, "#151f42", 16);
      slab(g, x - 83, 650, 166, 212, active ? pigments[i] : "#4d4f76", 15);
      line(g, x - 60, 663, x + 60, 663, pigments[i], 10);
      const face = cards[i];
      if (face) {
        const width = 150 * Math.max(.63, fit);
        g.drawImage(face, x - width / 2, 682, width, 120);
      }
      if (active) ring(g, x, 749, 60, wrong ? red : green);
      slab(g, x - 53, 822, 106, 16, held ? green : pigments[i], 7);
    }
  }

  return {
    remember: vocabulary.remember, reset, call, started, ended, step, down, next, hint, cancel, instruction, paint,
    arrow: (direction: Dir) => press(dirs.indexOf(direction)),
    position: () => impact, version: () => serial, state: () => state, phrase: () => notes.slice(0, count),
    sample: () => sample, answered: () => answered, chord: () => chord, words: () => words.map((w) => w.es),
  };
}

export function paintDirector(g: G, t: number, phase: number, hit: number, reduced: boolean) {
  for (let i = -3; i <= 3; i++) {
    const x = i * 27, top = -119 + (3 - Math.abs(i)) * 13;
    const drift = reduced ? 0 : Math.sin(t * 6 + i) * 7;
    slab(g, x - 11, top + drift, 22, 153, i % 2 ? "#686787" : "#4b5980", 7);
    line(g, x - 7, top + 7 + drift, x + 7, top + 7 + drift, hit ? gold : "#b1becd", 5);
  }
  slab(g, -102, 20, 204, 64, "#262444", 17);
  oval(g, 0, -17, 42, 44, "#252342");
  oval(g, 0, -20, 27, 33, "#151c35");
  line(g, -19, -19, 19, -19, hit ? gold : phase === 2 ? red : green, 8);
  for (let d = -1; d <= 1; d += 2) {
    line(g, d * 73, 47, d * 126, 36 + Math.sin(t * 4) * (reduced ? 0 : 20), "#a390af", 11);
    ring(g, d * 126, 36, phase === 2 ? 28 : 20, gold);
  }
}
