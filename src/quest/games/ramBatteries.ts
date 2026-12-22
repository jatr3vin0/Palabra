import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { line, oval, ring, slab, type G } from "./field";
import { arenaWords } from "./arenaWords";

const rails = [801, 886, 801];
const bays = [129, 360, 591];
const magazine = [3, 4, 5];
const boltSpeed = 1220;
const ice = "#a3fff1", copper = "#ffcf86", ember = "#ff8c72", slate = "#132439";

export const ramOrders = [
  "Repair the called bunker and hit the Ram’s moving barrel",
  "Break the escort’s shield, then shoot its exposed engine",
  "Disable both emitters and hit the core while its shutter is open",
] as const;

export function ramShutterOpen(time: number) {
  return time % 2.8 < 1.66;
}

export function ramBatteryX(phase: number, stage: number, order: number, time: number) {
  if (phase === 0) return (order % 2 ? 468 : 252) + 49 * Math.sin(time * 1.37 + order);
  if (phase === 1) {
    if (!stage) return 360 + 163 * Math.sin(time * 1.26 + order);
    return 360 + 111 * Math.sin(time * .78 + order);
  }
  if (stage < 2) return (stage === order % 2 ? 501 : 219) + 49 * Math.sin(time * 1.1 + stage);
  return 360 + 82 * Math.sin(time * 1.53 + order);
}

