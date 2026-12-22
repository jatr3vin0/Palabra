import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const albatrosOrders = [
  "Collect the named gun kit, then shoot out both engines",
  "Hold fire, rescue the called parachute and deliver the pilot to the escort",
  "Take the named wing kit, disable both cannons and land on the called deck",
] as const;

const mint = "#adffdf", ember = "#ff8067", gold = "#ffe099", ice = "#c6efff";
const seas = ["#294e68", "#244c5c", "#373552"];
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const sweepPeriod = [4.6, 4.9, 4.35];
const sweepArrival = [2.15, 2.4, 2.02];
const span = [1.07, 1.14, .93];
const wordX = (index: number, t: number) =>
  (index ? 505 : 215) + Math.sin(t * 1.38 + index * .92) * 42;
const deliveryX = (t: number, phase: number) => 360 + Math.sin(t * (1.43 + phase * .15)) * 143;
const deckY = (slot: number, slots: number, phase: number) => phase === 1 || slots === 1 ? 743 : slot ? 785 : 657;
export function albatrosEngineX(index: number, t: number, phase: number) {
  return 360 + Math.sin(t * (1.29 + .19 * phase)) * (77 + 7 * phase) + (index ? 68 : -68);
}
export function albatrosShot(x: number, oldY: number, y: number, gx: number, gy: number) {
  return oldY >= gy && y < gy && Math.abs(x - gx) < 39;
}
export function albatrosGate(t: number, engine: number, phase: number) {
  const start = phase === 2 ? 2.55 : 1.52, period = phase === 2 ? 4.82 : 4.34;
  if (t < start) return false;
  const beat = (t - start + (engine ? period * .51 : 0)) % period;
  return beat < (phase === 2 ? 1.84 : 2.06);
}
export function albatrosSweepGap(t: number, phase: number) {
  return phase === 1 ? 360 + 135 * Math.sin(t * 1.81) : Math.floor(t / sweepPeriod[phase]) % 2 ? 191 : 529;
}
type Cell = { x: number; y: number; vx: number; vy: number; live: boolean };
type Result = "none" | "wrong" | "pilotHit" | "hurt" | "guard" | "loop" | "supply" |
  "rescue" | "engine" | "shielded" | "approach" | "badDeck" | "strike";

