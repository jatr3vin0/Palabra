import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";
import { arch, cars, deferGaragePrize, loadGarage, scenery, vehicle } from "./highway";

export const aurigaOrders = [
  "Pick up the named fuel and overtake Auriga through market traffic",
  "Use the named tire fuel to grip the canal bends and win the sprint",
  "Take the named nitro, jump the centered drawbridge and finish ahead",
] as const;

type Kind = "freight" | "merge" | "slick" | "fuel" | "ramp" | "landing" | "finish";
type Feature = { z: number; lane: number; kind: Kind };
const roads: readonly (readonly Feature[])[] = [
  [{ z: 292, lane: -.62, kind: "freight" }, { z: 535, lane: 0, kind: "fuel" },
    { z: 822, lane: .62, kind: "merge" }, { z: 1068, lane: -.62, kind: "freight" },
    { z: 1420, lane: 0, kind: "finish" }],
  [{ z: 268, lane: -.56, kind: "freight" }, { z: 430, lane: 0, kind: "slick" },
    { z: 616, lane: 0, kind: "fuel" }, { z: 853, lane: 0, kind: "slick" },
    { z: 1110, lane: .62, kind: "merge" }, { z: 1540, lane: 0, kind: "finish" }],
  [{ z: 309, lane: .62, kind: "freight" }, { z: 572, lane: 0, kind: "fuel" },
    { z: 820, lane: -.55, kind: "slick" }, { z: 1088, lane: 0, kind: "ramp" },
    { z: 1291, lane: 0, kind: "landing" }, { z: 1460, lane: .62, kind: "merge" },
    { z: 1740, lane: 0, kind: "finish" }],
];
const lanes = [-.78, 0, .78];
const bottom = 776, laneWidth = 267, horizon = 451, view = 810, sideFuel = .62;
const earth = ["#3a343e", "#243b4c", "#342b4e"], rim = ["#d8ba96", "#9fe5df", "#c49cf4"];
const asphalt = ["#3d475b", "#354e63", "#423c5a"], trim = "#b7d2dc";
const mint = "#a8ffe9", gold = "#ffd78a", danger = "#ff7968";
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export function aurigaGrip(wet: boolean, charged: boolean) { return wet ? charged ? .95 : .44 : 1; }
export function aurigaRamp(x: number, speed: number, charged: boolean) { return charged && Math.abs(x) <= .29 && speed >= 252; }
export function aurigaWon(car: number, boss: number) { return !boss || car <= boss; }
function roadBend(distance: number, phase: number) {
  return Math.sin(distance * (.0045 + phase * .00042) + phase * 1.05) * (52 + phase * 25);
}
function depth(diff: number) { return Math.max(.07, 1 - diff / view); }
function streetY(q: number) { return horizon + (bottom - horizon) * q * q; }
function visibleLane(f: Feature, remaining: number) {
  return f.kind === "merge" ? f.lane * (1 - clamp(1 - remaining / 240, 0, 1) * .88) : f.lane;
}
type Drive = "none" | "wrong" | "dry" | "wreck" | "second" | "fuel" | "overtake" | "ramp" | "land" | "strike";

