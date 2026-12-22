import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { clamp } from "../draw";
import { pictogramReady } from "../pictos";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";

export const owlOrders = [
  "Juggle the bell, catch the named cargo and shoot the owl's faceplates",
  "Catch a bell to arm two bombs, then break the floor baffles",
  "Catch the named bell to stun both wings and ring the extraction bell",
] as const;

const top = 246, rear = 852, front = 421, bombOffset = 232;
const ice = "#a6fbff", gold = "#ffe296", peach = "#ff8db4";
const colors = ["#cfb5ff", "#8effdd", "#ffc17e"];
const axes = [-1, 1] as const;
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
type Shot = Pt & { live: boolean; dx: number; dy: number };
type Ship = Pt & { tx: number; ty: number };
type Result = "none" | "wrong" | "hurt" | "catch" | "bomb" | "break" | "stun" | "strike" | "relay";

function label(g: G, title: string, x: number, y: number, size: number, ink = ice, width = 670) {
  g.fillStyle = ink;
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(title, x, y, width);
}

export function owlBelfry(c: GameCtx) {
  const words = arenaWords(c), deck: Word[] = [];
  const pilots: Ship[] = [{ x: 360, y: 768, tx: 360, ty: 768 }, { x: 570, y: 765, tx: 570, ty: 765 }];
  const bird = { x: 360, y: 318 }, bell = { x: 360, y: 285 }, exit = { x: 360, y: 469 }, mark = { x: 360, y: 310 };
  const bombAt = { x: 0, y: 0 };
  const masks = [{ x: 248, y: 335 }, { x: 472, y: 335 }];
  const baffles = [{ x: 156, y: 365 }, { x: 564, y: 397 }];
  const wing = new Uint8Array(2), floor = new Uint8Array(2);
  const balls = Array.from({ length: 42 }, (): Shot => ({ x: 0, y: 0, live: false, dx: 0, dy: 0 }));
  const shots = Array.from({ length: 32 }, (): Shot => ({ x: 0, y: 0, live: false, dx: 0, dy: 0 }));
  const cards = new Map<string, HTMLCanvasElement>();
  const fingers = new Map<number, number>();
  const keys = new Set<string>();
  let phase = 0, time = 0, nextBell = 0, nextVolley = 0, fire = 0, vent = 0, timer = 0, cooldown = 0;
  let duo = false, version = 0, slot = 0, distractor = 0, answer = 0, owner = 0, pendingColor = false;
  let pendingWord = false, heard = false, shown = false, announced = 0, colorTime = 0, colorHeard = false;
  let bellLive = false, cloud = false, ringing = false, flips = 0, color = 0, caught = 0;
  let vx = 0, vy = 0, charge = 0, stun = 0, shield = 0, immune = 0, hintFor = 0, impactTime = 0, missed = 0;
  let launched = 0, strikes = 0, dropped = 0, relayed = 0, landings = 0, cue = false;
  let decoyX = 0, sprung = 0;
  let pending: Result = "none";
  const word = () => deck[slot].es;
  const orderReady = () => heard || time - announced >= 1.45;
  const ownerReady = () => !duo || colorHeard && time - colorTime >= .36 || time - colorTime >= 1.13;
  const matching = () => color === answer;

  function picture(w: Word) {
    const cached = cards.get(w.id);
    if (cached || typeof document === "undefined" || !pictogramReady(w.emoji)) return cached;
    const canvas = document.createElement("canvas");
    canvas.width = 166; canvas.height = 123;
    const g = canvas.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 83, 58, 65);
    cards.set(w.id, canvas);
    return canvas;
  }
  function announce() {
    version++;
    heard = shown = false;
    pendingWord = true; announced = time;
    c.setPrompt({ say: word(), en: "Juggle and catch the bell named in Spanish" });
  }
  function team(who: number) {
    owner = who;
    colorTime = time; colorHeard = false;
    pendingColor = duo;
  }
  function aim(index: number, x: number, y: number) {
    const p = pilots[index];
    p.tx = clamp(x, 35, 685); p.ty = clamp(y, front, rear);
  }
  function stop() {
    for (const p of pilots) { p.tx = p.x; p.ty = p.y; }
    fingers.clear(); keys.clear();
  }
  function reset(stage: number, index: number, earned: boolean, cooperative: boolean) {
    stop();
    phase = stage;
    duo = cooperative;
    const attempt = index - phase, n = words.deal(deck, 1 + attempt % 2);
    slot = (attempt + phase) % n; distractor = (slot + 1) % n;
    answer = (attempt + phase + 1) % 2;
    if (duo) { pilots[0].x = 152; pilots[1].x = 565; }
    else pilots[0].x = 360;
    for (const p of pilots) { p.y = 769; aim(p === pilots[0] ? 0 : 1, p.x, p.y); }
    time = fire = vent = timer = cooldown = flips = caught = stun = charge = hintFor = impactTime = missed = 0;
    launched = strikes = dropped = relayed = landings = decoyX = sprung = 0;
    nextBell = .44; nextVolley = 2.8; immune = 2.1;
    cloud = bellLive = ringing = cue = pendingColor = false;
    owner = duo ? index % 2 : 0;
    if (stage === 0) shield = earned ? 2 : 1;
    wing.fill(stage === 0 ? 1 : stage === 2 ? 2 : 0);
    floor.fill(stage === 1 ? 1 : 0);
    for (const a of balls) a.live = false;
    for (const a of shots) a.live = false;
    picture(deck[slot]); picture(deck[distractor]);
    pending = "none";
    announce();
  }
  function participants(duoMode: boolean) {
    duo = duoMode;
    stop();
    if (duo) aim(1, 573, 767);
    else owner = 0;
    if (cloud || bellLive) team(owner);
  }
  function flight() {
    const carrier = pilots[owner];
    bell.x = clamp(carrier.x + (carrier.x < 360 ? 95 : -95) + Math.sin(time * .98) * 59, 86, 634);
    bell.y = top + 30;
    color = 1 - answer;
    vx = (carrier.x > bell.x ? 1 : -1) * 22;
    vy = 104;
    cloud = true; bellLive = false; flips = 0;
    decoyX = phase === 1 ? 0 : bell.x < 352 ? 599 : 121;
    team(owner);
  }
  function flip(who: number, pass = false) {
    if (!bellLive || ringing || vent > 0 || !orderReady() || Math.abs(pilots[who].x - bell.x) > 108 ||
      bell.y > pilots[who].y + 27) return;
    color = 1 - color; flips++;
    vy = -204; bell.y = Math.max(top + 38, bell.y);
    vent = .37;
    if (duo && pass && who !== owner) {
      team(who);
      vx = (who ? 1 : -1) * 139;
      relayed++;
      mark.x = bell.x; mark.y = bell.y;
      pending = "relay";
    }
    for (const shot of balls) if (shot.live && dist(shot, bell) < 88) {
      shot.live = false; strikes++;
    }
    c.fx.burst(bell.x, bell.y, gold, 25);
    c.sfx("flip");
  }
  function bomb(who = 0) {
    if (!charge || cooldown > 0 || timer > 0) return;
    const p = pilots[who];
    charge--;
    bombAt.x = p.x; bombAt.y = p.y - bombOffset;
    timer = .39; cooldown = .57;
    dropped++;
    c.sfx("jump");
  }
  function shellDone() { return !wing[0] && !wing[1]; }
  function floorDone() { return !floor[0] && !floor[1]; }
  function needBell() {
    if (phase === 0) return !caught;
    if (phase === 1) return !floorDone() && !charge && !timer;
    return !shellDone() && stun <= 0;
  }
  function spawn(pool: Shot[], x: number, y: number, dx: number, dy: number) {
    for (const shot of pool) if (!shot.live) {
      shot.live = true; shot.x = x; shot.y = y; shot.dx = dx; shot.dy = dy;
      return;
    }
  }
  function punish(p: Pt, wrong: boolean): Result {
    mark.x = p.x; mark.y = p.y;
    immune = 2.47;
    if (wrong) {
      cloud = bellLive = false;
      decoyX = 0;
      shield = 0;
      nextBell = time + 1.0;
      announce();
      for (let j = -1; j <= 1; j++) spawn(balls, p.x + j * 35, p.y - 77, 47 * j, 161);
      return "wrong";
    }
    if (shield) {
      shield--;
      c.fx.burst(p.x, p.y, ice, 32);
      c.sfx("flip");
      return "none";
    }
    return "hurt";
  }
  function catchBell(p: Pt): Result {
    cloud = bellLive = false;
    caught++; landings++;
    mark.x = p.x; mark.y = p.y;
    immune = Math.max(immune, 1.66);
    shield = Math.min(3, shield + 1);
    c.setPrompt({ say: word(), es: word(), en: owlOrders[phase] });
    if (phase === 1) charge = 2;
    if (phase === 2) {
      stun = 4.53;
      for (const a of balls) if (a.live && dist(a, p) < 192) a.live = false;
    }
    return phase === 2 ? "stun" : "catch";
  }
  function beginExtraction() {
    ringing = bellLive = true; cloud = false;
    color = answer;
    bell.x = clamp(bird.x, 87, 633); bell.y = 344;
    vx = bell.x > 360 ? -24 : 24; vy = 105;
    team(owner);
  }
  function groundStrike(): Result {
    mark.x = bombAt.x; mark.y = bombAt.y;
    impactTime = .65;
    let hit = false;
    for (let i = 0; i < 2; i++) {
      if (floor[i] && dist(bombAt, baffles[i]) < 103) { floor[i] = 0; hit = true; }
    }
    for (const shot of balls) if (shot.live && dist(shot, bombAt) < 106) shot.live = false;
    if (!hit && phase === 1) nextBell = time + .45;
    return hit ? "break" : "bomb";
  }
  function nextPositions(dt: number) {
    const s = Math.sin(time * (phase === 0 ? 1.58 : 1.03));
    bird.x = 360 + (phase === 2 ? 212 : 151) * s;
    bird.y = phase === 0 ? 335 + 69 * Math.pow(Math.max(0, Math.sin(time * 1.6 + .3)), 2)
      : phase === 2 ? 311 + 49 * Math.sin(2.22 * time) : 316;
    for (let i = 0; i < 2; i++) {
      masks[i].x = bird.x + axes[i] * (phase === 0 ? 82 : 100);
      masks[i].y = bird.y + (i ? 12 : -16);
    }
    if (phase === 1) {
      baffles[0].x = 164 + 41 * Math.sin(time * .99);
      baffles[1].x = 554 - 43 * Math.sin(time * 1.22);
      exit.x = 360 + 124 * Math.sin(time * .91);
    }
    if (time >= nextVolley && !ringing && stun <= 0 && (phase !== 1 || !floorDone())) {
      nextVolley += phase === 2 ? 1.16 : phase === 1 ? 1.64 : 1.42;
      const p = pilots[duo ? owner : 0], a = Math.atan2(p.y - bird.y, p.x - bird.x);
      const width = phase === 0 ? 2 : phase === 1 ? 2 : 3;
      const speed = phase === 2 ? 216 : 175;
      for (let i = -width; i <= width; i++) {
        const angle = a + i * (phase === 1 ? .38 : .27);
        spawn(balls, bird.x, bird.y + 24, speed * Math.cos(angle), speed * Math.sin(angle));
      }
      if (Math.floor(time / 1.6) % 3 === 1) cue = true;
    }
    for (const shot of balls) if (shot.live) {
      shot.x += shot.dx * dt; shot.y += shot.dy * dt;
      if (shot.x < -25 || shot.x > 745 || shot.y < 192 || shot.y > 926) shot.live = false;
    }
    if (!bellLive && !cloud && time >= nextBell && needBell()) flight();
    if (cloud || bellLive) {
      bell.x = clamp(bell.x + vx * dt, 68, 652);
      if (bell.x === 68 || bell.x === 652) vx *= -.6;
      if (bellLive) vy = Math.min(223, vy + 302 * dt);
      bell.y += vy * dt;
      if (bell.y < top + 24) { bell.y = top + 24; vy = 62; }
      if (bell.y > front - 20 && vy > 0 && (!orderReady() || !ownerReady())) {
        bell.y = front - 20; vy = 71;
      }
      if (bell.y >= 900) {
        cloud = bellLive = false;
        decoyX = 0;
        missed++;
        nextBell = time + .7;
        if (ringing) beginExtraction();
        else announce();
      }
    }
  }
  function checkShots(dt: number): Result {
    for (const shot of shots) {
      if (!shot.live) continue;
      shot.y -= dt * 925;
      if (shot.y < top - 14) { shot.live = false; continue; }
      if (decoyX && Math.hypot(shot.x - decoyX, shot.y - bell.y - 29) < 47) {
        for (let i = -1; i <= 1; i++) spawn(balls, decoyX + i * 22, bell.y + 39, i * 65, 183);
        shot.live = false; burstDecoy();
        continue;
      }
      if (cloud && dist(shot, bell) < 54) {
        cloud = false; bellLive = true;
        decoyX = 0;
        shot.live = false; vy = 119;
        c.fx.burst(bell.x, bell.y, ice, 23);
        c.sfx("pop");
        continue;
      }
      if (bellLive && !ringing && vent <= 0 && !matching() && dist(shot, bell) < 39) {
        const pilot = shot.dx;
        flip(pilot);
        if (vent > 0) { shot.live = false; continue; }
      }
      if ((phase === 0 && caught || phase === 2 && stun > 0) && !shellDone()) for (let i = 0; i < 2; i++) {
        const p = masks[i];
        if (!wing[i] || dist(shot, p) > 49) continue;
        shot.live = false; wing[i]--;
        mark.x = p.x; mark.y = p.y;
        if (!shellDone()) return "break";
        if (phase === 0) return "strike";
        beginExtraction();
        return "break";
      }
    }
    return "none";
  }
  function burstDecoy() {
    c.fx.burst(decoyX, bell.y + 29, peach, 34);
    c.sfx("bad");
    decoyX = 0; sprung++;
  }
  function step(dt: number): Result {
    time += dt; fire -= dt; vent -= dt; cooldown -= dt; stun -= dt; immune -= dt; hintFor -= dt; impactTime -= dt;
    if (!heard && !shown && orderReady()) {
      shown = true;
      c.setPrompt({ say: word(), es: word(), en: "Juggle and catch the bell named in Spanish" });
    }
    picture(deck[slot]); picture(deck[distractor]);
    const a = pilots[0], x = +c.held("right") - +c.held("left"), y = +c.held("down") - +c.held("up");
    if (x || y) aim(0, a.x + 510 * x * dt, a.y + 510 * y * dt);
    if (duo) {
      const b = pilots[1], u = +keys.has("KeyL") - +keys.has("KeyJ"), v = +keys.has("KeyK") - +keys.has("KeyI");
      if (u || v) aim(1, b.x + 510 * u * dt, b.y + 510 * v * dt);
    }
    for (let i = 0; i <= +duo; i++) {
      const p = pilots[i], length = Math.max(1, Math.hypot(p.tx - p.x, p.ty - p.y));
      const move = Math.min(1, 770 * dt / length);
      p.x += (p.tx - p.x) * move; p.y += (p.ty - p.y) * move;
    }
    nextPositions(dt);
    let outcome = pending;
    pending = "none";
    if (timer > 0) {
      timer = Math.max(0, timer - dt);
      if (!timer) outcome = groundStrike();
    }
    if (bellLive && vy > 0 && orderReady() && ownerReady()) {
      const receiver = pilots[owner];
      const partner = pilots[1 - owner];
      if (dist(bell, receiver) < 55) {
        if (ringing) {
          mark.x = receiver.x; mark.y = receiver.y;
          bellLive = false;
          return "strike";
        }
        return matching() ? catchBell(receiver) : punish(receiver, true);
      }
      if (duo && dist(bell, partner) < 52) return punish(partner, true);
    }
    if (fire <= 0) {
      fire = .164;
      for (let i = 0; i <= +duo; i++) {
        const p = pilots[i];
        spawn(shots, p.x, p.y - 24, i, 0);
        if (caught && phase !== 1 && (!bellLive || !matching())) {
          spawn(shots, p.x - 52, p.y - 15, i, 0);
          spawn(shots, p.x + 52, p.y - 15, i, 0);
        }
        launched++;
      }
    }
    const hit = checkShots(dt);
    if (hit === "strike") return hit;
    if (hit !== "none") outcome = hit;
    if (immune <= 0) {
      for (const shot of balls) if (shot.live) {
        if (dist(shot, a) < 27 || duo && dist(shot, pilots[1]) < 27) {
          shot.live = false;
          const damage = punish(dist(shot, a) < 27 ? a : pilots[1], false);
          if (damage !== "none") return damage;
          break;
        }
      }
    }
    if (phase === 1 && floorDone() && dist(pilots[owner], exit) < 47) {
      mark.x = exit.x; mark.y = exit.y;
      return "strike";
    }
    return outcome;
  }
  function guide() {
    const who = duo ? owner : 0, p = pilots[who];
    if (duo) aim(1 - who, who ? 145 : 576, 810);
    if (ringing || bellLive || cloud) {
      const destination = clamp(bell.x + vx * .18, 40, 680);
      aim(who, destination, ringing || bellLive ? clamp(bell.y + 118, 513, 768) : 569);
      if (bellLive && !ringing && !matching() && bell.y > 345 && Math.abs(p.x - bell.x) < 99) flip(who);
      return;
    }
    if (phase === 1) {
      if (floorDone()) aim(who, exit.x, exit.y);
      else if (charge) {
        const b = baffles[floor[0] ? 0 : 1];
        const bomber = pilots[0];
        aim(0, b.x, b.y + bombOffset);
        if (Math.hypot(bomber.x - b.x, bomber.y - bombOffset - b.y) < 70) bomb(0);
      }
      return;
    }
    if (caught) {
      const wingIndex = wing[0] ? 0 : 1;
      const aimX = masks[wingIndex].x + (phase === 2 ? 39 * Math.cos(time * 1.03) : 49 * Math.cos(time * 1.58));
      aim(who, aimX, 520);
    }
    if (immune <= 0) for (const shot of balls) {
      if (!shot.live || dist(shot, p) > 68) continue;
      aim(who, p.x + (p.x > 360 ? -108 : 108), 625);
      break;
    }
  }

  function down(p: Pt) {
    if (p.y > 881) {
      if (p.x < 151) participants(!duo);
      else if (p.x < 340) flip(0, true);
      else if (p.x < 528 || !duo) bomb();
      else flip(1, true);
    } else if (!duo) aim(0, p.x, p.y);
  }
  function move(p: Pt) { if (!duo && c.ptr.down && p.y < 881) aim(0, p.x, p.y); }
  function dir(d: Dir) {
    const p = pilots[0];
    aim(0, p.x + (d === "left" ? -63 : d === "right" ? 63 : 0), p.y + (d === "up" ? -48 : d === "down" ? 48 : 0));
  }
  function listen(canvas: HTMLCanvasElement | undefined, enabled: () => boolean) {
    const events = ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"] as const;
    const pointer = (e: PointerEvent) => {
      if (e.type === "pointerup" || e.type === "pointercancel" || e.type === "lostpointercapture") {
        fingers.delete(e.pointerId);
        return;
      }
      if (!duo || !enabled() || !canvas || e.target !== canvas) return;
      const box = canvas.getBoundingClientRect();
      const x = 720 * (e.clientX - box.left) / box.width, y = 1000 * (e.clientY - box.top) / box.height;
      if (e.type === "pointerdown" && y < 881) {
        const who = +(x >= 360);
        let occupied = false;
        for (const assigned of fingers.values()) if (assigned === who) { occupied = true; break; }
        if (!occupied) fingers.set(e.pointerId, who);
      }
      const who = fingers.get(e.pointerId);
      if (who !== undefined) aim(who, x, y);
    };
    const key = (e: KeyboardEvent) => {
      if (e.type === "keyup") { keys.delete(e.code); return; }
      if (!enabled() || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === "KeyB") bomb();
      if (duo) {
        keys.add(e.code);
        if (e.code === "KeyU" && !e.repeat) flip(1, true);
      }
    };
    for (const event of events) canvas?.addEventListener(event, pointer, true);
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", key); window.addEventListener("keyup", key);
    }
    return () => {
      for (const event of events) canvas?.removeEventListener(event, pointer, true);
      if (typeof window !== "undefined") {
        window.removeEventListener("keydown", key); window.removeEventListener("keyup", key);
      }
      stop();
    };
  }

  function owl(g: G, fit: number, reduced: boolean) {
    g.save(); g.translate(bird.x, bird.y);
    g.scale(fit, 1);
    const feather = reduced ? 0 : Math.sin(time * (phase === 2 ? 7.2 : 4.6)) * 18;
    if (phase === 2) ring(g, 0, 3, 95, stun > 0 ? ice : peach, .64);
    for (const side of axes) {
      g.save(); g.scale(side, 1);
      g.beginPath(); g.moveTo(29, -31); g.lineTo(100, -53 + feather); g.lineTo(167, -64 + feather);
      g.lineTo(137, 13 + feather); g.lineTo(96, 42); g.lineTo(47, 49); g.closePath();
      g.fillStyle = "#4b3d6e"; g.fill(); g.strokeStyle = colors[phase]; g.lineWidth = 5; g.stroke();
      for (let i = 0; i < 4; i++) line(g, 54 + i * 19, -25, 101 + i * 12, 27 - i * 8 + feather, "#e5b6ac", 7);
      g.restore();
    }
    oval(g, 0, 0, 64, 66, "#49567e");
    oval(g, 0, 12, 44, 39, "#65588c");
    for (const side of axes) {
      oval(g, side * 24, -12, 20, 25, gold);
      oval(g, side * 24, -9, 9, 12, "#24173b");
    }
    g.beginPath(); g.moveTo(-11, 1); g.lineTo(12, 1); g.lineTo(0, 27); g.closePath();
    g.fillStyle = peach; g.fill();
    g.restore();
  }
  function paint(g: G, title: string, transition: boolean, done: boolean, reduced: boolean) {
    const colorKey = colors[phase], transform = g.getTransform();
    const fit = Math.min(1, Math.abs(transform.d / transform.a));
    g.fillStyle = phase === 0 ? "#1c2345" : phase === 1 ? "#193541" : "#382a49";
    g.fillRect(0, 175, 720, 825);
    for (let i = 0; i < 12; i++) {
      const y = 221 + (i * 61 + (reduced ? 0 : time * 28)) % 653, x = (i * 147 + phase * 37) % 720;
      if (phase === 0) oval(g, x, y, 143, 25, "#a1a4cc29");
      else if (phase === 1) {
        slab(g, x - 65, y - 8, 118, 46, "#4c746f69", 5);
        line(g, x - 62, y - 8, x + 44, y - 8, "#9cc99a69", 4);
      } else {
        line(g, 0, y, x, y - 28, "#9a6b9250", 17);
        oval(g, x, y, 17, 22, "#d792806b");
      }
    }
    owl(g, fit, reduced);
    if (phase !== 1 && !ringing) for (let i = 0; i < 2; i++) if (wing[i]) {
      const p = masks[i], open = phase === 0 ? caught > 0 : stun > 0;
      oval(g, p.x, p.y, 41, 36, open ? "#ffe0a589" : "#765996a8");
      ring(g, p.x, p.y, 48, open ? gold : colorKey);
      label(g, wing[i] > 1 ? "◆ ◆" : "◆", p.x, p.y, 24, open ? gold : ice, 80);
    }
    if (phase === 1) {
      for (let i = 0; i < 2; i++) {
        const a = baffles[i];
        slab(g, a.x - 48, a.y - 31, 96, 62, floor[i] ? "#7e5c5b" : "#3c6369", 12);
        ring(g, a.x, a.y, 47, floor[i] ? gold : ice);
        if (floor[i]) label(g, "Baffle", a.x, a.y, 23, gold, 94);
      }
      if (floorDone()) ring(g, exit.x, exit.y, 58, ice);
      if (charge) ring(g, pilots[0].x, pilots[0].y - bombOffset, 39, "#fff4c3a1");
      if (timer > 0) oval(g, bombAt.x,
        bombAt.y + bombOffset * (timer / .39), 17 * fit, 19, peach);
      if (impactTime > 0) ring(g, bombAt.x, bombAt.y, 103 * (1 - impactTime / .65), gold);
    }
    for (const shot of balls) if (shot.live) {
      line(g, shot.x, shot.y, shot.x - .11 * shot.dx, shot.y - .11 * shot.dy, "#ff7f9e97", 7);
      oval(g, shot.x, shot.y, 9 * fit, 11, gold);
    }
    for (const shot of shots) if (shot.live) line(g, shot.x, shot.y, shot.x, shot.y + 27, "#9bfff7b1", 6);
    if (decoyX) {
      for (let i = -1; i <= 1; i++) oval(g, decoyX + i * 28, bell.y + 29, 32, 25, "#a494cb99");
      ring(g, decoyX, bell.y + 29, 43, "#ed9db3");
      line(g, decoyX - 15, bell.y + 17, decoyX + 15, bell.y + 44, "#ffbbc0", 5);
    }
    if (bellLive || cloud) {
      if (cloud) for (let i = -1; i <= 1; i++) oval(g, bell.x + i * 36, bell.y, 36, 31, "#d9edfbb9");
      else {
        oval(g, bell.x, bell.y, 36, 39, matching() ? "#a0f1f2" : "#ffb575");
        slab(g, bell.x - 44, bell.y + 18, 88, 17, matching() ? "#abfbff" : "#ffbf85", 9);
        oval(g, bell.x, bell.y + 33, 11, 10, gold);
        line(g, bell.x - 18, bell.y - 16, bell.x + 11, bell.y - 20, "#fff7d9", 5);
      }
      if (!ringing) {
        const w = cloud || matching() ? deck[slot] : deck[distractor];
        const tile = cards.get(w.id), x = bell.x + (bell.x > 522 ? -78 : 78);
        if (tile) g.drawImage(tile, x - 61 * fit, bell.y - 51, 122 * fit, 101);
        else label(g, w.en, x, bell.y, 21, ice, 86);
      }
      if (ringing || hintFor > 0 && matching()) ring(g, bell.x, bell.y, 57, gold);
      if (duo) label(g, owner ? "Rosa" : "Azul", bell.x, bell.y + 58, 23, owner ? peach : ice, 140);
    }
    for (let i = 0; i <= +duo; i++) {
      const p = pilots[i], ink = i ? peach : ice;
      g.save(); g.translate(p.x, p.y); g.scale(fit, 1);
      if (shield || immune > 0) ring(g, 0, 0, 42, ink, .65);
      for (const side of axes) {
        oval(g, side * 26, 9, 14, 23, ink);
        line(g, side * 18, 3, side * 37, 10, "#f7ffff", 6);
        if (caught && phase !== 1) oval(g, 59 * side, 18, 11, 16, gold);
      }
      oval(g, 0, -9, 18, 33, i ? "#fa6b9b" : "#5ad8e7");
      oval(g, 0, -12, 9, 13, "#23335c");
      g.restore();
    }
    slab(g, 0, 174, 720, 72, "#172239", 0);
    label(g, title, 360, 194, 27, colorKey);
    label(g, done ? "¡Victoria!" : !orderReady() ? "Listen for the bell" : ringing ? "Catch the extraction bell"
      : phase === 1 && floorDone() ? "Fly through the arch" : owlOrders[phase], 360, 224, 22, ice);
    glass(g, 13, 889, 139, 93, duo ? "#66456f" : "#294663", 20);
    glass(g, 158, 889, 179, 93, "#31546e", 20);
    glass(g, 343, 889, duo ? 181 : 361, 93, charge ? "#665174" : "#314563", 20);
    label(g, duo ? "2P ON" : "2P +", 82, 936, 25, peach);
    label(g, "Juggle", 247, 936, 27, ice);
    label(g, "Bomb " + charge, duo ? 433 : 521, 936, 27, gold);
    if (duo) {
      glass(g, 530, 889, 175, 93, "#644869", 20);
      label(g, "Pink juggle", 617, 936, 25, peach);
    }
    if (transition) {
      slab(g, 58, 424, 604, 135, "#172239", 16);
      label(g, phase === 0 ? "Cloud gallery" : phase === 1 ? "Floor baffles" : "Owl vault", 360, 467, 35, colorKey);
      label(g, owlOrders[phase], 360, 520, 23, ice, 572);
    }
  }

  return {
    reset, stop, step, guide, listen, down, move, dir, flip, bomb, paint, word,
    hint: () => { hintFor = 3.5; if (cloud || bellLive && !ringing) announce(); },
    mark: () => mark, remember: words.remember, version: () => version, owner: () => owner, paired: () => duo,
    takeCall: () => { const value = pendingWord; pendingWord = false; return value; },
    takeColor: () => { const value = pendingColor; pendingColor = false; return value; },
    takeWarning: () => { const value = cue; cue = false; return value; },
    acknowledge: (call: number) => { if (call === version) heard = true; },
    acknowledgeColor: (when: number) => { if (when === colorTime) colorHeard = true; },
    colorVersion: () => colorTime,
    debug: () => ({ phase, time, duo, owner, bell: { ...bell }, bird: { ...bird }, exit: { ...exit },
      floor: [...floor], wing: [...wing], pilots: pilots.map(p => ({ ...p })),
      cloud, bellLive, ringing, matching: matching(), orderReady: orderReady(), ownerReady: ownerReady(),
      word: word(), heard, shown, colorHeard, vy, vx, flips, charge, stun, immune, shield,
      caught, missed, launched, strikes, dropped, relayed, landings, timer, decoyX, sprung,
      baffles: baffles.map(p => ({ ...p })), mask: masks.map(p => ({ ...p })),
      threats: balls.filter(shot => shot.live).map(shot => ({ ...shot })),
    }),
  };
}