export function albatrosSortie(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const plates: (HTMLCanvasElement | undefined)[] = [];
  const cards = new Map<string, HTMLCanvasElement>();
  const player: Pt = { x: 360, y: 801 }, force: Pt = { x: 360, y: 801 }, mark: Pt = { x: 360, y: 801 };
  const shots: Cell[] = Array.from({ length: 39 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, live: false }));
  const flakes: Cell[] = Array.from({ length: 15 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, live: false }));
  const engines = new Uint8Array(2);
  let phase = 0, time = 0, version = 0, slots = 2, named = 0, loops = 0, stock = 0;
  let fire = 0, spin = 0, immunity = 0, pause = 0, align = 0, wrongAlign = 0, lastSweep = -1, flakTime = 0;
  let meetTime = 0, beacon = 0, linedUp = false;
  let firing = true, supply = false, rescued = false, approach = false, nextCall = false, rollFx = false, wingHit = 0;
  let loopsTaken = 0, volleys = 0, blocks = 0, delivered = false, hintFor = 0;
  let touch = false, yaw = 0, prompt = "", fault = "";
  const word = () => words[named].es;
  const engineY = () => 407 + 13 * Math.sin(time * 2.33);
  const dockX = () => deliveryX(time, phase);
  const mouth = () => deckY(named, slots, phase);
  const cycle = () => time % sweepPeriod[phase];
  const sweepY = () => 465 + (cycle() - sweepArrival[phase]) * (438 / span[phase]);
  const eligibleSweep = () => cycle() >= sweepArrival[phase] && cycle() < sweepArrival[phase] + span[phase];
  const available = () => time > (phase === 1 ? 1.62 : .88);
  const parcelY = () => 503 + ((time + .2) % 4.8) * 55;
  const parcelX = (i: number) => slots > 1 ? wordX(i, time) : 360 + Math.sin(time * 1.31) * 62;
  const canShoot = () => phase !== 1 && !approach;

  function picture(w: Word) {
    const prior = cards.get(w.id);
    if (prior || typeof document === "undefined") return prior;
    const card = document.createElement("canvas");
    card.width = 114;
    card.height = 82;
    const g = card.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 57, 41, 60);
    cards.set(w.id, card);
    return card;
  }
  function announce() {
    version++;
    nextCall = true;
    const source = approach ? "Cubierta" : phase === 1 ? "Rescate" : "Equipo";
    prompt = source + "  ·  " + word();
    const en = approach ? "Stay aligned with the named landing deck"
      : phase === 1 ? "Hold fire and rescue the called pilot" : "Fly through the called supply";
    c.setPrompt({ say: word(), es: word(), en });
  }
  function reset(stage: number, order: number) {
    phase = stage;
    const side = order % 2;
    slots = Math.min(2, vocabulary.deal(words, stage + 1 - side));
    named = side % slots;
    for (let i = 0; i < slots; i++) plates[i] = picture(words[i]);
    time = spin = immunity = pause = align = wrongAlign = wingHit = hintFor = yaw = loopsTaken = volleys = blocks = meetTime = beacon = 0;
    loops = 2;
    stock = 0;
    fire = .18;
    flakTime = 1.7;
    lastSweep = -1;
    firing = true;
    delivered = supply = rescued = approach = rollFx = touch = linedUp = false;
    fault = "";
    engines.fill(phase === 1 ? 0 : 3);
    for (let i = 0; i < shots.length; i++) shots[i].live = false;
    for (let i = 0; i < flakes.length; i++) flakes[i].live = false;
    player.x = force.x = 360;
    player.y = force.y = 801;
    announce();
  }
  function called() { const cue = nextCall; nextCall = false; return cue; }
  function signal() { const started = rollFx; rollFx = false; return started; }
  function aim(x: number, y: number) {
    force.x = clamp(x, 55, 665);
    force.y = clamp(y, 478, 854);
  }
  function toggle() {
    if (pause > 0) return;
    firing = !firing;
    if (firing) { align = 0; wrongAlign = 0; beacon = 0; }
  }
  function loop() {
    if (loops < 1 || spin || pause || approach) return;
    loops--;
    loopsTaken++;
    spin = 1.16;
    rollFx = true;
    align = 0;
  }
  function down(p: Pt) {
    if (p.y >= 866) {
      if (p.x < 213) toggle();
      else if (p.x > 232 && p.x < 488) loop();
      return;
    }
    touch = true;
    aim(p.x, p.y - 30);
  }
  function move(p: Pt) { if (touch && p.y < 866) aim(p.x, p.y - 30); }
  function up(p: Pt) { move(p); touch = false; }
  function cancel() { touch = false; aim(player.x, player.y); }

  function arrow(d: Dir) {
    if (d === "left" || d === "right") aim(player.x + (d === "left" ? -41 : 41), player.y);
    else aim(player.x, player.y + (d === "up" ? -41 : 41));
  }
  function emit(pool: Cell[], x: number, y: number, vx: number, vy: number) {
    for (let i = 0; i < pool.length; i++) {
      const s = pool[i];
      if (s.live) continue;
      s.x = x;
      s.y = y;
      s.vx = vx;
      s.vy = vy;
      s.live = true;
      return;
    }
  }
  function markAt(x: number, y: number) { mark.x = x; mark.y = y; }
  function penalty(result: Result, x: number, y: number) {
    markAt(x, y);
    align = wrongAlign = 0;
    if (result === "hurt" && stock > 0) {
      stock--;
      immunity = 1.15;
      return "guard";
    }
    pause = result === "badDeck" ? .58 : .73;
    immunity = 1.33;
    fault = result === "wrong" ? "Wrong signal  ·  Listen again"
      : result === "pilotHit" ? "Parachute hit  ·  Hold fire"
      : result === "badDeck" ? "Wrong deck  ·  Follow the named marker" : "Hit  ·  Watch the warning lane";
    if (result === "wrong" || result === "pilotHit" || result === "badDeck") announce();
    if (result === "pilotHit") {
      firing = false;
      for (let i = 0; i < shots.length; i++) shots[i].live = false;
    }
    aim(360, 822);
    return result;
  }

  function gunfire(dt: number): Result {
    if (fire <= 0 && firing && !spin && !approach) {
      fire = supply ? .17 : .285;
      volleys++;
      if (supply) {
        emit(shots, player.x - 21, player.y - 36, 0, -786);
        emit(shots, player.x + 21, player.y - 36, 0, -786);
      }
      if (!supply || phase === 2) emit(shots, player.x, player.y - 41, 0, -825);
    }
    let signal: Result = "none";
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (!s.live) continue;
      const previous = s.y;
      s.y += s.vy * dt;
      if (s.y < 247) { s.live = false; continue; }
      if (phase === 1 && !rescued && available()) {
        for (let j = 0; j < slots; j++) {
          if (albatrosShot(s.x, previous, s.y, parcelX(j), parcelY())) {
            s.live = false;
            return penalty("pilotHit", parcelX(j), parcelY());
          }
        }
      }
      if (canShoot() && supply) for (let j = 0; j < 2; j++) {
        const x = albatrosEngineX(j, time, phase), y = engineY();
        if (!engines[j] || !albatrosShot(s.x, previous, s.y, x, y)) continue;
        s.live = false;
        markAt(x, y);
        if (!albatrosGate(time, j, phase)) { signal = "shielded"; continue; }
        engines[j]--;
        wingHit = .24;
        signal = "engine";
        if (!engines[0] && !engines[1]) {
          if (!phase) return "strike";
          approach = true;
          immunity = 1.67;
          for (let j = 0; j < flakes.length; j++) flakes[j].live = false;
          c.setPrompt({ say: word(), es: word(), en: "Hold fire and fly into the approach ring" });
          return "approach";
        }
      }
    }
    return signal;
  }

  function hazards(dt: number): Result {
    if (approach) return "none";
    if (flakTime <= 0) {
      flakTime = phase === 1 ? 1.68 : phase === 2 ? 1.84 : 2.22;
      const start = 360 + Math.sin(time * 1.52) * 132;
      const delta = (player.x - start) * .56;
      for (let lane = -1; lane <= 1; lane++)
        emit(flakes, start + lane * 33, 433 + Math.abs(lane) * 9, delta + lane * 78, 323 + phase * 22);
    }
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (!f.live) continue;
      f.x += dt * f.vx;
      f.y += dt * f.vy;
      if (f.y > 924 || f.x < 17 || f.x > 703) { f.live = false; continue; }
      if (Math.abs(f.x - player.x) < 24 && Math.abs(f.y - player.y) < 25) {
        if (spin || immunity) {
          if (spin) blocks++;
          f.live = false;
        } else {
          f.live = false;
          return penalty("hurt", player.x, player.y);
        }
      }
    }
    const seq = Math.floor(time / sweepPeriod[phase]);
    if (eligibleSweep() && seq !== lastSweep && Math.abs(sweepY() - player.y) < 25 &&
      Math.abs(albatrosSweepGap(time, phase) - player.x) > (phase === 2 ? 81 : 101)) {
      lastSweep = seq;
      if (spin || immunity) {
        if (spin) {
          blocks++;
          markAt(player.x, player.y);
          return "loop";
        }
      } else return penalty("hurt", player.x, player.y);
    }
    return "none";
  }

  function step(dt: number, earned: boolean): Result {
    time += dt;
    pause = Math.max(0, pause - dt);
    hintFor = Math.max(0, hintFor - dt);
    immunity = Math.max(0, immunity - dt);
    spin = Math.max(0, spin - dt);
    wingHit = Math.max(0, wingHit - dt);
    flakTime -= dt;
    fire -= dt;
    const vx = +c.held("right") - +c.held("left"), vy = +c.held("down") - +c.held("up");
    if (vx || vy) aim(player.x + vx * dt * 592, player.y + vy * dt * 592);
    const dx = force.x - player.x, dy = force.y - player.y;
    const steer = Math.min(1, dt * (spin ? 690 : 772) / Math.max(1, Math.hypot(dx, dy)));
    player.x += dx * steer;
    player.y += dy * steer;
    yaw += (clamp(dx / 135, -.55, .55) - yaw) * Math.min(1, dt * 9);
    if (pause > 0) return "none";
    if (!supply && !rescued && !approach && available()) {
      for (let i = 0; i < slots; i++) {
        const x = parcelX(i), y = parcelY();
        if (Math.hypot(x - player.x, y - player.y) > 41) continue;
        if (i !== named) return penalty("wrong", x, y);
        if (phase === 1 && firing) return penalty("pilotHit", x, y);
        markAt(x, y);
        if (phase === 1) {
          rescued = true;
          meetTime = time + 1.14;
          stock = earned ? 2 : 1;
          loops = Math.min(3, loops + 1);
          immunity = .85;
          c.setPrompt({ say: word(), es: word(), en: "Deliver the pilot to the moving escort with fire off" });
          return "rescue";
        }
        supply = true;
        stock = earned ? 2 : 1;
        loops = Math.min(3, loops + 1);
        c.setPrompt({ say: word(), es: word(), en: "Line up below the two engines and fire" });
        return "supply";
      }
    }
    if (approach && !linedUp) {
      if (!firing && Math.abs(player.x - dockX()) < 54 && Math.abs(player.y - 842) < 25) beacon += dt;
      else beacon = 0;
      if (beacon >= .53) {
        linedUp = true;
        markAt(player.x, player.y);
        c.setPrompt({ say: word(), es: word(), en: "Stay aligned with the named landing deck" });
        return "approach";
      }
    }
    if ((phase === 1 && rescued && time >= meetTime) || (approach && linedUp)) {
      const centered = Math.abs(player.x - dockX()) < (phase === 1 ? 67 : 54);
      if (!firing && !spin && centered && Math.abs(player.y - mouth()) < (phase === 1 ? 45 : 44)) align += dt;
      else align = 0;
      if (approach && !firing && centered && slots > 1 && Math.abs(player.y - deckY(1 - named, slots, phase)) < 39) wrongAlign += dt;
      else wrongAlign = 0;
      if (wrongAlign > .54) return penalty("badDeck", player.x, player.y);
      if (align >= (phase === 1 ? .73 : 1.12)) {
        delivered = true;
        markAt(player.x, player.y);
        return "strike";
      }
    }
    const hit = gunfire(dt);
    if (hit === "strike" || hit === "pilotHit" || hit === "approach") return hit;
    const incoming = hazards(dt);
    return incoming === "none" ? hit : incoming;
  }

  function guide() {
    if (pause > 0) return;
    let x = 360, y = 755;
    if ((phase === 1 && rescued) || approach) {
      if (firing) toggle();
      x = deliveryX(time + .085, phase);
      y = approach && !linedUp ? 842 : mouth();
    } else if (!supply && !rescued) {
      if (phase === 1 && firing) toggle();
      x = parcelX(named);
      y = Math.min(832, parcelY() + 12);
    } else {
      if (!firing) toggle();
      const engine = engines[0] && (!engines[1] || albatrosGate(time + .36, 0, phase) || !albatrosGate(time + .36, 1, phase)) ? 0 : 1;
      x = albatrosEngineX(engine, time + .33, phase);
      y = 687 + phase * 19;
    }
    if (!approach) {
      const crosses = sweepArrival[phase] + (player.y - 465) / (438 / span[phase]);
      const safeX = albatrosSweepGap(time + .13, phase);
      if (cycle() > crosses - .33 && cycle() < crosses + .09 && Math.abs(player.x - safeX) > 70) {
        if (loops > 0 && !spin) loop();
        else if (!spin) x = safeX;
      }
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (f.live && f.y - player.y > -103 && f.y < player.y + 14 && !spin && !immunity &&
          Math.abs(f.x + f.vx * .15 - x) < 39) {
          if (loops > 0) loop();
          else x = clamp(x + (x > 360 ? -74 : 74), 60, 660);
          break;
        }
      }
    }
    aim(x, y);
  }

  function instruction() {
    if (pause) return fault;
    if (approach) {
      if (firing) return "Hold fire to land";
      return linedUp ? "Hold the named landing marker" : "Follow the green approach ring";
    }
    if (phase === 1 && rescued) return firing ? "Hold fire until the pilot is delivered" : "Match speed with the moving escort";
    if (phase === 1) return firing ? "Hold fire before approaching the parachute" : prompt;
    return supply ? "Fire on the green engine housings" : prompt;
  }
  function hint() { hintFor = 2.5; }

  function paint(g: G, fit: number, reduced: boolean) {
    g.fillStyle = seas[phase];
    g.fillRect(0, 447, 720, 467);
    for (let i = 0; i < 24; i++) {
      const x = (51 + i * 157) % 725, y = 451 + ((i * 72 + (reduced ? 0 : time * (92 + phase * 34))) % 446);
      line(g, x - 23, y + 5, x + 28, y - 4, phase === 2 ? "#ba95e254" : "#a1e9ef49", 3);
    }
    if (!approach && cycle() > sweepArrival[phase] - .89 && cycle() < sweepArrival[phase] + span[phase]) {
      const danger = eligibleSweep(), y = danger ? sweepY() : 468;
      const mid = albatrosSweepGap(time, phase), gap = phase === 2 ? 81 : 101;
      line(g, 0, y, mid - gap, y, danger ? ember : gold, danger ? 15 : 4);
      line(g, mid + gap, y, 720, y, danger ? ember : gold, danger ? 15 : 4);
      if (danger) {
        line(g, 0, y, mid - gap, y, "#fff1c1", 4);
        line(g, mid + gap, y, 720, y, "#fff1c1", 4);
      } else line(g, mid - gap + 6, y, mid + gap - 6, y, mint, 3);
    }
    if (canShoot()) for (let i = 0; i < 2; i++) {
      const x = albatrosEngineX(i, time, phase), y = engineY();
      const vulnerable = supply && albatrosGate(time, i, phase);
      oval(g, x, y, 31 * fit, 21, engines[i] ? "#363650" : "#292436");
      ring(g, x, y, 21 * fit, !engines[i] ? "#695466" : vulnerable ? mint : gold);
      for (let j = 0; j < engines[i]; j++) oval(g, x - 14 * fit + j * 14 * fit, y, 3.8 * fit, 4, gold);
      if (hintFor && vulnerable && engines[i]) line(g, x, y + 23, x, 841, "#9bffe65b", 3);
      if (wingHit) line(g, x - 19 * fit, y - 12, x + 18 * fit, y + 5, "#ffdd9d", 4);
    }
    if (!supply && !rescued && !approach && available()) for (let i = 0; i < slots; i++) {
      const x = parcelX(i), y = parcelY(), alt = plates[i];
      if (phase === 1) {
        oval(g, x, y - 48, 51 * fit, 20, "#fee4a6");
        for (let side = -1; side <= 1; side += 2) line(g, x + side * 38 * fit, y - 44, x + side * 13 * fit, y + 6, ice, 3);
      }
      slab(g, x - 41 * fit, y - 28, 82 * fit, 56, "#304260", 14);
      if (hintFor && i === named) ring(g, x, y, 44 * fit, mint);
      if (alt) g.drawImage(alt, x - 48 * fit, y - 32, 96 * fit, 64);
    }
    if (approach || (phase === 1 && rescued)) {
      const x = dockX();
      const y = phase === 1 ? 752 : 722;
      slab(g, x - 92 * fit, y - 137, 184 * fit, 272, "#24445c", 22);
      slab(g, x - 79 * fit, y - 122, 158 * fit, 244, "#476579", 15);
      for (let side = -1; side <= 1; side += 2) line(g, x + side * 76 * fit, y - 101, x + side * 76 * fit, y + 112, ice, 3);
      if (phase === 1) {
        ring(g, x, mouth(), 38 * fit, firing ? ember : mint);
      } else for (let i = 0; i < slots; i++) {
        const y = deckY(i, slots, phase), card = plates[i];
        oval(g, x, y, 49 * fit, 36, "#25445c");
        ring(g, x, y, 34 * fit, hintFor && i === named ? mint : firing ? ember : gold);
        if (card) g.drawImage(card, x - 42 * fit, y - 26, 84 * fit, 52);
      }
      if (approach && !linedUp) {
        ring(g, x, 842, 28 * fit, firing ? ember : mint);
        if (beacon) line(g, x - 41 * fit, 856, x + (-41 + 82 * Math.min(1, beacon / .53)) * fit, 856, mint, 4);
      }
      if (align > 0) {
        const max = phase === 1 ? .73 : 1.12;
        line(g, x - 57 * fit, y + 145, x + (-57 + 114 * Math.min(1, align / max)) * fit, y + 145, mint, 7);
      }
    }
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (s.live) line(g, s.x, s.y, s.x, s.y + 17, supply ? mint : gold, supply ? 6 : 4);
    }
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (f.live) {
        oval(g, f.x, f.y, 10 * fit, 10, ember);
        oval(g, f.x, f.y, 4.2 * fit, 4.5, gold);
      }
    }
    g.save();
    g.translate(player.x, player.y);
    g.scale(fit * (spin && !reduced ? .48 + .52 * Math.abs(Math.cos(spin * 8)) : 1), 1);
    g.rotate(yaw * .44);
    drawPlane(g, rescued ? "#edc48d" : supply ? "#84edba" : "#81bdd2", time, reduced);
    if (spin || stock) ring(g, 0, 0, spin ? 46 : 35, mint);
    g.restore();
    slab(g, 31, 869, 178, 38, "#0b223cce", 9);
    slab(g, 252, 869, 216, 38, "#0b223cce", 9);
    controlText(g, firing ? "Hold fire" : "Fire", 120, fit, firing ? gold : mint);
    controlText(g, approach ? "Approach" : loops === 3 ? "Loop ×3" : loops === 2 ? "Loop ×2" : loops === 1 ? "Loop ×1" : "No loops", 360, fit, mint);
  }

  return { reset, called, signal, toggle, loop, down, move, up, cancel, arrow, guide, hint, step, paint, instruction,
    remember: vocabulary.remember, word, position: () => player, impact: () => mark, version: () => version,
    time: () => time, loops: () => loops, loopsTaken: () => loopsTaken, roll: () => spin, firing: () => firing,
    supply: () => supply, rescued: () => rescued, approach: () => approach, delivered: () => delivered,
    align: () => align, linedUp: () => linedUp, dockX, deckY: mouth, wrongY: () => deckY(1 - named, slots, phase),
    hp: () => engines[0] + engines[1], firstHP: () => engines[0], secondHP: () => engines[1], armed: () => stock,
    volleys: () => volleys, blocks: () => blocks, fault: () => fault, named: () => named, parcelX, parcelY };
}

