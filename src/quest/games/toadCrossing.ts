import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, runner, slab, type G } from "./field";

export const toadOrders = [
  "Charge a jump and land on the named stone",
  "Cross the spring stones, then jump clear of the tongue",
  "Save the named stone and land on the moving throat when it opens",
] as const;

const shelves = [[852, 711, 566], [852, 746, 609, 487], [852, 736, 616, 483]];
const air = .69;
const amber = "#ffe19b", mint = "#a4ffdd", red = "#ff8669";
function clamp(x: number, low: number, high: number) { return Math.max(low, Math.min(high, x)); }

export function toadStone(phase: number, row: number, lane: number, t: number) {
  if (!row) return 360;
  if (row === 3) return 360 + (phase === 2 ? 113 : 72) * Math.sin(t * (phase === 2 ? 1.52 : 1.03));
  const base = lane ? 518 : 202;
  return base + (37 + phase * 13 + row * 9) * Math.sin(t * (lane ? 1.32 : -1.19) + row * 1.65 + lane);
}
export function toadMouth(time: number) { return time % 3.5 < 2.25; }
export function toadTongue(time: number) {
  const beat = time % 4.1;
  if (beat < 1.92) return 0;
  return beat < 2.92 ? 1 : 2;
}
function tongueX(time: number) {
  return 110 + 500 * clamp((time % 4.1 - 2.92) / 1.18, 0, 1);
}