export function aurigaCircuit(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [], plates: (HTMLCanvasElement | undefined)[] = [];
  const icons = new Map<string, HTMLCanvasElement>();
  const reward = deferGaragePrize(c);
  let garage = loadGarage(), car = cars[garage.model];
  const player: Pt = { x: 360, y: bottom }, impact: Pt = { x: 360, y: bottom };
  const driver = { z: 0, lane: 0, speed: 0, cross: 0 };
  const pick = new Int8Array(2);
  let phase = 0, position = 0, chosen = 0, slots = 2, version = 0;
  let z = 0, speed = 0, x = 0, aim = 0, sway = 0, age = 0, time = 0, rest = 0;
  let wet = 0, boost = 0, brake = 0, shadow = 0, air = 0, startedAir = false, landed = false, ahead = false;
  let checkpoint = 0, roadSaved = 0, driverSaved = 0, ready = false, fueled = false, call = false, ignition = false;
  let note = "", failure = "", hintFor = 0, boosts = 0, usedDraft = 0, relic = false;
  const base = () => (222 + phase * 10) * car.speed + (garage.parts & 1 ? 10 : 0);
  const feature = () => roads[phase][position];
  const flag = () => roads[phase][roads[phase].length - 1].z;
  const word = () => words[chosen].es;
  const center = (front: number, q: number) => 360 + (roadBend(z + front, phase) - roadBend(z, phase)) * q;
  const fuelLane = () => slots > 1 ? pick[chosen] * sideFuel : 0;

  function picture(w: Word) {
    const previous = icons.get(w.id);
    if (previous || typeof document === "undefined") return previous;
    const card = document.createElement("canvas");
    card.width = 104;
    card.height = 79;
    const g = card.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 52, 40, 57);
    icons.set(w.id, card);
    return card;
  }
  function announce() {
    version++;
    call = true;
    note = "Combustible  ·  " + word();
    c.setPrompt({ say: word(), es: word(), en: "Drive through the pictured tank named in Spanish" });
  }
  function begin() {
    z = roadSaved;
    driver.z = driverSaved;
    driver.cross = 0;
    driver.lane = z > 0 ? -.48 : .48;
    driver.speed = base() + 10;
    age = 0;
    position = checkpoint;
    speed = base() * .85;
    aim = x = z > 0 ? fuelLane() * .42 : 0;
    sway = boost = brake = shadow = wet = air = 0;
    startedAir = landed = ignition = false;
    ready = fueled;
    player.x = 360 + x * laneWidth;
    player.y = bottom;
  }
  function reset(stage: number, order: number) {
    phase = stage;
    if (!stage) {
      garage = loadGarage();
      car = cars[garage.model];
    }
    const side = order % 2;
    slots = Math.min(2, vocabulary.deal(words, stage + 1 - side));
    chosen = side % slots;
    pick[0] = -1;
    pick[1] = 1;
    for (let i = 0; i < slots; i++) plates[i] = picture(words[i]);
    time = rest = checkpoint = roadSaved = boosts = usedDraft = hintFor = 0;
    driverSaved = 66 + stage * 15;
    failure = "";
    fueled = ahead = relic = false;
    begin();
    announce();
  }
  function called() { const queued = call; call = false; return queued; }
  function signal() { const fire = ignition; ignition = false; return fire; }
  function charge() {
    if (!ready || rest || air > 0 || boost > 0) return;
    ready = false;
    boost = (phase === 2 ? 2.65 : 3.02) + (relic ? .27 : 0);
    boosts++;
    ignition = true;
  }
  function stop() { if (!rest && air <= 0) brake = .73; }
  function steer(p: Pt) {
    if (p.y >= 479 && p.y < 839) aim = clamp((p.x - 360) / laneWidth, -1.06, 1.06);
  }
  function down(p: Pt) {
    if (p.y >= 845) {
      if (p.x > 511) charge();
      if (p.x < 207) stop();
      return;
    }
    steer(p);
  }
  function move(p: Pt) { steer(p); }
  function cancel() { brake = 0; aim = x; }
  function arrow(dir: Dir) {
    if (dir === "up") charge();
    else if (dir === "down") stop();
    else aim = clamp(aim + (dir === "left" ? -.34 : .34), -1.06, 1.06);
  }
  function fail(reason: Drive) {
    impact.x = player.x;
    impact.y = player.y;
    rest = 1.05;
    failure = reason === "second" ? "Second place  ·  Back to the last checkpoint"
      : reason === "wrong" ? "Wrong fuel  ·  Listen for the same word"
      : reason === "dry" ? "Fuel missed  ·  Take the named tank"
      : feature()?.kind === "ramp" ? "Missed the ramp  ·  Center and boost"
      : feature()?.kind === "landing" ? "Missed the landing  ·  Keep the car centered"
      : "Collision  ·  Back to the last checkpoint";
    if (!fueled) announce();
    begin();
    return reason;
  }
  function encounter(f: Feature): Drive {
    impact.x = player.x;
    impact.y = player.y;
    if (f.kind === "fuel") {
      if (Math.abs(x - fuelLane()) > .29) {
        const wrong = slots > 1 && Math.abs(x + fuelLane()) <= .33;
        return fail(wrong ? "wrong" : "dry");
      }
      fueled = ready = true;
      checkpoint = position + 1;
      roadSaved = f.z + 25;
      driverSaved = driver.z;
      c.setPrompt({ say: word(), es: word(), en: instruction() });
      return "fuel";
    }
    if (f.kind === "ramp") {
      if (!aurigaRamp(x, speed, fueled)) return fail("wreck");
      air = 1;
      startedAir = true;
      return "ramp";
    }
    if (f.kind === "landing") {
      if (!startedAir || Math.abs(x) > .39) return fail("wreck");
      air = 0;
      landed = true;
      return "land";
    }
    if (f.kind === "freight" || f.kind === "merge")
      return Math.abs(x - visibleLane(f, 0)) < (f.kind === "freight" ? .39 : .28) ? fail("wreck") : "none";
    if (f.kind === "slick" && Math.abs(x - f.lane) < .47) wet = .85;
    return "none";
  }

  function rivalDirection(road: number, sec: number, gap: number, lane: number) {
    if (phase === 2 && road > 955 && road < 1390) return .60;
    if (gap > 63 && gap < 205 && Math.sin(sec * 2.1) > .27) return clamp(lane, -.71, .71);
    return .53 * Math.sin(sec * .88 + phase * .6);
  }
  function step(dt: number, earned = false): Drive {
    relic = earned;
    time += dt;
    if (rest > 0) { rest = Math.max(0, rest - dt); return "none"; }
    const f = feature();
    if (!f) return "none";
    age += dt;
    hintFor = Math.max(0, hintFor - dt);
    boost = Math.max(0, boost - dt);
    brake = Math.max(0, brake - dt);
    wet = Math.max(0, wet - dt);
    const left = c.held("left"), right = c.held("right");
    if (left !== right) aim = clamp(aim + (left ? -1 : 1) * dt * 1.83, -1.06, 1.06);
    const braking = brake > 0 || c.held("down");
    const max = base() * (braking ? .61 : boost > 0 ? 1.40 : 1) * (Math.abs(x) > 1 ? .76 : 1);
    speed += clamp(max - speed, -dt * (braking ? 335 : 247), dt * (boost > 0 ? 259 : 177));
    const pull = (roadBend(z + 80, phase) - roadBend(z, phase)) * .005 * (speed / base()) ** 2;
    const grip = aurigaGrip(wet > 0, phase === 1 && fueled) * (garage.parts & 2 ? 1.11 : 1);
    const vx = clamp((aim - x) * 5.6 + pull, -car.steer / 297, car.steer / 297) * grip * (air ? .47 : 1);
    sway += (vx - sway) * Math.min(1, 12 * dt);
    x = clamp(x + sway * dt, -1.1, 1.1);
    const was = z, beforeDriver = driver.z, delta = driver.z - z;
    z += speed * dt;
    const desired = base() + (delta < -52 ? 17 : 8) + 15 * Math.sin(age * (1.3 + phase * .19));
    driver.speed += clamp(desired - driver.speed, -dt * 169, dt * 175);
    driver.z += driver.speed * dt;
    const driverAim = rivalDirection(driver.z, age, delta, x);
    driver.lane += clamp(driverAim - driver.lane, -dt * 1.02, dt * 1.02);
    if (!driver.cross && driver.z >= flag())
      driver.cross = time - dt + dt * (flag() - beforeDriver) / (driver.z - beforeDriver);
    const stillAhead = driver.z > z;
    let signal: Drive = "none";
    if (stillAhead && delta > 68 && delta < 180 && Math.abs(x - driver.lane) < .24) shadow = Math.min(1.44, shadow + dt);
    else if (shadow >= 1.2 && Math.abs(x - driver.lane) > .34) {
      if (phase !== 2 || startedAir) {
        ready = true;
        charge();
        usedDraft++;
      }
      shadow = 0;
    } else shadow = Math.max(0, shadow - dt * .31);
    if (!stillAhead && !ahead) { ahead = true; signal = "overtake"; }
    const flying = air > 0 ? Math.sin(Math.PI * clamp((z - 1088) / 203, 0, 1)) : 0;
    player.x = 360 + x * laneWidth;
    player.y = bottom - 65 * flying;
    if (!air && Math.abs(driver.z - z) < 23 && Math.abs(x - driver.lane) < .24) return fail("wreck");
    if (z < f.z) return signal;
    if (f.kind === "finish") {
      const cross = time - dt + dt * (f.z - was) / (z - was);
      return fueled && (phase !== 2 || landed) && aurigaWon(cross, driver.cross) ? "strike" : fail("second");
    }
    const outcome = encounter(f);
    if (outcome !== "wrong" && outcome !== "dry" && outcome !== "wreck") position++;
    return outcome === "none" ? signal : outcome;
  }

  function guide() {
    if (rest > 0) return;
    const f = feature();
    if (!f) return;
    const distance = f.z - z;
    let lane = Math.abs(driver.z - z) < 235 ? (driver.lane < 0 ? .72 : -.72) : .48;
    if (f.kind === "fuel" && distance < 238) lane = fuelLane();
    if (f.kind === "freight" && distance < 205) lane = f.lane > 0 ? -.65 : .65;
    if (f.kind === "merge" && distance < 218) lane = phase === 2 ? -.69 : .75;
    if (f.kind === "slick" && distance < 187) lane = f.lane > .16 ? -.68 : .68;
    if (f.kind === "ramp" && distance < 295 || f.kind === "landing") lane = 0;
    if (phase !== 2 && fueled && ready && z - roadSaved > 103 && ahead === false) charge();
    if (phase !== 2 && fueled && ready && f.kind === "finish" && distance < 390) charge();
    if (phase === 2 && f.kind === "ramp" && distance < 209) charge();
    const gap = driver.z - z;
    if (Math.abs(gap) > 138 || f.kind === "ramp" || f.kind === "landing") {
      aim = lane;
      return;
    }
    // Forecast each pass against the same rival steering used in play.
    // Route gates still outrank an optional overtake when they are close.
    let best = Infinity, safe = lane;
    for (let candidate = -1; candidate < lanes.length; candidate++) {
      const goal = candidate < 0 ? lane : lanes[candidate];
      let risk = Math.abs(goal - lane) * .7 + Math.abs(goal - x) * .10;
      let side = x, rivalLane = driver.lane;
      for (let i = 1; i <= 10; i++) {
        const time = i * .065;
        const front = speed * time, other = driver.speed * time;
        const projectedGap = gap + other - front;
        side += clamp((goal - side) * .33, -.145, .145);
        const rivalAim = rivalDirection(driver.z + other, age + time, projectedGap, side);
        rivalLane += clamp(rivalAim - rivalLane, -.066, .066);
        if (Math.abs(projectedGap) < 49)
          risk += Math.max(0, .38 - Math.abs(side - rivalLane)) * 7;
        if (Math.abs(distance - front) < 26) {
          if (f.kind === "fuel") risk += Math.max(0, Math.abs(side - fuelLane()) - .23) * 22;
          if (f.kind === "merge" || f.kind === "freight")
            risk += Math.max(0, (f.kind === "freight" ? .46 : .33) - Math.abs(side - visibleLane(f, 0))) * 22;
        }
      }
      if (risk < best) { best = risk; safe = goal; }
    }
    aim = safe;
  }
  function hint() { hintFor = 2.4; }
  function instruction() {
    if (rest > 0) return failure;
    if (!fueled) return note;
    if (phase === 2 && !startedAir) return "Center the ramp and boost before the gap";
    if (air) return "Hold center through the landing";
    if (phase === 1 && ready) return "Tire fuel active · Grip the wet road";
    return driver.z > z ? "Pass Auriga before the finish" : "Hold your lead to the finish";
  }

  function label(g: G, text: string, x: number, y: number, fit: number, color: string) {
    g.save();
    g.translate(x, y);
    g.scale(fit, 1);
    g.fillStyle = color;
    g.font = fit < .73 ? "800 35px system-ui" : "800 23px system-ui";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 0, 0);
    g.restore();
  }
  function paint(g: G, fit: number, reduced: boolean) {
    g.fillStyle = earth[phase];
    g.fillRect(0, horizon, 720, 445);
    for (let i = 0; i < 27; i++) {
      const a = (i + .13) / 26, b = (i + 1.13) / 26;
      const widthA = 20 + a * 305, widthB = 20 + b * 305;
      const atA = view * (1 - a), atB = view * (1 - b);
      const ca = center(atA, a), cb = center(atB, b);
      g.fillStyle = asphalt[phase];
      g.beginPath();
      g.moveTo(ca - widthA, streetY(a));
      g.lineTo(ca + widthA, streetY(a));
      g.lineTo(cb + widthB, streetY(b) + 1);
      g.lineTo(cb - widthB, streetY(b) + 1);
      g.closePath();
      g.fill();
      line(g, ca - widthA, streetY(a), cb - widthB, streetY(b), rim[phase], 2.5);
      line(g, ca + widthA, streetY(a), cb + widthB, streetY(b), rim[phase], 2.5);
      if (Math.floor((z + atA) / 50) % 2) for (let side = -1; side <= 1; side += 2)
        line(g, ca + side * widthA / 3, streetY(a), cb + side * widthB / 3, streetY(b), trim, 2);
    }
    for (let i = 4; i >= 0; i--) {
      const diff = ((i * 187 - z % 187) + 210), q = depth(diff);
      const y = streetY(q), cx = center(diff, q);
      for (let side = -1; side <= 1; side += 2) {
        g.save();
        g.translate(cx + side * (53 + q * 345), y);
        g.scale(q, q);
        scenery(g, 0, 0, phase === 0 ? 0 : phase === 1 ? 4 : 3, side);
        g.restore();
      }
    }
    for (let i = roads[phase].length - 1; i >= position; i--) {
      const f = roads[phase][i], diff = f.z - z;
      if (diff < -45 || diff > view - 25) continue;
      const q = depth(diff), y = streetY(q), cx = center(diff, q), fx = cx + q * laneWidth * visibleLane(f, diff);
      g.save();
      g.translate(fx, y);
      g.scale(q, q);
      if (f.kind === "freight" || f.kind === "merge") {
        vehicle(g, 0, 0, f.kind === "freight" ? 4 : 3, f.kind === "freight" ? "#c76562" : "#d68a4c", 0,
          f.kind === "merge" && diff < 290 ? -1 : 0, 0, age);
      } else if (f.kind === "fuel") {
        for (let j = 0; j < slots; j++) {
          const off = slots === 1 ? 0 : pick[j] * sideFuel * laneWidth, tile = plates[j];
          oval(g, off, 0, 52, 43, "#182a3a");
          ring(g, off, 0, 36, gold);
          if (tile) g.drawImage(tile, off - 46, -35, 92, 70);
        }
      } else if (f.kind === "slick") {
        oval(g, 0, 0, 122, 25, "#5aa5d879");
        line(g, -80, -4, 81, -4, "#abd9f5b4", 3);
      } else if (f.kind === "finish") arch(g, 0, 0, 540, true);
      else {
        slab(g, -278, -17, 556, 58, "#31284c", 8);
        slab(g, -78, -12, 156, 49, f.kind === "ramp" ? gold : mint, 6);
        for (let j = -3; j <= 3; j++) line(g, j * 78, -18, j * 78 + 28, 22, "#836799", 5);
      }
      g.restore();
    }
    const gap = driver.z - z, rq = depth(Math.max(0, gap));
    if (gap > -90 && gap < view - 55) {
      g.save();
      g.translate(center(gap, rq) + driver.lane * laneWidth * rq, streetY(rq) - (gap >= 0 ? 5 : gap * .51));
      g.scale(rq * .92, rq * .92);
      vehicle(g, 0, 0, 3, "#f67971", 0, 0, 0, age);
      g.restore();
    }
    if (boost && !reduced) {
      for (let i = 0; i < 4; i++) {
        const tail = 30 + ((age * 113 + i * 13) % 46);
        line(g, player.x - 27 + i * 18, player.y + 39, player.x - 27 + i * 18, player.y + tail + 36, i % 2 ? mint : gold, 5);
      }
    }
    if (hintFor && feature()?.kind === "fuel") line(g, player.x, bottom, 360 + laneWidth * fuelLane(), bottom - 160, mint, 5);
    vehicle(g, player.x, player.y, garage.model, car.paint, clamp(sway * .09, -.28, .28), 0, 0, age, 0, phase === 2);
    slab(g, 36, 845, 164, 51, "#091b2ecb", 12);
    slab(g, 522, 845, 162, 51, ready ? "#286652cf" : "#091b2ecb", 12);
    label(g, "Brake", 118, 872, fit, brake ? gold : trim);
    label(g, "Boost", 604, 872, fit, ready ? mint : trim);
    const marker = clamp(gap / 430, -.43, .43);
    line(g, 257, 860, 463, 860, "#8495aa", 4);
    oval(g, 360, 860, 8 * fit, 8, mint);
    oval(g, 360 + marker * 210, 860, 8 * fit, 8, danger);
    label(g, gap > 0 ? "Chasing" : "Leading", 360, 886, fit, gap > 0 ? gold : mint);
  }

  return { reward, reset, called, signal, charge, down, move, cancel, arrow, guide, hint, step, paint, instruction, failure: () => failure,
    remember: vocabulary.remember, position: () => player, impact: () => impact, word, version: () => version,
    phase: () => phase, index: () => position, t: () => time, z: () => z, speed: () => speed, x: () => x, driver: () => driver,
    fueled: () => fueled, ready: () => ready, boost: () => boost, brake: () => brake, air: () => air, landed: () => landed,
    saves: () => checkpoint, boosts: () => boosts, drafts: () => usedDraft, wet: () => wet, chosen: () => chosen };
}

