import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided, cue } from "./coach";
import type { GameDef, GameCtx, Round, Pt } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { glass, oval, line, ring, slab, retain, type G } from "./field";

export const escuadron: GameDef = {
  id: "escuadron",
  mechanic: "formation-shooter",
  name: { es: "Escuadrón de Palabras", en: "Word Squadron" },
  icon: "🛸",
  howto: {
    es: "Derrota a la nodriza. Atrapa la carga nombrada para activar el láser.",
    en: "Defeat the mothership. Fly into named cargo to activate the laser.",
  },
  theme: "night",
  goal: 3,
  make: (c) => guided(c, "escuadron", () => mission(c, true)),
};
// Bake the dust clouds and distant stars once. Only nearby stars scroll at flight speed.
export function galaxy(hue: number) {
  const sky = document.createElement("canvas");
  sky.width = 720;
  sky.height = 1100;
  const g = sky.getContext("2d")!;
  g.fillStyle = "#06051c";
  g.fillRect(0, 0, 720, 1100);
  let seed = 736;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.globalCompositeOperation = "lighter";
  for (let j = 0; j < 3200; j++) {
    const t = rand(),
      s = rand(),
      spread = s * s * 400;
    const x = 760 * t + (rand() - 0.5) * spread * 2,
      y = 1000 - 900 * t + Math.sin(t * 9) * 90 + (rand() - 0.5) * spread * 2;
    const radius = 6 + rand() ** 3 * 145;
    const dust = g.createRadialGradient(x, y, 0, x, y, radius);
    const color = (hue + 80 * t + rand() * 42) % 360;
    dust.addColorStop(
      0,
      "hsla(" + color + ",90%,54%," + (0.01 + rand() * 0.032) + ")",
    );
    dust.addColorStop(1, "transparent");
    g.fillStyle = dust;
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (let i = 0; i < 1750; i++) {
    const x = rand() * 720,
      y = rand() * 1100,
      r = rand() ** 6 * 1.45 + 0.28;
    oval(g, x, y, r, r, i % 3 ? "#dadbffb0" : "#ffa5dbb0");
    if (i % 41 === 0) {
      line(g, x - 5, y, x + 5, y, "#edbbff88", 1);
      line(g, x, y - 7, x, y + 7, "#acdbffbb", 1);
    }
  }
  g.globalCompositeOperation = "source-over";
  const rim = g.createRadialGradient(730, 712, 60, 730, 712, 208);
  rim.addColorStop(0, "#080621");
  rim.addColorStop(0.85, "#211344");
  rim.addColorStop(0.975, "#8945a3");
  rim.addColorStop(1, "#ffb1cf");
  g.fillStyle = rim;
  g.beginPath();
  g.arc(730, 712, 208, 0, Math.PI * 2);
  g.fill();
  for (let j = 0; j < 26; j++)
    oval(
      g,
      646 + rand() * 170,
      600 + rand() * 243,
      rand() * 48,
      rand() * 12,
      "#100a3233",
    );
  return sky;
}

// Symmetric armour panels, intakes, glass and individual engine plumes.
export function sprite(kind: number) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  g.translate(128, 128);
  g.scale(2, 2);
  const tint = ["#18e3ff", "#ffb233", "#ee477d", "#56e8c9", "#f76f42"][kind];
  const trim = ["#3153bd", "#b34747", "#78277c", "#116ba2", "#892b75"][kind];
  function plate(color: string, ...xy: number[]) {
    g.beginPath();
    for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = "#100c36";
    g.lineWidth = 1.4;
    g.stroke();
  }
  const metal = g.createLinearGradient(-18, 0, 18, 0);
  ["#302661", tint, "#fff9e7", tint, trim].forEach((c, i) =>
    metal.addColorStop(i / 4, c),
  );
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    if (kind === 0) {
      plate(
        trim,
        4,
        -23,
        19,
        0,
        40,
        12,
        49,
        -15,
        55,
        30,
        29,
        26,
        14,
        42,
        3,
        31,
      );
      plate("#e4edff", 6, -14, 47, 18, 24, 14, 13, 27);
      plate(tint, 27, 10, 44, -14, 49, 17);
      plate("#ff984b", 31, 4, 35, -32, 41, 6, 37, 21);
      plate("#4457a8", 12, 13, 23, 21, 21, 39, 13, 39);
    } else {
      const tip = kind === 1 ? -41 : kind === 2 ? 18 : kind === 3 ? -12 : -26;
      plate(trim, 8, 15, 29, -22, 55, tip, 49, 12, 29, 34, 11, 22);
      plate(tint, 11, 4, 26, -26, 55, tip, 39, 0, 26, 14);
      plate("#fff0b2", 18, -5, 31, -30, 51, tip, 31, -12);
      plate(tint, 18, 14, 48, 9, 30, 25);
      plate(trim, 9, -9, 24, 19, 17, 39, 14, 21);
      oval(g, 35, 1, 7, 7, "#231845");
      oval(g, 35, 1, 4, 4, "#ffe889");
      if (kind === 4) {
        plate("#e4d7ff", 31, 11, 53, 0, 46, 32, 39, 39);
        oval(g, 40, 25, 4, 7, "#ff5259");
      }
    }
    g.restore();
  }
  if (kind === 0) plate("#bedafa", 0, -57, 17, -3, 12, 33, -12, 33, -17, -3);
  oval(g, 0, 0, 18, kind ? 26 : 32, "#131437");
  g.fillStyle = metal;
  g.beginPath();
  g.ellipse(0, 0, 16, kind ? 24 : 30, 0, 0, Math.PI * 2);
  g.fill();
  oval(g, 0, -3, 12, 17, "#191334");
  oval(g, 0, -6, 9, 12, kind ? "#ff665b" : "#06d6fd");
  oval(g, -2, -11, 5, 5, "#fff8e9");
  if (kind) plate("#ffc964", 0, 37, -8, 17, 0, 21, 8, 17);
  return cv;
}