export function ramBatteries(c: GameCtx) {
  const vocabulary = arenaWords(c);
  const words: Word[] = [], cards: (HTMLCanvasElement | undefined)[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const target: Pt = { x: 360, y: 560 }, aim: Pt = { x: 360, y: rails[0] };
  const shot = { x: 0, y: 0, live: false };
  let phase = 0, order = 0, bunker = 0, slots = 3, cleared = 0, ammo = 0;
  let repaired = false, departed = false, call = true, revision = 0, request = false;
  let quiet = 0, held = 0, selected = -1, shorted = -1, still = 0, cooldown = 0;
  let prompt = "";
  function face(word: Word) {
    if (typeof document === "undefined") return;
    const cached = art.get(word.id);
    if (cached) return cached;
    const canvas = document.createElement("canvas");
    canvas.width = 104;
    canvas.height = 70;
    const g = canvas.getContext("2d");
    if (!g) return;
    c.item(g, word, word.emoji ? "w2p" : "w2e", 52, 34, 46);
    art.set(word.id, canvas);
    return canvas;
  }
  function word() { return words[bunker].es; }
  const floor = () => rails[phase];
  function reset(stage: number, index: number) {
    phase = stage;
    order = index;
    slots = vocabulary.deal(words, index);
    bunker = index % slots;
    for (let i = 0; i < slots; i++) cards[i] = face(words[i]);
    const requestedWord = word();
    prompt = "Repara   ·   " + requestedWord;
    c.setPrompt({ say: requestedWord, es: requestedWord, en: "Park under the named bunker to reload" });
    cleared = ammo = held = still = cooldown = 0;
    selected = shorted = -1;
    repaired = departed = request = shot.live = false;
    quiet = 1.25;
    call = true;
    revision++;
  }
  function lock(time: number) { return phase === 2 && cleared === 2 && !ramShutterOpen(time); }
  function weakPoint(time: number) {
    target.x = ramBatteryX(phase, cleared, order, time);
    target.y = phase === 0 ? 556 : phase === 1 ? cleared ? 529 : 617 : cleared === 2 ? 522 : 604;
    return target;
  }
  function next(time: number, x: number) {
    aim.y = floor();
    if (!ammo && !shot.live) {
      aim.x = bays[bunker];
    } else if (!departed) {
      const lead = ramBatteryX(phase, cleared, order, time + .52);
      aim.x = Math.abs(lead - bays[bunker]) > 65 ? lead :
        x < 360 ? Math.min(625, bays[bunker] + 80) : Math.max(95, bays[bunker] - 80);
    } else {
      weakPoint(time);
      aim.x = ramBatteryX(phase, cleared, order, time + (floor() - target.y) / boltSpeed + .16);
    }
    return aim;
  }
  function called() {
    if (!call) return false;
    call = false;
    return true;
  }
  function listen(order: number) {
    if (order === revision) quiet = 0;
  }
  function step(dt: number, x: number, y: number, tx: number, time: number, wide: boolean) {
    cooldown = Math.max(0, cooldown - dt);
    const settled = Math.abs(x - tx) < 19;
    still = settled ? still + dt : 0;
    weakPoint(time);
    if (shot.live) {
      const previous = shot.y;
      shot.y -= boltSpeed * dt;
      if (previous >= target.y && shot.y <= target.y) {
        shot.live = false;
        if (Math.abs(shot.x - target.x) > (wide ? 49 : 34) || lock(time)) return "ricochet";
        if (cleared >= phase) return "strike";
        cleared++;
        cooldown = .31;
        return "break";
      }
      return "wait";
    }
    if (ammo) {
      if (Math.abs(x - bays[bunker]) > 52) departed = true;
      if (departed && settled && !cooldown && still > (request ? .085 : .185)) {
        shot.x = x;
        shot.y = y - 16;
        shot.live = true;
        request = false;
        cooldown = .48;
        ammo--;
        return "fire";
      }
      return "wait";
    }
    if (time < quiet || !settled) return "wait";
    let slot = -1;
    for (let i = 0; i < slots; i++) if (Math.abs(x - bays[i]) < 48) slot = i;
    if (slot !== selected) {
      selected = slot;
      held = 0;
    }
    if (slot !== shorted) shorted = -1;
    if (slot < 0 || slot === shorted) return "wait";
    held += dt;
    if (held < .57) return "wait";
    held = 0;
    if (slot !== bunker) {
      shorted = slot;
      revision++;
      quiet = time + 1.05;
      call = true;
      return "wrong";
    }
    repaired = true;
    departed = request = false;
    ammo = magazine[phase];
    return "armed";
  }
  function paint(g: G, time: number, x: number, reduced: boolean, wide: boolean) {
    const railY = floor(), coverY = phase === 1 ? 811 : 867;
    for (let i = 0; i < slots; i++) {
      const bx = bays[i];
      const lit = i === bunker && repaired;
      slab(g, bx - 70, coverY - 36, 140, 61, slate, 13);
      slab(g, bx - 66, coverY - 27, 132, 51, lit ? "#2d6a72" : "#3d4265", 10);
      line(g, bx - 54, coverY - 28, bx + 54, coverY - 28, lit ? ice : shorted === i ? ember : copper, 6);
      const card = cards[i];
      if (card) g.drawImage(card, bx - 52, coverY - 37);
      if (held && selected === i)
        ring(g, bx, railY + 17, 58, i === bunker ? ice : ember, Math.min(1, held / .57));
    }
    const p = weakPoint(time), barrier = lock(time);
    const stripe = barrier ? ember : ice;
    slab(g, p.x - 60, p.y - 27, 120, 54, "#192138", 11);
    if (phase === 2 && cleared === 2) {
      const gap = barrier ? 11 : 30;
      slab(g, p.x - 53, p.y - 18, 52 - gap, 37, "#91486a", 6);
      slab(g, p.x + gap, p.y - 18, 52 - gap, 37, "#91486a", 6);
    }
    oval(g, p.x, p.y, phase && cleared < phase ? 19 : 24, 17, barrier ? ember : copper);
    ring(g, p.x, p.y, 37 + (reduced ? 0 : 3 * Math.sin(time * 6)), stripe);
    line(g, p.x, p.y + 32, p.x, 773, barrier ? "#ff94745c" : "#93ffd95e", 3);
    if (shot.live) {
      line(g, shot.x, shot.y + 44, shot.x, shot.y, "#88def6a5", wide ? 24 : 14);
      line(g, shot.x, shot.y + 27, shot.x, shot.y, "#effeff", wide ? 11 : 7);
    }
    line(g, 61, railY + 12, 659, railY + 12, "#85f4fb4a", 3);
    for (let i = 0; i < ammo; i++)
      slab(g, x - (ammo - 1) * 9 + i * 18 - 6, railY - 50, 12, 10, ice, 4);
  }
  function instruction(time: number) {
    if (!ammo && !shot.live) return prompt;
    if (!departed) return "Leave the bunker with the charged magazine";
    return lock(time) ? "The core shutter is closed" : "Stop under the moving weak point to fire";
  }
  return {
    remember: vocabulary.remember, reset, next, floor, called, word, listen, step, paint, instruction, weakPoint,
    charge: () => { request = true; },
    version: () => revision, ammo: () => ammo, stage: () => cleared,
    shot: () => shot.live, shutter: lock,
  };
}
