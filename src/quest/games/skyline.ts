import { plinth, token } from "./relief";
import { across, more, stage } from "../stage";
import { art, scene } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";

import type { GameCtx, GameDef, Pt, Dir, Round } from "../engine";
import { clamp, isNumber, sidedSpots } from "../draw";
import { glass, line, oval, ring, slab, retain, type G } from "./field";
export const misiles: GameDef = {
  id: "misiles",
  mechanic: "sky-interception",
  name: { es: "Escudo de la ciudad", en: "City Shield" },
  icon: "🌠",
  theme: "night",
  goal: 8,
  howto: {
    es: "Activa la estación indicada. Toca delante de los cometas para detenerlos.",
    en: "Use the named station. Tap ahead of comets to stop them.",
  },
  make: (c) => guided(c, "misiles", () => skyline(c, true)),
};
type Star = Pt & {
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  city: number;
  split: boolean;
  smart?: boolean;
  warn?: boolean;
  gone: boolean;
};
type Orb = Pt & { ox: number; oy: number; tx: number; ty: number; t: number; span: number; station: number };
type Field = Pt & { life: number; r: number; combo: number; secondary: boolean; station: number };
const center = (i: number) => 120 + i * 240,
  ground = 684,
  base = 739;
const patterns = [
  [0, 1, 2, 2, 1, 0, 1, 2, 0],
  [1, 2, 1, 0, 2, 0, 0, 1, 2],
  [2, 1, 0, 1, 0, 2, 1, 2, 0],
  [2, 0, 2, 0, 1, 0, 2, 1, 1],
];
function label(g: G, s: string, x: number, y: number, size = 26, col = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.fillText(s, x, y);
}
export function skyline(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "misiles", ["◎", "↻"]);
  let targeted = false,
    read = 0,
    reload = 0;
  const quota = () => Math.floor((wave * c.goal) / 4);
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const [land, town, threat, bomber] = [
    ["night","w-edificio","missile","biplane"],
    ["lagoon","r-house","ironball","biplane"],
    ["sunset","keep","e-comet","jetred"],
    ["jungle","r-hotel","bomb","jetblue"],
    ["space","r-castle","e-comet","mothship1"],
    ["peaks","r-house","icerock","jetwhite"],
    ["cyber","w-edificio","missile","jetblue"],
    ["ruins","pbcastle","r-sparkbomb","jetred"],
    ["volcano","keep","redrock","mothship1"],
    ["palace","r-castle","e-comet","mothship1"],
  ][level - 1];
  const maxLives = c.lives;
  const health = c as GameCtx & { hud?: () => { shield: number; revive: number }; pushHud?: () => void };
  function protection() {
    const h = health.hud?.();
    return c.lives + (h?.shield ?? 0) + (h?.revive ?? 0);
  }
  const dark = [false, false, false];
  let repairs = 2, stun = 0, finale = 0;
  const boss = () => level === 10 && wave === 4 && c.progress === c.goal - 1;
  const stars: Star[] = [],
    orbs: Orb[] = [],
    fields: Field[] = [],
    aim = { x: 356, y: 536 },
    cities = [2, 2, 2],
    ammo = [0, 0, 0];
  let wave = 0,
    age = 0,
    clock = 0,
    next = 0,
    sent = 0,
    count = 0,
    chosen = 1,
    clear = 0,
    combo = 0,
    saved = 0,
    split = 0,
    total = 0,
    stock = 0;
  let call: Round | undefined,
    pads = [0, 1, 2];
  const colors = ["#76fbff", "#ffcf63", "#e09bff"];
  let truck = 0,
    plane = 0,
    priority = 0,
    points = 0,
    streak = 0,
    tally = 0,
    perfect = true,
    stopped = false;
  const soundAt = new Map<string, number>();
  function cue(key: Parameters<GameCtx["sfx"]>[0], x: number, vol = 0.47, pitch = 0) {
    const now = performance.now();
    if (now - (soundAt.get(key) ?? -Infinity) < 155) return;
    soundAt.set(key, now);
    c.sfx(key, { pan: clamp((x - 360) / 480, -1, 1), vol, pitch });
  }
  let lastSupplyWave = 0;
  function supply() {
    if (c.cruising || !radio || call || c.over || c.progress >= quota()) return;
    if (boss() && (sent !== count || stars.length || plane > 360)) return;
    targeted = false;
    call = c.round(3);
    // The closest loaded battery already covers the incoming missile.
    // Each new wave needs supplies at a different site. Do not let firing
    // at the nearest threat double as choosing the correct picture.
    pads = [0, 1, 2];
    if (wave !== lastSupplyWave) {
      lastSupplyWave = wave;
      const covered = track(-1)?.pad ?? chosen;
      if (call.options[covered] === call.target) {
        const other = (covered + 1 + Math.floor(Math.random()*2)) % 3;
        [pads[other], pads[covered]] = [pads[covered], pads[other]];
      }
    }
    pads = sidedSpots(pads, center, call.options.map((w) => w.es));
    read = 3.8;
  }
  function activate() {
    if (!call) return -1;
    const w = call.target,
      ok = w === call.options[pads.indexOf(chosen)];
    const before = protection();
    c.answer(ok, center(chosen), base);
    stun = 0.055;
    reload = 1.65;
    if (!ok) {
      c.fx.burst(center(chosen), 665, "#ff5137", 32);
      if (protection() < before) {
        // A failed delivery knocks out the nearest live district. The launcher
        // remains usable so a word can always restore the link.
        const lost = dark[chosen] ? dark.indexOf(false) : chosen;
        if (lost >= 0) {
          dark[lost] = true;
          ammo[lost] = Math.min(1, ammo[lost]);
          c.fx.burst(center(lost), 616, "#ff8159", 27);
        }
        if (dark.every(Boolean) && !c.over) c.finish(false);
      }
    } else if (c.combo % 3 === 0 && dark.some(Boolean)) {
      const restored = dark[chosen] ? chosen : dark.indexOf(true);
      dark[restored] = false;
      refill(restored, 2);
      if (repairs && c.lives < maxLives) {
        repairs--;
        c.lives++;
        health.pushHud?.();
      }
      cue("power", center(restored));
      c.fx.burst(center(restored), 627, "#85ffff", 24);
    }
    call = undefined;
    if (ok) ammo[chosen] += 3;
    if(ok && streak>0 && cities[chosen]){refill(chosen,1);c.fx.burst(center(chosen),base,"#7affeb",12);}
    return ok ? chosen : -1;
  }
  function setup() {
    wave++;
    priority = (level + wave) % 3;
    if (!cities[priority]) priority = cities.findIndex(Boolean);
    truck = -200;
    plane = 900;
    perfect = true;
    stopped = false;

    age = 0;
    next = 1;
    sent = 1;
    const left = level % 2 ? 160 : 560;
    spawn(left, 297, priority, level === 3 || level === 4 || level === 9);
    if (level === 2 || level === 4 || level >= 7) {
      spawn(720 - left, level === 8 ? 315 : 270, level === 7 ? priority : (priority + 1) % 3, false);
    }
    if (level === 5 || level === 10) plane = 626;
    count = 6 + wave + Math.floor(level / 4);
    for (let i = 0; i < 3; i++) ammo[i] = cities[i] ? 4 + Number(wave === 4) : 0;
    if (ammo[chosen] === 0) chosen = ammo.findIndex((a) => a > 0);
    orbs.length = fields.length = 0;
    reload = 0;
    supply();
  }
  setup();
  function spawn(x: number, y: number, i: number, fork: boolean) {
    for (let k = 0; k < 3 && !cities[i]; k++) i = (i + 1) % 3;
    const speed = 72 + wave * 10 + level * 4;
    stars.push({
      x,
      y,
      ox: x,
      oy: y,
      vx: ((center(i) - x) * speed) / (ground - y),
      vy: speed,
      city: i,
      split: fork,
      smart: level >= 5 && ((sent % 5 === 3 && y === 246) || (level === 6 && y === 297)),
      gone: false,
    });
  }
  // Ordinary resupplies cap at six. Keep any extra rounds earned by a word match.
  function refill(i: number, amount: number) {
    if (ammo[i] < 6) ammo[i] = Math.min(6, ammo[i] + amount);
  }
  function choose(i: number) {
    if (!call && !ammo[i]) {
      cue("ratchet", center(i));
      return;
    }
    if (i !== chosen) cue("flip", center(i), 0.32);
    chosen = i;
  }
  function send(p: Pt) {
    if (c.over || clear || read || finale) return;
    targeted = false;
    const decisive = boss() && !!call;
    const required = !!call,
      station = activate();
    if (c.over || (station < 0 && required)) return;
    aim.x = decisive ? 360 : clamp(p.x, 25, 695);
    aim.y = decisive ? 355 : clamp(p.y, 252, ground - 28);
    if (decisive) finale = 1;
    if (!ammo[chosen]) {
      const alt = ammo.findIndex((a) => a > 0);
      if (alt < 0) {
        cue("ratchet", center(chosen));
        return;
      }
      chosen = alt;
    }
    const x = center(chosen),
      y = base - 48;
    orbs.push({
      x,
      y,
      station,
      ox: x,
      oy: y,
      tx: aim.x,
      ty: aim.y,
      t: 0,
      span: Math.hypot(aim.x - x, aim.y - y) / 610,
    });
    ammo[chosen]--;
    total++;
    cue("pop", x, 0.49);
  }
  function field(x: number, y: number, secondary = false, station = -1) {
    fields.push({ x, y, life: 0, r: 14, combo: 0, secondary, station });
  }
  function impact(s: Star) {
    const i = s.city;
    s.gone = true;
    if (!cities[i]) return;
    perfect = false;
    streak = 0;
    cities[i]--;
    if (cities[i]) cue("fire", center(i));
    if (cities[i] === 0) {
      ammo[i] = 0;
      c.hurt(center(i), ground);
      if (!cities.some(Boolean) && c.lives > 0) {
        cities[i] = 1;
        ammo[i] = 3;
      }
    }
    c.fx.burst(center(i), ground, "#ff8854", cities[i] ? 16 : 38);
  }
  function update(dt: number) {
    if (c.over || c.lives <= 0) return;
    if (stun > 0) { stun -= dt; return; }
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    if (call && targeted) return;
    if (finale === 2) {
      finale = 3;
      cue("boombig", 360, 0.82);
      stun = 0.075;
      for (let j = 0; j < 5; j++) c.fx.burst(194 + j * 83, 306 + j % 2 * 95, colors[j % 3], 38);
    }
    reload -= dt;
    clock += dt;
    if (clear) {
      clear -= dt;
      if (tally < 3 && clear <= 2.85 - tally * 0.94) {
        tally++;
      }
      if (clear <= 0) {
        clear = 0;
        if (wave === 4) c.finish(c.progress >= c.goal);
        else setup();
      }
      return;
    }

    age += dt;

    if (truck < 780) {
      truck += dt * 108;
      for (let i = 0; i < 3; i++) if (cities[i] && !dark[i] && truck >= center(i) && truck - 108 * dt < center(i)) {
        refill(i, 1);
        cue("gear", center(i), 0.33);
      }
    }
    if (plane > -60) {
      plane -= dt * 131;
      if (plane <= 360 && plane + dt * 131 > 360) {
        cue("fall", 360);
        spawn(360, 368, priority, false);
        if (level === 8 || level === 10) spawn(360, 368, (priority + 1) % 3, false);
      }
      if (fields.some((f) => Math.hypot(f.x - plane, f.y - 368) < f.r + 17)) {
        plane = -100;
        const repair = cities.findIndex((a) => !a);
        if (repair >= 0) {
          cities[repair] = 1;
          ammo[repair] = 2;
        } else points += 350;
        cue(repair >= 0 ? "power" : "coins", center(priority));
      }
    }
    if (!call && reload <= 0 && c.progress < quota()) {
      supply();
      if (call) return;
    }
    const pattern = patterns[(level + wave) % 4];
    if (age >= next && sent < count) {
      const x = 62 + ((sent * 163 + wave * 271 + level * 49) % 602);
      spawn(
        level >= 7 && sent % 2 ? 720 - x : x,
        246,
        wave === 4 ? priority : pattern[sent % 9],
        (level >= 3 || wave >= 3) && sent % 4 === 2,
      );
      if (level >= 9 && sent === 4) spawn(720 - x, 246, priority, false);
      sent++;
      next += sent % 3 === 0 ? 1.87 : 0.53;
    }
    for (const o of orbs) {
      o.t += dt;
      const f = Math.min(1, o.t / o.span);
      o.x = o.ox + (o.tx - o.ox) * f;
      o.y = o.oy + (o.ty - o.oy) * f;
      if (f >= 1) {
        if (finale === 1 && o.station >= 0) finale = 2;
        field(o.tx, o.ty, false, o.station);
        cue(o.station === 0 ? "thunder" : o.station === 1 ? "field" : o.station === 2 ? "zapbig" : "boom", o.tx, 0.56);
        if (o.station >= 0) {
          c.fx.burst(o.tx, o.ty, colors[o.station], 28);

          if (o.station !== 1)
            for (const sign of [-1, 1]) {
              const horizontal = o.station === 0;
              field(
                clamp(o.tx + (horizontal ? sign * 163 : 0), 30, 690),
                clamp(o.ty + (horizontal ? 0 : sign * 132), 230, 650),
                true,
                o.station,
              );
            }
        }
      }
    }
    retain(orbs, (o) => o.t < o.span);
    for (const f of fields) {
      f.life += dt;
      f.r =
        (f.station === 1 ? 218 : f.station >= 0 ? (f.secondary ? 105 : 156) : f.secondary ? 90 : 110) *
        Math.min(1, 0.1 + f.life * 3.8, 1.82 - f.life * 1.55);
    }
    retain(fields, (f) => f.r > 0);
    for (let j = stars.length - 1; j >= 0; j--) {
      const s = stars[j];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.split && !s.warn && s.y >= 451 - s.vy) {
        s.warn = true;
      }
      if (Math.hypot(s.x - truck, s.y - 626) < 42) {
        truck = 900;
        stopped = true;
        cue("metal", s.x);
      }
      if (s.split && s.y >= 451) {
        s.split = false;
        split++;
        spawn(s.x, s.y, (s.city + 2) % 3, false);
        spawn(s.x, s.y, (s.city + 1) % 3, false);
        cue("whip", s.x);
      }
      for (const f of fields)
        if (Math.hypot(f.x - s.x, f.y - s.y) < f.r + 11) {
          if (s.smart && Math.hypot(f.x - s.x, f.y - s.y) > 42 && s.y < 660) {
            s.x = clamp(s.x + Math.sign(s.x - f.x) * dt * 117, 20, 700);
            continue;
          }
          if (s.split || s.smart) {
            stun = 0.045;
            cue(s.smart ? "zapbig" : "glass", s.x, 0.39);
          }
          if (++streak % 7 === 0) {
            points += 500;
            c.extraCoins++;
          }
          if (!f.combo && f.station >= 0 && cities[f.station]) {
            refill(f.station, 2);
            cities[f.station] = 2;
            cue("gear", center(f.station), 0.36);
            c.fx.burst(center(f.station), base, "#8affe8", 12);
          }
          f.combo++;
          if (f.combo === 3) {
            refill(chosen, 1);
            f.life *= 0.6;
          }
          combo = Math.max(combo, f.combo);
          saved++;
          s.gone = true;
          cue(f.combo >= 3 ? "bell" : "popbig", s.x, 0.45, Math.min(f.combo, 6));
          c.fx.burst(s.x, s.y, "#ffed91", 18);
          field(s.x, s.y, true);

          break;
        }
      if (!s.gone && s.y >= ground) impact(s);
    }
    retain(stars, (a) => !a.gone);
    if ((!finale || finale === 3) && sent === count && plane <= 360 && !stars.length && c.lives > 0 && (!radio || c.progress >= quota())) {
      stock = ammo[0] + ammo[1] + ammo[2];
      clear = 2.95;
      cue("confetti", 360, 0.71);
      for (let j = 0; j < 3; j++)
        if (cities[j]) c.fx.burst(center(j), 330 + 70 * (j % 2), colors[j], wave === 4 ? 55 : 24);
      tally = 0;
      if (cities[priority] > 0) cities[priority] = 2;
      points += cities.filter(Boolean).length * 300 + stock * 30;
      if (perfect && !stopped) c.extraCoins += 3;
      c.extraCoins += Math.min(3, Math.floor(stock / 3));

    }
  }
  function pilot() {
    if (clear || read) return;
    const p = track(call ? call.options.indexOf(call.target) : -1);
    if (p) {
      choose(p.pad);
      send(p);
    }
  }
  function track(index: number) {
    if (index >= 0) index = pads[index];
    if (finale) return;
    if (boss() && call) return { pad: index < 0 ? chosen : index, x: 360, y: 355 };
    for (const a of stars) {
      if (a.y < 269 || a.y > 774) continue;
      if (orbs.some((b) => Math.hypot(b.tx - a.x, b.ty - a.y) < 185)) continue;
      if (fields.some((f) => f.life < 0.72 && Math.hypot(a.x - f.x, a.y - f.y) < 115)) continue;
      let best = Infinity,
        pad = -1;
      for (let j = 0; j < 3; j++) {
        const dist = Math.abs(center(j) - a.x) - ammo[j] * 22;
        if (ammo[j] && dist < best) {
          best = dist;
          pad = j;
        }
      }
      if (index >= 0) pad = index;
      if (pad < 0) return;
      const t = Math.hypot(center(pad) - a.x, base - 48 - a.y) / (610 + a.vy) + 0.18;
      return { pad, x: a.x + t * a.vx, y: a.y + t * a.vy, threat: a };
    }
    if (call && sent === count && !stars.length) return { pad: index < 0 ? chosen : index, x: 360, y: 325 };
  }
  function control(d: Dir) {
    if (d === "left" || d === "right" || d === "down") {
      // Skip an empty launcher when cycling. Any supply can reload its own pad.
      for (let step = 1; step <= 3; step++) {
        const i = (chosen + step * (d === "left" ? 2 : 1)) % 3;
        if (call || ammo[i] || step === 3) return choose(i);
      }
    }
    else if (d === "up") {
      const p = targeted ? aim : track(pads.indexOf(chosen));
      send(p ?? aim);
    }
  }
  function launch(i: number) {
    if (i < 0 || !call) return;
    read = reading(c, 0);
    choose(i);
    send(targeted ? aim : (track(pads.indexOf(i)) ?? { x: 360, y: 368 }));
  }
  navigate(
    c,
    () => {},
    (word) => launch(pads[call?.options.indexOf(word) ?? -1] ?? -1),
  );
  function draw(g: G) {
    g.fillStyle = ["#171631", "#172d47", "#36224c", "#27183c", "#400f2b"][Math.min(4, Math.floor((level - 1) / 2))];
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, land, level === 3 ? 3 : 0, { bottom: 900 });
    if (painted) { g.fillStyle = "#0b102a55"; g.fillRect(stage.l - 20, stage.t - 20, stage.r - stage.l + 40, stage.b - stage.t + 40); }
    for (let i = 0; !painted && i < 14; i++) {
      g.fillStyle = "rgba(216,82,92," + i * 0.009 + ")";
      g.fillRect(0, 258 + i * 42, 720, 614 - i * 42);
    }
    for (let j = 0; !painted && j < more(113); j++)
      oval(g, across(j * 173), 220 + ((j * 47) % 540), (j % 3) + 1, (j % 3) + 1, "#ffe9bc77");
    if (!painted) { oval(g, 568, 336, 69, 69, "#d6abb677"); oval(g, 550, 314, 64, 68, "#211936"); }
    for (let j = 0; j < 3; j++) {
      const x = center(j);
      if (cities[j] ? art(g, town, x, 851 + (stun > 0 && !call ? 5 * Math.sin(c.t * 92) : 0), 226, { wide: true, at: 1, alpha: dark[j] ? 0.26 : cities[j] === 1 ? 0.75 : 1 }) : art(g, "burnthouse", x, 872, 150, { at: 1 })) {
        if (cities[j] === 1 || dark[j]) for (const d of [-40, 52]) art(g, "campfire", x + d, 860, 54, { at: 1 });
        continue;
      }
      for (let i = 0; i < 7; i++) {
        const h = cities[j] === 0 ? 14 + (i % 3) * 7 : cities[j] === 1 && i % 2 ? 24 : 51 + ((i * 53 + j * 29) % 84);
        const xx = x - 103 + i * 30;
        slab(g, xx, 856 - h, 29, h, cities[j] ? "#37507c" : "#372641", 3);
        if (h > 26)
          for (let k = 0; k < h - 17; k += 20) {
            slab(g, xx + 6, 860 - h + k, 6, 9, "#ffcb80", 1);
            slab(g, xx + 17, 860 - h + k, 6, 9, "#8be8fa", 1);
          }
      }
    }
    for (const s of stars) {
      line(g, s.ox, s.oy, s.x, s.y, "#f18e684d", 4);
      line(g, s.x - s.vx * 0.21, s.y - s.vy * 0.21, s.x, s.y, "#ff9045", 9);
      if(!s.smart)for(let i=1;i<7;i++){
        const d=i*.17, y=s.y+d*s.vy;
        if(y<644)oval(g,s.x+d*s.vx,y,3.6,3.6,"#ffdb97af");
      }
      const angle = Math.atan2(s.vy, s.vx);
      if (!token(g,39,s.x,s.y,s.split?68:55,angle+clock) && !art(g, threat, s.x, s.y, s.split ? 68 : 55, { wide: true,
        rot: threat === "missile" ? angle : threat === "e-comet" ? angle - 2.36 : clock * 1.6 })) {
      oval(g, s.x, s.y, 15, 15, "#f85442");
      oval(g, s.x, s.y, 9, 9, "#fff6a3");
      }
      if (s.smart) ring(g, s.x, s.y, 24, "#ffc967");
      if (s.warn && s.split) ring(g, s.x, s.y, 32, "#ff4f66");
      if (s.split) ring(g, s.x, s.y, 22, "#ee8bff");
    }
    if (truck > -30 && truck < 750) art(g, "truck", truck, 641, 75, { wide: true, at: 1 });
    if (plane > -60) art(g, bomber, plane, 368, bomber === "mothship1" ? 132 : 89,
      { wide: true, rot: bomber === "mothship1" ? 0 : -Math.PI / 2 });
    if ((boss() && call) || finale === 1) {
      art(g, "bossalien", 360, 355, 185 + Math.sin(c.t * 4) * 8);
      ring(g, 360, 355, 111 + Math.sin(c.t * 4) * 5, "#ffc968");
    }

    for (const o of orbs) {
      line(g, o.ox, o.oy, o.x, o.y, "#70fbff88", 4);
      oval(g, o.x, o.y, 10, 10, "#aaffff");
      ring(g, o.tx, o.ty, 14, "#b4ffff");
    }
    for (const f of fields) {
      oval(g, f.x, f.y, f.r, f.r, f.secondary ? "#ffde723b" : "#00ccff3f");
      ring(g, f.x, f.y, f.r, f.station >= 0 ? colors[f.station] : f.secondary ? "#ffe496" : "#79ffec");
      if (f.station >= 0) ring(g, f.x, f.y, f.r * 0.85, "#ffffffaa");
    }
    const mark = track(pads.indexOf(chosen));
    if (mark && !targeted) {
      aim.x = clamp(mark.x, 25, 695);
      aim.y = clamp(mark.y, 240, 635);
      // Show the lead to the same sight used by fire. Drop the trace when
      // the player aims manually or the prediction has left the firing area.
      if (mark.threat && aim.x === mark.x && aim.y === mark.y) {
        const dx = aim.x - mark.threat.x, dy = aim.y - mark.threat.y;
        const distance = Math.hypot(dx, dy);
        for (let d = 34; d < distance - 20; d += 16) {
          const f = d / distance;
          oval(g, mark.threat.x + dx * f, mark.threat.y + dy * f, 4, 4, "#91f5ff");
        }
      }
    }
    ring(g, aim.x, aim.y, 21, "#eefaff", 0.85);
    line(g, aim.x - 30, aim.y, aim.x + 30, aim.y, "#cbfffc", 3);
    line(g, aim.x, aim.y - 30, aim.x, aim.y + 30, "#cbfffc", 3);
    slab(g, 0, 160, 720, 53, "#16152a", 0);
    label(g, wave + " / 4", 104, 187);
    label(g, "✦ " + saved, 350, 187);
    label(g, "× " + combo, 608, 187);
    for (let j = 0; j < 3; j++) {
      const x = center(j);
      plinth(g,x-99,690,198,110,j===chosen?2:1,18);
      glass(g, x - 98, 691, 196, 114, j === chosen ? "#196676" : "#33345c");
      const w = call?.options[pads.indexOf(j)];
      if (w && call) c.item(g, w, call.mode, x - 24, 746, 94, { box: 98, hl: +(c.hintOn && call.target === w) });
      // Keep city health inside the pad, above the right thumb.
      if (call?.options.some(isNumber)) for (let n = 0; n < ammo[j]; n++) oval(g, x + 47 + (n % 3) * 13, 722 + Math.floor(n / 3) * 13, 4, 4, "#ffda78"); // no "×4" beside the card "2"
      else label(g, "×" + ammo[j], x + 59, 728, 26);
      label(g, ["×", "◆", "◆◆"][cities[j]], x + 59, 768, 26, cities[j] ? "#ffda78" : "#ff645c");
      line(g, x - 83, 694, x + 83, 694, colors[j], 5);
      if (!w) {
        token(g,38,x-44,745,89);
        label(g, ["↔", "◎", "↕"][j], x + 12, 746, 44, colors[j]);
      }
      if (dark[j]) art(g, "campfire", x + 61, 669, 43);
      if (w) {
        ring(g, x - 24, 746, 56 + Math.sin(c.t * 5) * 3, colors[j]);
        label(g, ["↔", "◎", "↕"][j], x + 19, 670, 32, colors[j]);
      }
      if (chosen === j) label(g, "▼", x - 23, 668, 30, "#ffe587");
    }
    if (aim.y >= 873) ring(g, aim.x, aim.y, 23, "#ffe687");
    if (clear) {
      slab(g, 91, 392, 538, 148, "#131830");
      label(g, wave + " ✓", 360, 436, 33);
      label(g, "◆ " + cities.filter(Boolean).length + "   •   ✦ " + stock, 360, 493, 24);
    }
  }
  onSurge(c, () => {
    for (let j = 0; j < 3; j++) if (cities[j]) ammo[j] = Math.max(ammo[j], 6);
  });
  return {
    draw,
    update,
    solve: pilot,
    destroy: remove,
    track,
    act() {
      control("up");
    },
    dir: control,
    down(p: Pt) {
      if (p.y >= 680) {
        const i = clamp(Math.floor(p.x / 240), 0, 2);
        if (call) launch(i);
        else choose(i);
      } else {
        if (call) {
          targeted = true;
          aim.x = clamp(p.x, 25, 695);
          aim.y = clamp(p.y, 230, 635);
          cue("tick", aim.x);
          c.fx.burst(aim.x, aim.y, "#8affff", 10);
          read = reading(c, 0);
        } else send(p);
      }
    },
    dbg: () => ({
      wave,
      read,
      clear,
      cities,
      ammo,
      chosen,
      stars,
      fields,
      orbs,
      combo,
      saved,
      stock,
      total,
      split,
      age,
      aim,
      call,
      pads,
    }),
  };
}