export function toadCrossing(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const faces: (HTMLCanvasElement | undefined)[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const player: Pt = { x: 360, y: 852 }, splash: Pt = { x: 360, y: 852 };
  let phase = 0, row = 0, lane = 0, requested = 0, slots = 2, time = 0, stable = 0, revision = 0;
  let cooldown = .3, charging = false, call = false, checkpoint = 0, landingLane = 0;
  let target = 360, power = 76, launchX = 360, launchY = 852, flight = 0, reach = 0, gust = 0, wind = 0;
  let prompt = "", fault = "", launched = false, wet = 0, hintFor = 0;
  const word = () => words[requested].es;
  const rowY = (r: number) => shelves[phase][r];
  const goal = () => shelves[phase].length - 1;
  const limit = () => phase === 2 ? 2.72 : 3.27;
  const spring = () => phase === 1 && row === 1 && lane === 0 ? 24 : 0;
  const span = () => power + spring();
  const need = () => rowY(row) - rowY(row + 1);
  const foot = () => toadStone(phase, row, lane, time);
  const windAt = (at: number) => (phase ? 43 + phase * 12 : 20) * Math.sin(at * 1.32 + row * .87);
  const width = (n: number, earned: boolean) => n === 3 ? earned ? 58 : 48 : earned ? 70 : 60;
  const tolerance = (earned: boolean) => earned ? 29 : 24;

  function sprite(w: Word) {
    const saved = art.get(w.id);
    if (saved || typeof document === "undefined") return saved;
    const card = document.createElement("canvas");
    card.width = 124;
    card.height = 78;
    const g = card.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 62, 37, 52);
    art.set(w.id, card);
    return card;
  }

  function hear() {
    revision++;
    call = true;
    const name = word();
    prompt = "Piedra   ·   " + name;
    c.setPrompt({ say: name, es: name, en: "Land on the stone named in Spanish" });
  }

  function rest() {
    row = checkpoint;
    lane = landingLane;
    stable = flight = 0;
    charging = launched = false;
    cooldown = .44;
    player.x = target = foot();
    player.y = rowY(row);
    power = 76;
  }

  function reset(stage: number, index: number) {
    phase = stage;
    time = checkpoint = landingLane = wet = 0;
    fault = "";
    slots = Math.min(2, vocabulary.deal(words, Math.floor((index - 1) / 2)));
    requested = index % slots;
    for (let i = 0; i < slots; i++) faces[i] = sprite(words[i]);
    rest();
    hear();
  }

  function called() {
    if (!call) return false;
    call = false;
    return true;
  }

  function down(p: Pt) {
    if (wet || flight || cooldown || row >= goal()) return;
    charging = true;
    power = 58;
    target = clamp(p.x, 28, 692);
  }

  function move(p: Pt) { if (charging) target = clamp(p.x, 28, 692); }
  function launch() {
    if (wet || flight || cooldown || row >= goal()) return;
    charging = false;
    launchX = player.x;
    launchY = player.y;
    reach = span();
    gust = wind;
    flight = .0001;
    launched = true;
  }
  function up(p: Pt) {
    if (!charging) return;
    move(p);
    launch();
  }
  function cancel() {
    charging = false;
    power = 76;
  }
  function arrow(dir: Dir) {
    if (flight || wet || cooldown) return;
    if (dir === "left" || dir === "right")
      target = clamp(target + (dir === "left" ? -35 : 35), 28, 692);
    else power = clamp(power + (dir === "up" ? 16 : -16), 55, 239);
  }

  function risk(r: number, x: number, at: number) {
    return (phase === 1 && r >= 2 && toadTongue(at) === 2 && Math.abs(tongueX(at) - x) < 77) ||
      (phase === 2 && r === goal() && !toadMouth(at));
  }

  function next() {
    if (wet || flight || cooldown || row >= goal()) return;
    const nextRow = row + 1, lead = time + air;
    let wanted = nextRow === 2 ? requested : lane;
    if (phase === 1 && nextRow === 1) wanted = 0;
    if (nextRow === 3) wanted = 0;
    const spot = toadStone(phase, nextRow, wanted, lead);
    if (risk(nextRow, spot, lead) || risk(nextRow, spot, lead + .10)) {
      if (charging) cancel();
      return;
    }
    if (!charging) down({ x: spot - wind, y: 744 });
    else {
      target = spot - wind;
      if (span() >= need() - 8) launch();
    }
  }

  function lose(reason: string, again: boolean) {
    splash.x = player.x;
    splash.y = player.y;
    wet = .72;
    charging = false;
    flight = 0;
    fault = reason;
    if (again) hear();
    return again ? "wrong" : "splash";
  }

  function step(dt: number, earned: boolean) {
    time += dt;
    cooldown = Math.max(0, cooldown - dt);
    hintFor = Math.max(0, hintFor - dt);
    if (wet) {
      wet = Math.max(0, wet - dt);
      if (!wet) rest();
      return "wait";
    }
    if (!flight) {
      wind = windAt(time);
      player.x = foot();
      if (charging) power = Math.min(242, power + dt * 154);
      if (row && row !== checkpoint) {
        stable += dt;
        if (stable >= limit()) return lose("Stone sank · jump when it starts cracking", false);
      }
      return "wait";
    }
    flight = Math.min(1, flight + dt / air);
    player.x = launchX + (target - launchX) * flight + gust * flight * flight;
    player.y = launchY - reach * flight;
    if (flight < 1) return "wait";
    flight = 0;
    const nextRow = row + 1, landing = toadStone(phase, nextRow, 0, time);
    const otherX = toadStone(phase, nextRow, 1, time);
    const far = nextRow === 3 || Math.abs(landing - player.x) <= Math.abs(otherX - player.x) ? 0 : 1;
    const anchor = far ? otherX : landing;
    if (Math.abs(player.y - rowY(nextRow)) > tolerance(earned) || Math.abs(anchor - player.x) > width(nextRow, earned))
      return lose("Missed the stone · match the height and lead the drift", false);
    if (risk(nextRow, player.x, time))
      return lose(phase === 1 ? "The tongue swept the ledge" : "The throat closed before the landing", false);
    if (nextRow === 2 && far !== requested) return lose("Wrong stone · hear the same word", true);
    row = nextRow;
    lane = far;
    stable = 0;
    power = 76;
    player.x = target = anchor;
    player.y = rowY(row);
    cooldown = .17;
    if (row === 2) {
      checkpoint = row;
      landingLane = lane;
    }
    if (row === goal()) return "strike";
    return row === 2 ? "anchor" : "land";
  }

  function hint() { hintFor = 1.6; }

  function instruction() {
    if (wet) return fault;
    if (row >= goal()) return "Safe landing";
    if (phase === 2 && row === 2 && !toadMouth(time)) return "Throat closed · wait for the green opening";
    if (row === 1 && stable > limit() - .8) return "Jump now · the stone is cracking";
    if (row === 1 && phase === 1 && toadTongue(time)) return "Watch the tongue before you release";
    return row < 2 ? prompt : "Launch from the saved stone";
  }

  function paint(g: G, earned: boolean, reduced: boolean, fit: number) {
    slab(g, 33, 447, 654, 450, phase ? "#11374e" : "#143b4a", 19);
    for (let i = 0; i < 31; i++) {
      const dx = 45 + (i * 147 + (reduced ? 0 : time * (21 + i % 4 * 7))) % 590, dy = 478 + i * 29 % 404;
      line(g, dx, dy, dx + 17 + i % 4 * 7, dy - 2, "#82e0e135", 3);
    }
    slab(g, 57, rowY(0) - 19, 606, 43, "#478077", 16);
    for (let r = 1; r <= goal(); r++) {
      for (let j = 0; j < (r === 3 ? 1 : 2); j++) {
        const x = toadStone(phase, r, j, time), y = rowY(r);
        const crash = row === r && lane === j && row !== checkpoint && stable > limit() - .8;
        const closed = phase === 2 && r === 3 && !toadMouth(time);
        const glow = r === checkpoint && j === landingLane;
        slab(g, x - 67, y - 17, 134, 43, crash || closed ? "#6c4566" : "#344c69", 16);
        slab(g, x - 61, y - 20, 122, 30, glow ? "#458f8b" : closed ? "#8b506a" : "#637d86", 12);
        line(g, x - 46, y - 14, x + 44, y - 14, crash || closed ? red : glow ? mint : "#9dc9b4", 5);
        if (crash || closed) line(g, x - 23, y + 2, x + 20, y - 15, "#ffd4a5", 4);
        if (phase === 1 && r === 1 && j === 0) {
          oval(g, x, y - 5, 24 * fit, 13, "#70df8f");
          line(g, x - 18 * fit, y + 1, x + 18 * fit, y - 11, mint, 5);
        }
        if (r === 2) {
          const face = faces[j];
          if (face) {
            const w = 126 * Math.max(.75, fit);
            g.drawImage(face, x - w / 2, y - 47, w, 83);
          }
        }
        if (hintFor && r === row + 1 && (r !== 2 || j === requested))
          ring(g, x, y, 59, amber);
        if (phase === 2 && r === 3 && !closed) ring(g, x, y - 14, 37, mint);
      }
    }
    if (phase === 1 && toadTongue(time)) {
      const hot = toadTongue(time) === 2;
      const x = hot ? tongueX(time) : 110;
      line(g, x, 460, x, 632, hot ? "#f9849c" : "#ffde918c", hot ? 23 : 4);
      if (hot) oval(g, x, 619, 36, 24, "#ff968e");
      else line(g, 110, 620, 610, 620, "#ffbe7e59", 5);
    }
    if (!wet && !flight && row < goal()) {
      const px = player.x, py = player.y;
      for (let n = 1; n <= 8; n++) {
        const q = n / 8;
        oval(g, px + (target - px) * q + wind * q * q, py - span() * q - 45 * Math.sin(Math.PI * q),
          5 * fit, 4, "#fff1b7b8");
      }
      ring(g, target + wind, py - span(), 22, Math.abs(span() - need()) <= tolerance(earned) ? mint : amber);
      const base = 67, scale = 584 / 255;
      slab(g, base, 877, 584, 11, "#233954", 5);
      slab(g, base, 877, span() * scale, 11, mint, 5);
      line(g, base + (need() - tolerance(earned)) * scale, 875, base + (need() + tolerance(earned)) * scale,
        875, amber, 6);
    }
    if (!wet) {
      const y = player.y - 45 * Math.sin(Math.PI * flight);
      oval(g, player.x, player.y + 4, 17 * fit, 8, "#19294354");
      runner(g, player.x, y, reduced ? 0 : time);
    }
  }

  return {
    remember: vocabulary.remember, reset, called, word, version: () => revision, down, move, up, arrow, launch,
    cancel, next, step, hint, instruction, paint, position: () => player, splash: () => splash,
    row: () => row, time: () => time, checkpoint: () => checkpoint, requested: () => requested,
    wind: () => wind, charge: span, aiming: () => target, motion: () => flight, charging: () => charging,
    launched: () => { const pending = launched; launched = false; return pending; },
  };
}

export function paintToad(g: G, t: number, phase: number, hit: number, reduced: boolean) {
  const pulse = reduced ? 0 : 7 * Math.sin(t * (2 + phase * .7));
  oval(g, 0, 36, 136, 78 + pulse, "#2a4f58");
  oval(g, 0, 11, 110, 70, "#448468");
  for (let i = -1; i <= 1; i += 2) {
    oval(g, i * 68, -43, 33, 35, "#6f9d71");
    oval(g, i * 69, -47, 18, 17, "#d6edb4");
    oval(g, i * 67, -47, 6, 13, "#252842");
    oval(g, i * 114, 61, 40, 25, "#507e6b");
    line(g, i * 95, 66, i * 125, 68, "#b1d292", 7);
  }
  oval(g, 0, 46, 78, phase === 2 ? 27 + pulse : 16, hit ? amber : "#56394b");
  if (phase >= 1) line(g, -28, 49, 28, 49, "#ef8da7", 9);
}