function controlText(g: G, text: string, x: number, fit: number, fill: string) {
  g.save();
  g.translate(x, 887);
  g.scale(fit, 1);
  g.font = fit < .74 ? "800 31px system-ui" : "800 22px system-ui";
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillStyle = fill;
  g.fillText(text, 0, 0);
  g.restore();
}
function drawPlane(g: G, main: string, time: number, reduced: boolean) {
  for (let i = -1; i <= 1; i += 2) {
    g.save();
    g.scale(i, 1);
    g.fillStyle = main;
    g.beginPath();
    g.moveTo(8, -24);
    g.lineTo(66, -4);
    g.lineTo(59, 19);
    g.lineTo(8, 11);
    g.closePath();
    g.fill();
    line(g, 22, -16, 57, -5, "#e2eacc", 4);
    slab(g, 25, -22, 19, 48, "#293d5a", 9);
    line(g, 35, 23, 35, 35 + (reduced ? 3 : 8 * Math.abs(Math.sin(time * 22))), gold, 5);
    g.restore();
  }
  slab(g, -24, 24, 48, 14, main, 6);
  oval(g, 0, -1, 16, 42, main);
  oval(g, 0, -13, 9, 19, "#274769");
  line(g, 0, -39, 0, -24, ice, 5);
}

export function paintAlbatros(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const bank = reduced ? 0 : .16 * Math.sin(time * (2.88 + phase * .71));
  const main = phase === 2 ? "#695883" : "#606d86";
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.rotate(side * bank);
    g.fillStyle = main;
    g.beginPath();
    g.moveTo(16, -44);
    g.lineTo(81, -37);
    g.quadraticCurveTo(111, -21, 168, 35);
    g.lineTo(156, 65);
    g.lineTo(77, 35);
    g.lineTo(21, 51);
    g.closePath();
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = hit > .1 ? "#ffe5bf" : "#a6a0c8";
    g.stroke();
    slab(g, 53, -42, 28, 91, "#283952", 13);
    line(g, 62, -34, 62, 32, ice, 5);
    line(g, 85, -13, 143, 43, "#437d95", 7);
    g.restore();
  }
  oval(g, 0, 0, 34, 70, "#57536f");
  oval(g, 0, -37, 16, 19, phase === 2 ? gold : ice);
  slab(g, -46, 51, 92, 17, main, 6);
  line(g, 0, 63, 0, 85, gold, 8);
}