export function paintAuriga(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const lift = reduced ? 0 : Math.sin(time * (4.1 + phase)) * 9;
  for (let side = -1; side <= 1; side += 2) {
    oval(g, side * 105, 29, 27, 49, "#27243c");
    oval(g, side * 105, 29, 15, 33, "#7f536a");
    line(g, side * 104, -7, side * 104, 59, boneGlow(phase), 4);
    line(g, side * 89, 43, side * 48, 67, "#c48d8b", 8);
    line(g, side * 91, -18, side * 50, -45, "#b391ac", 7);
  }
  g.fillStyle = "#58364e";
  g.beginPath();
  g.moveTo(-68, 50);
  g.quadraticCurveTo(-41, -25, 0, -29 - lift);
  g.quadraticCurveTo(41, -25, 68, 50);
  g.lineTo(41, 75);
  g.lineTo(-41, 75);
  g.closePath();
  g.fill();
  slab(g, -37, -58 - lift, 74, 58, "#a95769", 16);
  line(g, -28, -34 - lift, 28, -34 - lift, hit > .1 ? "#fff3d7" : boneGlow(phase), 7);
  line(g, -48, 21, 45, 22, "#ffb37c", 6);
  oval(g, 0, 50, 12, 12, "#ed9380");
}
function boneGlow(phase: number) { return phase === 2 ? "#f6bdff" : "#ffddaa"; }