// One sector controls the staging lanes, raid geometry, and cargo equipment.
const sectors = [
  { name: "Pórtico de la Flota", hue: 226, tint: "#89edff", fleet: [63, 63, 63, 63], sway: 49, bend: 0, dive: 78, raid: 0, cargo: "Láser prolongado", gear: "long", cannon: 0 },
  { name: "Fosas de la Duda", hue: 325, tint: "#ffb0d4", fleet: [63, 45, 30, 42], sway: 35, bend: 32, dive: 105, raid: 1, cargo: "Disparo quíntuple", gear: "spread", cannon: 1 },
  { name: "La Brecha del Alba", hue: 37, tint: "#ffe394", fleet: [63, 55, 45, 51], sway: 26, bend: -38, dive: 59, raid: 2, cargo: "Escudo de pulso", gear: "pulse", cannon: 2 },
  { name: "Columnas de las Nubes", hue: 188, tint: "#94f4ee", fleet: [63, 27, 54, 45], sway: 61, bend: 25, dive: 72, raid: 3, cargo: "Blindaje temporal", gear: "armor", cannon: 0 },
  { name: "Cruce de los Escoltas", hue: 290, tint: "#efd0ff", fleet: [63, 42, 21, 51], sway: 46, bend: -24, dive: 121, raid: 1, cargo: "Escolta de reserva", gear: "wing", cannon: 2 },
  { name: "Pliegue del Torbellino", hue: 144, tint: "#a7f4b0", fleet: [63, 51, 45, 30], sway: 55, bend: 40, dive: 89, raid: 2, cargo: "Flota inmovilizada", gear: "freeze", cannon: 1 },
  { name: "Arco de las Dos Alas", hue: 204, tint: "#b4d7ff", fleet: [63, 45, 63, 21], sway: 64, bend: -41, dive: 94, raid: 3, cargo: "Pulso de precisión", gear: "focus", cannon: 2 },
  { name: "Naufragios del Silencio", hue: 10, tint: "#ffb798", fleet: [63, 54, 27, 51], sway: 30, bend: 48, dive: 104, raid: 0, cargo: "Cargamento más lento", gear: "slow", cannon: 1 },
  { name: "Anillo de las Sombras", hue: 268, tint: "#d6b0ff", fleet: [63, 51, 63, 45], sway: 67, bend: -48, dive: 118, raid: 2, cargo: "Cañones gemelos", gear: "twin", cannon: 0 },
  { name: "Flota de Destrucción", hue: 348, tint: "#fff09d", fleet: [63, 63, 51, 63], sway: 57, bend: 53, dive: 110, raid: 3, cargo: "Rayo de asedio", gear: "siege", cannon: 2 },
];
const sides = [-1, 1] as const;
const beamInks = ["#ffffe6", "#ffb52b", "#ff721780", "#ff4c192a"];
type Unit = {
  x: number;
  y: number;
  row: number;
  col: number;
  hp: number;
  kind: number;
  flash: number;
  dive: number;
  startX: number;
  wingman?: Unit;
  leader?: Unit;
  fast?: boolean;
  rank?: number;
};
type Shot = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  enemy: boolean;
  grazed?: boolean;
  manual?: boolean;
};

export function mission(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const sector = sectors[Math.min(10, Math.max(1, level)) - 1];
  const gear = sector.gear;
  const units: Unit[] = [],
    shots: Shot[] = [];
  const waves = level >= 7 ? 5 : 4;
  const bossMax = 68 + level * 5;
  let sky: HTMLCanvasElement | undefined,
    ships: HTMLCanvasElement[] = [];
  let railX = 0,
    railClock = 0,
    railStyle = 0,
    nativePhase = 0,
    cargoFlash = 0,
    slower = false,
    slowNext = false,
    pulse = 0;
  const railPeriod = level >= 8 ? 3.75 : 5;
  let t = 0,
    wave = 0,
    age = 0,
    transition = 0,
    fire = 0,
    volley = 1.8,
    dive = 4,
    laser = 0,
    shield = 3,
    immune = 0;
  let score = 0,
    respawn = 0,
    victory = 0,
    wing = false,
    captured = false,
    rescues = 0,
    raids = 0,
    passed = 0,
    combo = 0,
    bonus = 0;
  let carrier: Unit | undefined;
  const challenge = () => wave % 3 === 0 && !boss();
  let code: Round | undefined,
    freeze = 0,
    drift = 0,
    focus = 0,
    manual = 0,
    rescuedThisWave = false,
    rank = 0,
    mult = 1,
    pending = false,
    aimed = 0,
    landed = 0,
    perfect = 0,
    escapes = 0,
    blitz = 0,
    tagged = 0,
    deflected = 0,
    burst = 0;
  let entry: Unit | undefined,
    beacon: Unit | undefined,
    repeat: Round | undefined;
  let beat = -1,
    turn = 0,
    entryHits = 0,
    stops = 0;
  function sweep() {
    if (wave < 4 || challenge() || boss() || age < 2.65 || freeze > 0) return;
    const frame = Math.floor((age - 2.65) * 1.17);
    if (frame === beat && beacon && beacon.hp > 0 && !beacon.dive) return;
    beat = frame;
    beacon = undefined;
    for (let i = 0; i < units.length; i++) {
      const u = units[(turn + i) % units.length];
      if (u.hp > 0 && !u.dive && u !== carrier && !u.fast && !u.wingman) {
        beacon = u;
        turn = (turn + i + 1) % units.length;
        break;
      }
    }
  }
  const ord = [T.wingFirst, T.wingSecond, T.wingThird];
  const debris = new Set<number>();
  function precision() {
    if (respawn > 0 || victory) return;
    if (focus >= 4) {
      focus = 0;
      burst = 0.65;
      immune = 1.5;
      c.sfx("jump");
      for (const b of shots) if (b.enemy) b.y = 1100;
    }
    manual = 0.32;
    fire = 0;
  }
  function banner(u: Unit) {
    if (!code || boss()) return;
    const w = code.target,
      other = code.options.find((v) => v !== w) ?? w;
    if (u === carrier && captured) return u.dive && u.dive < 2.45 ? w : other;
    if (challenge()) return (u.col + u.row + wave) % 2 ? w : other;
    if (u.wingman || u.fast) return w;
    if (age < 2.65 && u === entry) return w;
    if (u === beacon && !u.dive && freeze <= 0)
      return beat % 2 === 0 ? w : other;
  }
  let x = 360,
    y = 902,
    tx = x,
    ty = y,
    lean = 0;
  let drag: Pt | undefined;
  const boss = () => wave > waves;
  function spawn() {
    wave++;
    entry = beacon = undefined;
    turn = 0;
    beat = -1;
    if (radio && !boss() && !rd && !repeat) {
      cue(c, "Shoot the matching ship");
      code = c.round(3, { mode: "w2p" });
    }
    rank = 0;
    mult = 1;
    railX = railClock = nativePhase = 0;
    aimed = 0;
    landed = 0;
    rescuedThisWave = false;
    drift = 0;
    freeze = 0;
    if (challenge()) shots.length = 0;
    carrier = undefined;
    combo = 0;
    age = 0;
    volley = 1.65;
    dive = 3.2;
    const rows = boss()
      ? 1
      : challenge()
        ? 2
        : 3 + Number(wave >= 2 || level >= 4);
    const cols = boss() ? 1 : 6;
    const entryCol = (level + wave * 3) % 6;
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        const mask = sector.fleet[r];
        const slot = wave % 2 === 0 ? cols - k - 1 : k;
        if (!boss() && !challenge() && !(mask & (1 << slot)) && !(r === 1 && k === entryCol)) continue;
        units.push({
          x: 360,
          y: 175,
          col: k,
          row: r,
          kind: boss() ? 4 : 1 + ((r + wave - 1) % 3),
          hp: boss() ? bossMax : 1 + Number(wave >= 3 && r === 0),
          flash: 0,
          dive: 0,
          startX: 0,
        });
      }
    if (boss()) {
      shield = 3;
      immune = 2.6;
    }
    if (!boss() && !challenge()) {
      entry = units.find(u => u.row === 1 && u.col === entryCol);
    }
    pending = !boss() && !challenge();
    if (!boss() && !challenge()) {
      for (let i = 0; i < 3; i++) {
        const u = units[i * 2];
        u.rank = i;
        u.hp += 1;
      }
    }
    if (wave === 1 || (captured && !boss() && !challenge())) {
      carrier = units[3];
      carrier.hp = 6;
      if (captured) {
        carrier.dive = 0.01;
        carrier.startX = 343;
        carrier.y = 224;
        carrier.hp = 2;
      }
    }
  }
  function mothershipX(at: number) {
    const rate = 0.95 + level * 0.018 + nativePhase * 0.1;
    const motion = Math.sin(at * rate);
    return 360 + motion * (196 + sector.bend * 0.22) +
      (sector.raid === 2 ? Math.sin(at * rate * 2) * 24 : 0);
  }
  const railCount = () => railStyle === 0 ? 1 : railStyle === 1 ? 2 : 3;
  const railWidth = () => railStyle === 0 ? 40 : 30;
  function railLane(i: number) {
    if (railStyle === 0) return railX;
    if (railStyle === 1) return railX + (i * 2 - 1) * 75;
    return i === 0 ? 116 : i === 1 ? clamp(railX, 283, 437) : 603;
  }
  function railClips(x: number, buffer = 0) {
    for (let i = 0; i < railCount(); i++)
      if (Math.abs(x - railLane(i)) < railWidth() + buffer) return true;
    return false;
  }
  function avoidRail(aim: number) {
    if (!railX || railClock >= 1.6 || !railClips(aim, 20)) return aim;
    for (let d = 18; d <= 216; d += 18) {
      if (aim - d >= 50 && !railClips(aim - d, 20)) return aim - d;
      if (aim + d <= 670 && !railClips(aim + d, 20)) return aim + d;
    }
    return aim;
  }
  function steer(X: number, Y: number) {
    tx = clamp(X, 50, 670);
    ty = clamp(Y, 590, 935);
  }
  function explode() {
    c.fx.burst(x, y, "#ff8b39", 24);
    c.fx.burst(x, y, "#fff3b8", 10);
    wing = false;
    respawn = 0.72;
    immune = 3;
    laser = pulse = 0;
    shield = 3;
  }
  let rd: Round | undefined,
    py = 0,
    next = c.goal > 5 ? 2.1 : 2.65,
    charge = 0,
    correction = 0,
    skipped = 0;
  spawn();
  const lane = (i: number) => 120 + 240 * i;
  function pickup() {
    slower = slowNext;
    slowNext = false;
    if (repeat) {
      rd = repeat;
      repeat = undefined;
      const w = rd.target;
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
      c.say(w.es);
    } else rd = c.round(3);
    code = rd;
    debris.clear();
    py = 464;
    // The session handles first exposures, picture clues and spoken-only prompts.
  }
  function collect(i: number) {
    if (!rd) return;
    const ok = rd.options[i] === rd.target;
    // One collision always deals one hit, including the first exposure.
    // Soft grading keeps the session from also charging a second life.
    c.answer(ok, x, y, rd.target, true);
    if (ok) {
      laser = gear === "long" ? 6.2 : 4.8;
      shield = 3;
      immune = gear === "armor" ? 3.6 : 1.4;
      cargoFlash = 1.35;
      switch (gear) {
        case "pulse": pulse = 3.2; break;
        case "wing": if (!captured) wing = true; break;
        case "freeze": freeze = Math.max(freeze, 2.85); break;
        case "focus": focus = 4; break;
        case "slow": slowNext = true; break;
      }
      c.fx.burst(x, y, sector.tint, 36);
      c.fx.burst(x, y, "#fff4c0", 22);
      c.sfx("win");
      charge = Math.min(c.progress, c.goal);
      const word = rd.target;
      rd = undefined;
      next = c.goal > 5 ? 2.1 : 2.65;
      for (const s of shots) if (s.enemy) s.y = 1100;
      c.setPrompt({
        say: word.es,
        es: word.es,
        emoji: word.emoji,
        en: word.en,
      });
    } else {
      explode();
      repeat = rd;
      correction = 2.25;
      next = 3.2;
      c.setPrompt({
        say: rd.target.es,
        es: rd.target.es,
        en: rd.target.en,
        emoji: rd.target.emoji,
      });
    }
  }
  function hit(u: Unit, damage: number) {
    if (u.hp <= 0 || u.y < 185) return;
    if (u === entry && age < 0.65) return;
    const token = banner(u);
    if (u === carrier && captured && radio && token !== code?.target) return;
    if (u === carrier && !captured && age < 3.2) return;
    if (u === carrier && captured && !u.dive) return;
    u.hp = Math.max(boss() && radio && charge < c.goal ? 1 : 0, u.hp - damage);
    u.flash = 0.09;
    if (boss() && level === 10 && u.hp > 0) {
      const phase = Number(u.hp < bossMax * 0.67) + Number(u.hp < bossMax * 0.32);
      if (phase > nativePhase) {
        nativePhase = phase;
        railX = 0;
        railClock = railPeriod - 1.2;
        c.fx.burst(u.x, u.y, sector.tint, 48);
        c.sfx("jump");
      }
    }
    if (!u.hp) {
      if (u.leader?.hp && u.leader.dive) {
        u.leader.fast = true;
        fireAt(u.leader);
        blitz++;
      }
      if (u.wingman?.hp && u.wingman.dive) {
        u.wingman.dive = 0;
        u.wingman.leader = undefined;
        deflected++;
      }
      if (u.rank !== undefined) {
        if (rank === u.rank) {
          rank++;
          mult++;
          pending = true;
          if (rank === 3) {
            shield = 3;
            score += 900;
          }
        } else mult = 1;
      }
      if (token && token === code?.target) {
        tagged++;
        score += 150 * mult;
        if (u === entry && age < 2.65) {
          entryHits++;
          focus = Math.min(4, focus + 2);
          c.fx.burst(u.x, u.y, "#ffe16a", 26);
          c.fx.popup(u.x, u.y, "◎ +2", "#ffdc51");
        }
        if (u === beacon && !u.dive && freeze <= 0) {
          stops++;
          c.fx.burst(u.x, u.y, "#81ffff", 32);
          freeze = 2.45;
          c.sfx("tick");
        }
      }
      if (u === carrier && captured) {
        rescuedThisWave = true;
        carrier = undefined;
        captured = false;
        wing = true;
        shield = 3;
        rescues++;
        immune = 2;
        c.fx.burst(x, y, "#8bfaff", 21);
      }
      if (challenge()) {
        if (!radio || (token && token === code?.target)) score += ++combo * 35;
      } else score += (boss() ? 1000 : 100) * mult;
      if (units.length % 8 === 1 && !boss()) shield = Math.min(3, shield + 1);
      c.fx.burst(u.x, u.y, boss() ? "#ffb437" : "#47e4ff", boss() ? 36 : 9);
      c.sfx("pop");
    }
  }
  function danger() {
    if (immune > 0 || respawn > 0 || victory) return;
    immune = 1.95;
    if (wing) {
      wing = false;
      c.fx.burst(x + 56, y, "#ffce69", 12);
      return;
    }
    if (--shield === 0) {
      c.hurt(x, y);
      explode();
    } else {
      c.fx.burst(x, y, "#6bdcff", 9);
      c.sfx("tick");
    }
  }
  function fireAt(u: Unit) {
    const a = Math.atan2(x - u.x, y - u.y),
      fan = boss() || wave >= 3 ? 1 : 0;
    for (let j = -fan; j <= fan; j++) {
      const angle = a + j * 0.32;
      shots.push({
        x: u.x,
        y: u.y + 24,
        vx: Math.sin(angle) * 189,
        vy: Math.cos(angle) * 189,
        enemy: true,
      });
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    if (victory) {
      victory += dt;
      y -= dt * 465;
      if (victory >= 1.7) c.finish(true);
      return;
    }
    age += dt;
    manual -= dt;
    burst -= dt;
    pulse -= dt;
    cargoFlash -= dt;
    freeze -= dt;
    if (freeze <= 0) drift += dt;
    sweep();
    if (
      pending &&
      age > 1.25 &&
      rank < 3 &&
      !rd &&
      !challenge() &&
      next > 1.15 &&
      radio
    ) {
      pending = false;
      const ordinal = rank, squad = wave;
      (c.say as (text: string, done: () => void, valid: () => boolean) => void)(
        ord[ordinal], () => {}, () => !c.over && wave === squad && rank === ordinal,
      );
    }

    // The same lane offsets are used to project the warning, dodge and hit.
    if (boss() && level >= 3) {
      railClock += dt;
      if (railClock >= railPeriod) {
        railClock -= railPeriod;
        railX = sector.cannon === 1 ? clamp(x, 140, 580) : x;
        railStyle = level === 10 ? nativePhase : sector.cannon;
      }
    }
    laser -= dt;
    immune -= dt;
    fire -= dt;
    if (respawn > 0) {
      respawn -= dt;
      if (respawn <= 0) {
        x = tx = 360;
        y = ty = 900;
      }
    } else {
      const dx = +c.held("right") - +c.held("left"),
        dy = +c.held("down") - +c.held("up");
      if (dx || dy) steer(x + dx * dt * 520, y + dy * dt * 520);
      const step = Math.min(1, (dt * 880) / (Math.hypot(tx - x, ty - y) || 1));
      lean +=
        (clamp((tx - x) * 0.006, -0.32, 0.32) - lean) * Math.min(1, dt * 12);
      x += (tx - x) * step;
      y += (ty - y) * step;
      const waiting =
        rd &&
        !correction &&
        py < y &&
        rd.options.some((_, i) => !debris.has(i) && Math.abs(lane(i) - x) < 79);
      if (fire <= 0 && (!waiting || manual > 0)) {
        fire = laser > 0 ? 0.09 : 0.16;
        if (challenge()) aimed += wing ? 2 : 1;
        shots.push({
          x,
          y: y - 43,
          vx: 0,
          vy: -920,
          enemy: false,
          manual: manual > 0,
        });
        if (wing)
          shots.push({ x: x + 56, y: y - 15, vx: 0, vy: -920, enemy: false });
        if (laser > 0 && gear === "twin") {
          for (const sign of sides)
            shots.push({ x: x + sign * 70, y: y - 36, vx: 0, vy: -1040, enemy: false });
        }
        if (laser > 0)
          for (let j = 0; j < 2 + 2 * Number(gear === "spread" || gear === "siege"); j++) {
            const sign = j % 2 ? 1 : -1;
            const outer = j >= 2;
            shots.push({
              x: x + sign * (outer ? 50 : 30),
              y: y - 20,
              vx: sign * (outer ? 405 : 240),
              vy: -820,
              enemy: false,
            });
          }
      }
    }
    if (railX && railClock >= 1.2 && railClock < 1.6 && railClips(x))
      danger();
    if (correction > 0) {
      correction -= dt;
      if (correction <= 0) rd = undefined;
    } else if (rd) {
      py += dt * (slower ? 108 : 121);
      if (respawn <= 0)
        for (let i = 0; i < rd.options.length; i++) {
          if (!debris.has(i) && Math.hypot(x - lane(i), y - py) < 67) {
            collect(i);
            break;
          }
        }
      if (py > 1070 && rd) {
        repeat = rd;
        skipped++;
        rd = undefined;
        next = 1.25;
      }
    }
    if (radio && !rd && charge < c.goal && !challenge() && (next -= dt) <= 0 &&
        !(entry?.hp && age < 2.65))
      pickup();
    if (transition > 0) {
      transition -= dt;
      if (transition <= 0) spawn();
    }
    for (const u of units) {
      u.flash -= dt;
      const descent = Math.max(0, 1 - age / 1.25) ** 2;
      if (challenge()) {
        const q = (age - u.col * 0.37 - u.row * 1.7) / 4.8;
        u.x = 360 + (u.row ? 1 : -1) * 268 * Math.sin(q * 7.6);
        u.y = 104 + q * 620;
        if (q < 0) u.y = 70;
        if (q > 1) {
          u.hp = 0;
          passed++;
        }
      } else if (u.dive > 0) {
        u.dive += dt;
        u.y += dt * (u.fast ? 355 : 205 + sector.raid * 9);
        const side = u.startX < 360 ? 1 : -1;
        const turn = u.dive * (sector.raid === 2 ? 4.4 : 3);
        const flight = sector.raid === 1 ? side * (1 - Math.cos(turn)) * 0.7 :
          sector.raid === 3 ? side * Math.sin(turn) * Math.cos(turn * 0.28) : Math.sin(turn);
        u.x = clamp(u.startX + flight * sector.dive, 34, 686);
        if (Math.hypot(u.x - x, u.y - y) < 50) danger();
        if (u.y > 1050) {
          u.dive = 0;
          u.fast = false;
          u.leader = undefined;
          u.wingman = undefined;
          if (u === carrier && captured) {
            u.hp = 0;
            escapes++;
            carrier = undefined;
          }
        }
      } else if (boss()) {
        u.x = mothershipX(age);
        u.y = 355 + 32 * Math.sin(age * 2) - descent * 305;
      } else {
        const spread = (u.col - 2.5) / 2.5;
        const shape = (wave % 3 === 2 ? Math.abs(spread) * 68 : 0) +
          sector.bend * (sector.raid % 2 ? spread : spread ** 2) * (u.row % 2 ? -0.65 : 1);
        const arc = clamp(
          1 - (age - (sector.raid % 2 ? 5 - u.col : u.col) * 0.115 - u.row * 0.21) / 1.38,
          0,
          1,
        );
        u.x =
          360 +
          (u.col - 2.5) * 103 +
          Math.sin(drift * (wave >= 4 ? 2.35 : 1.45) + u.row * 0.22) * sector.sway +
          (u.row % 2 ? 1 : -1) *
            Math.sin(arc * Math.PI * 2) *
            (wave % 2 ? 168 : 242 * arc);
        u.x = clamp(u.x, 40, 680);
        u.y =
          274 +
          u.row * 67 +
          shape -
          arc ** 4 * (237 + u.row * 67) +
          Math.sin(arc * Math.PI * (wave % 2 ? 4 : 2)) * 85 +
          Math.sin(drift * 3 + u.col) * 7;
        if (u === entry && age < 2.65) {
          // Blend the moving courier into its formation slot at the end of the loop.
          const q = clamp((age - 0.18) / 2.47, 0, 1),
            angle = q * Math.PI * 2;
          const radius = wave % 2 ? 1 : 1 - q * 0.74;
          const blend = 1 - q * q * q;
          const side = u.col < 3 ? -1 : 1;
          u.x += (360 + side * 245 * radius * Math.sin(angle) - u.x) * blend;
          u.y +=
            (384 +
              radius *
                119 *
                Math.sin(
                  angle * (wave % 2 ? 2 : 1) + Math.PI * (wave % 2 ? 0 : 0.5),
                ) -
              305 * Math.max(0, 1 - age * 2.2) -
              u.y) *
            blend;
        }
      }
      if (
        u === carrier &&
        !captured &&
        age > 2.15 &&
        age < 3.2 &&
        Math.abs(x - u.x) < 74
      ) {
        captured = true;
        u.hp = 2;
        shield = Math.max(1, shield - 1);
        c.sfx("flip");
        c.fx.burst(x, y, "#dfb4ff", 8);
      }
      if (laser > 0 && Math.abs(u.x - x) < (boss() ? 101 : gear === "siege" ? 65 : 44) && u.y < y)
        hit(u, dt * (gear === "siege" ? 7 : 5));
    }
    retain(units, (u) => u.hp > 0);
    if (units.length && !challenge()) {
      if ((volley -= dt) <= 0) {
        volley = boss() ? 1.55 : 1.65 - level * 0.045;
        fireAt(units[Math.floor(Math.random() * units.length)]);
      }
      if (!boss() && (dive -= dt) <= 0) {
        dive = 4.7 - level * 0.19;
        raids++;
        let leader = units[0];
        for (let i = units.length - 1; i >= 0; i--) {
          const u = units[i];
          if (!u.dive && u !== carrier) {
            leader = u;
            break;
          }
        }
        const mate = units.find(
          (a) =>
            a !== leader && a !== carrier && !a.dive && a.row === leader.row,
        );
        if (mate) {
          leader.wingman = mate;
          mate.leader = leader;
        }
        for (const u of units)
          if (!u.dive && (u === leader || u === carrier || u === mate)) {
            u.dive = 0.01;
            u.startX = u.x;
          }
      }
    }
    for (const s of shots) {
      s.x += dt * s.vx;
      s.y += dt * s.vy;
      if (!s.enemy && s.manual && rd && correction <= 0) {
        for (let i = 0; i < rd.options.length; i++)
          if (!debris.has(i) && Math.hypot(s.x - lane(i), s.y - py) < 49) {
            debris.add(i);
            s.y = 0;
            c.fx.burst(lane(i), py, "#ffda86", 14);
            break;
          }
      }
      if (s.enemy) {
        const near = Math.hypot(s.x - x, s.y - y);
        if (pulse > 0 && near < 121) {
          s.y = 1100;
          continue;
        }
        if (!s.grazed && near > 29 && near < 60 && s.y > y && immune <= 0) {
          s.grazed = true;
          focus = Math.min(4, focus + 1);
          score += 40;
          c.sfx("tick");
        }
        if (
          Math.hypot(s.x - x, s.y - y) < 24 ||
          (wing && Math.hypot(s.x - x - 56, s.y - y) < 20)
        ) {
          danger();
          s.y = 1100;
        }
      } else
        for (let i = units.length - 1; i >= 0; i--) {
          const u = units[i];
          if (
            u.y > 184 &&
            u.hp &&
            Math.abs(s.x - u.x) < (boss() ? 93 : 38) &&
            Math.abs(s.y - u.y) < (boss() ? 67 : 33)
          ) {
            if (challenge() && s.vx === 0) landed++;
            hit(u, 1);
            s.y = 0;
            break;
          }
        }
    }
    retain(shots, (s) => s.y > 165 && s.y < 1050 && s.x > -20 && s.x < 740);
    retain(units, (u) => u.hp > 0);
    if (!units.length && transition <= 0) {
      if (boss()) {
        victory = 0.01;
        shots.length = 0;
        c.sfx("good");
      } else {
        if (challenge())
          perfect = Math.min(
            100,
            Math.round((100 * landed) / Math.max(1, aimed)),
          );
        if (challenge() && combo >= 6) {
          bonus = combo;
          score += perfect * combo;
          c.extraCoins += combo;
          shield = 3;
          c.fx.burst(x, y, "#ffc075", 25);
        }
        transition = 1.1;
      }
    }
  }
  function label(
    g: G,
    str: string,
    X: number,
    Y: number,
    size: number,
    color = "#fff",
    width = 670,
  ) {
    g.fillStyle = color;
    g.font = "800 " + size + "px system-ui";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(str, X, Y, width);
  }
  function draw(g: G) {
    if (!sky) {
      sky = galaxy(sector.hue);
      ships = [0, 1, 2, 3, 4].map(sprite);
    }
    g.fillStyle = "#08031e";
    g.fillRect(0, 0, 720, 1000);
    const shift = (t * 9) % 1100;
    g.drawImage(sky, 0, shift);
    g.drawImage(sky, 0, shift - 1100);
    horizon(g, c, 0.57);
    for (let i = 0; i < 64; i++) {
      const X = (i * 337) % 720,
        Y = (i * 211 + t * (42 + (i % 5) * 26)) % 1000;
      line(g, X, Y, X, Y + 3 + (i % 6), "#caf4ff99", 1.7);
    }
    if (laser > 0 && respawn <= 0) {
      g.save();
      g.globalCompositeOperation = "lighter";
      for (let i = 3; i >= 0; i--)
        line(
          g,
          x,
          214,
          x,
          y - 30,
          beamInks[i],
          10 + i * i * 6 + Math.sin(t * 63) * 3,
        );
      for (let i = 0; i < 18; i++) {
        const a = y - 50 - i * 34;
        line(
          g,
          x + Math.sin(i * 71 + t * 36) * 21,
          a,
          x + Math.sin((i + 1) * 71 + t * 36) * 21,
          a - 34,
          "#fff1ad",
          3,
        );
      }
      g.restore();
    }
    if (railX && railClock < 1.6 && !victory) {
      const firing = railClock >= 1.2;
      for (let i = 0; i < railCount(); i++) {
        const lane = railLane(i);
        const width = railWidth();
        line(g, lane, 410, lane, 1000, firing ? "#ff1754" : "#ff234450", width * 2);
        line(g, lane, 410, lane, 1000, firing ? "#ffffcf" : "#ff5a72", firing ? 15 : 3);
        if (!firing) label(g, "!", lane, 535, 36, "#ffe566");
      }
    }
    for (const u of units) {
      const w = boss() ? 242 : 91;
      g.save();
      g.translate(u.x, u.y);
      g.rotate(
        u.dive ? Math.sin(u.dive * 3) * 0.32 : Math.sin(t * 3 + u.col) * 0.07,
      );
      if (u === carrier) {
        ring(g, 0, 0, 49, "#c993ff");
        if (captured) g.drawImage(ships[0], -26, -90, 52, 52);
        else if (age > 1.6 && age < 3.2) {
          g.fillStyle = "#af6aff50";
          g.beginPath();
          g.moveTo(0, 28);
          g.lineTo(-105, 780);
          g.lineTo(105, 780);
          g.fill();
        }
      }
      g.drawImage(ships[u.kind], -w / 2, -w / 2, w, w);
      if (radio && u.rank !== undefined) {
        slab(g, -40, -39, 80, 23, u.rank === rank ? "#936021" : "#251947", 8);
        label(
          g,
          ord[u.rank],
          0,
          -28,
          17,
          u.rank === rank ? "#ffe674" : "#fff",
          78,
        );
      }
      if (u.flash > 0) oval(g, 0, 0, w * 0.22, w * 0.22, "#fff9b7aa");
      g.restore();
    }
    if (boss() && radio && charge < c.goal && units.length) {
      const u = units[0];
      ring(g, u.x, u.y, 111, "#6ffffb");
      label(g, "◆ " + charge + " / " + c.goal, u.x, u.y + 124, 24, "#a4fcff");
    }
    if (code)
      for (const u of units) {
        const w = banner(u);
        if (
          w &&
          u.y > 233 &&
          u.y < 974 &&
          ((u === beacon && !u.dive) || (u === entry && age < 2.65))
        )
          ring(
            g,
            u.x,
            u.y,
            41 + 5 * Math.sin(age * 13),
            u === entry && age < 2.65 ? "#ffdb77" : "#95fff9",
          );
        if (w && u.y > 233 && u.y < 974)
          c.item(g, w, code.mode, u.x, u.y, 63, {
            hl: +(c.hintOn && code.target === w),
          });
      }
    if (rd && correction <= 0) {
      for (let i = 0; i < rd.options.length; i++) {
        if (debris.has(i)) continue;
        const X = lane(i),
          hint = c.hintOn && rd.target === rd.options[i];
        line(g, X, py - 90, X, py, "#84edf888", 10);
        ring(g, X, py, 57, "#42f7ff55");
        g.save();
        g.translate(X, py);
        g.rotate(t * 2);
        for (let j = 0; j < 2; j++) {
          ring(g, 0, 0, 58, hint ? "#ffcf4e" : "#6cf4ff", 0.32);
          oval(g, 0, -58, 6, 6, "#fff");
          g.rotate(Math.PI);
        }
        g.restore();
        c.item(g, rd.options[i], rd.mode, X, py, 88, { hl: +hint });
      }
    }
    for (const s of shots) {
      if (s.enemy) {
        oval(g, s.x, s.y, 19, 19, "#ff20403f");
        oval(g, s.x, s.y, 12, 12, "#f21a40");
        oval(g, s.x, s.y, 7, 7, "#fff797");
      } else {
        line(g, s.x, s.y, s.x, s.y + 32, "#16dfff99", 11);
        line(g, s.x, s.y, s.x, s.y + 30, "#eeffff", 4);
      }
    }
    if (respawn <= 0) {
      g.save();
      g.translate(x, y);
      g.rotate(lean);
      for (const X of [-18, 18]) {
        const length = 54 + Math.sin(t * 44) * 11;
        oval(g, X, 45, 10, length * 0.4, "#1c88ff99");
        oval(g, X, 41, 5, length * 0.27, "#a1ffff");
      }
      if (pulse > 0) ring(g, 0, 0, 121, "#baf9ff");
      if (immune > 0) {
        oval(g, 0, 0, 60, 60, "#33eaff33");
        ring(g, 0, 0, 60, "#9cffff");
      }
      if (wave === 1 && !captured && !wing && age < 3.2)
        g.drawImage(ships[0], -79, 4, 51, 51);
      if (wing) g.drawImage(ships[0], 22, -29, 70, 70);
      g.drawImage(ships[0], -60, -60, 120, 120);
      g.restore();
    } else {
      ring(g, x, y, (0.75 - respawn) * 155, "#ff9947");
      oval(g, x, y, respawn * 76, respawn * 76, "#ffbe4699");
    }
    if (burst > 0) ring(g, x, y, (0.66 - burst) * 900, "#75ffff");
    glass(g, 10, 884, 104, 106, focus === 4 ? "#278a95" : "#201849cc", 28);
    label(g, focus === 4 ? "⚡" : "◎", 62, 925, 44);
    label(g, focus + "/4", 62, 967, 23);
    if (freeze > 0) label(g, "❄ " + freeze.toFixed(1), 361, 251, 24, "#8cffff");
    if (rd && correction > 0) {
      slab(g, 118, 467, 484, 128, "#120d30ee", 25);
      c.item(g, rd.target, rd.target.emoji ? "w2p" : "w2e", 230, 531, 85);
      label(g, rd.target.es, 440, 507, 34, "#ffdd75", 280);
      label(g, rd.target.en, 440, 551, 26, "white", 280);
    }
    slab(g, 14, 176, 692, 51, "#100d2bea", 18);
    label(
      g,
      boss() ? "NODRIZA" : "OLA " + wave + " / " + waves,
      110,
      202,
      25,
      "#9df6fc",
    );
    label(
      g,
      challenge()
        ? Math.min(100, Math.round((100 * landed) / Math.max(1, aimed))) + "%"
        : wing
          ? "×2"
          : captured
            ? "SOS"
            : "×" + mult,
      278,
      202,
      25,
      "#ffd06d",
    );
    for (let i = 0; i < 3; i++)
      slab(g, 373 + 31 * i, 194, 25, 15, i < shield ? "#58edff" : "#443657", 6);
    label(g, String(score).padStart(6, "0"), 587, 202, 26, "#e2eaff");
    if (boss() && units.length) {
      slab(g, 120, 235, 480, 12, "#36204e", 5);
      slab(g, 120, 235, (480 * units[0].hp) / bossMax, 12, "#ff4385", 5);
    }
    if (
      t < 1.45 ||
      transition > 0 ||
      victory ||
      (boss() && age < 1.45) ||
      (challenge() && age < 1.15)
    ) {
      const msg = victory
        ? "¡SECTOR LIBRE!"
        : transition > 0
          ? challenge()
            ? perfect + "%  ·  ◆ " + combo
            : "OLA SUPERADA"
          : boss()
            ? "NAVE NODRIZA"
            : challenge()
              ? "BONUS"
              : "ARRASTRA PARA VOLAR";
      slab(g, 113, 531, 494, 64, "#0e092dcd", 20);
      label(g, msg, 360, 563, 32, "#e5faff");
    }
    if (laser > 0) {
      const width = 100 * laser;
      slab(g, 360 - width / 2, 978, width, 8, "#ffe661", 4);
      if (cargoFlash > 0) {
        ring(g, x, y, 46 + (1.35 - cargoFlash) * 85, sector.tint);
        slab(g, 151, 855, 418, 55, "#131639e8", 13);
        label(g, sector.cargo, 360, 882, 28, sector.tint);
      }
    }
  }
  onSurge(c, () => {
    for (const shot of shots) if (shot.enemy) shot.y = 1100;
    laser = 4.8;
    shield = 3;
  });
  return {
    update,
    draw,
    act: precision,
    down(p: Pt) {
      if (p.x < 115 && p.y > 880) {
        precision();
        return;
      }
      drag = p;
      steer(p.x, p.y - 62);
    },
    move(p: Pt) {
      if (drag) {
        steer(tx + (p.x - drag.x) * 1.2, ty + (p.y - drag.y) * 1.2);
        drag = p;
      }
    },
    up() {
      drag = undefined;
    },
    hint() {
      if (code) c.say(code.target.es);
      c.sfx("tick");
    },
    solve() {
      if (respawn > 0 || victory) return;
      if (
        rd &&
        correction <= 0 &&
        py > 560 &&
        !debris.has(rd.options.indexOf(rd.target))
      ) {
        steer(avoidRail(lane(rd.options.indexOf(rd.target))), 721);
        return;
      }
      let target = units[0],
        dist = Infinity;
      for (const u of units) {
        const d = Math.abs(x - u.x) + Math.max(0, u.y - 530);
        if (d < dist) {
          target = u;
          dist = d;
        }
      }
      if (carrier && wave === 1 && age < 3.2 && carrier.hp > 0) {
        steer(carrier.x, 831);
        return;
      }
      if (captured && carrier) target = carrier;
      let X = boss()
        ? mothershipX(age + 0.39)
        : (target?.x ?? 360);
      for (const s of shots)
        if (s.enemy && s.y > y - 175 && s.y < y && Math.abs(s.x - x) < 60)
          X = x + (x > 360 ? -136 : 136);
      X = avoidRail(X);
      steer(X, 840);
    },
    dbg: () => ({
      sector: sector.name,
      gear,
      slower,
      pulse,
      nativePhase,
      age,
      manual,
      entry: entry?.col ?? -1,
      entryHits,
      stops,
      word: code?.target.es,
      beat,
      drift,
      ship: { x, y },
      rank,
      focus,
      mult,
      aimed,
      landed,
      perfect,
      escapes,
      blitz,
      deflected,
      tagged,
      freeze,
      rescuedThisWave,
      broken: debris.size,
      wave,
      charge,
      skipped,
      py,
      target: rd ? rd.options.indexOf(rd.target) : -1,
      correction,
      laser,
      respawn,
      shield,
      score,
      wing,
      captured,
      rescues,
      raids,
      passed,
      combo,
      bonus,
      n: units.length,
      hp: units[0]?.hp,
      enemyShots: shots.filter((s) => s.enemy).length,
      victory,
    }),
  };
}
