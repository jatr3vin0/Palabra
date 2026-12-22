import { cityScenery, skylineRoute } from "./skylineRoutes";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Dir, Round } from "../engine";
import { clamp } from "../draw";
import { pictogramReady } from "../pictos";
import { glass, line, oval, ring, slab, retain, type G } from "./field";
export const misiles: GameDef = {
  id: "misiles",
  mechanic: "sky-interception",
  name: { es: "Escudo de la ciudad", en: "City Shield" },
  icon: "🌠",
  theme: "night",
  goal: 3,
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
type Orb = Pt & {
  ox: number;
  oy: number;
  tx: number;
  ty: number;
  t: number;
  span: number;
  station: number;
};
type Field = Pt & {
  life: number;
  r: number;
  combo: number;
  secondary: boolean;
  station: number;
};
const center = (i: number) => 120 + i * 240,
  ground = 816,
  base = 924;
const cityHealth = ["×", "◆", "◆ ◆"];
function label(g: G, s: string, x: number, y: number, size = 26, col = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.fillText(s, x, y);
}
export function skyline(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const route = skylineRoute(level), scenery = cityScenery(level);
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
    pads: number[] = [],
    again = false;
  const districts = [T.schoolS, T.marketS, T.churchS];
  let truck = 0,
    plane = 0,
    priority = 0,
    points = 0,
    streak = 0,
    tally = 0,
    perfect = true,
    stopped = false;
  let payChain = false, extraRadius = 0,
    retryIn = 0,
    siegeCue = 0,
    cargo: Round["target"] | undefined;
  const cards: HTMLCanvasElement[] = [];
  let painted: Round | undefined, paintedHint: boolean | undefined;
  let cargoCard: HTMLCanvasElement | undefined, paintedCargo: Round["target"] | undefined;
  function paintCard(tile: HTMLCanvasElement | undefined, word: Round["target"], mode: Round["mode"], size: number, lit: boolean) {
    if (!tile) {
      tile = document.createElement("canvas");
      tile.width = 398;
      tile.height = 204;
    }
    const g = tile.getContext("2d");
    if (!g) return;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, 199, 102);
    c.item(g, word, mode, 99.5, 51, size, { hl: +lit });
    return tile;
  }
  function refreshCards() {
    if (typeof document === "undefined") return;
    if (call && (painted !== call || paintedHint !== c.hintOn) &&
        (call.mode !== "w2p" || call.options.every(word => pictogramReady(word.emoji)))) {
      painted = call;
      paintedHint = c.hintOn;
      for (let i = 0; i < call.options.length; i++) {
        const word = call.options[i];
        const tile = paintCard(cards[i], word, call.mode, 70, c.hintOn && word === call.target);
        if (tile) cards[i] = tile;
      }
    }
    if (cargo && cargo !== paintedCargo && pictogramReady(cargo.emoji)) {
      paintedCargo = cargo;
      cargoCard = paintCard(cargoCard, cargo, "w2p", 58, false);
    }
  }
  function supply() {
    call = undefined;
    if (!radio || c.progress >= c.goal) return;
    // A portable launcher keeps every option playable, including a downed station.
    for (let i = 0; i < 3; i++) ammo[i] = Math.max(ammo[i], 1);
    pads = [0, 1, 2];
    if (pads.length >= 2) call = c.round(pads.length);
  }
  function activate() {
    if (!call) return -1;
    const w = call.target,
      ok = w === call.options[pads.indexOf(chosen)];
    c.answer(ok, center(chosen), base, undefined, true);
    c.setPrompt({ es: w.es, en: w.en, emoji: w.emoji, say: w.es });
    call = undefined;
    if (ok) {
      ammo[chosen] += 3;
      cargo = w;
    } else retryIn = 1.2;
    return ok ? chosen : -1;
  }
  function setup() {
    wave++;
    priority = (level + wave) % 3;
    payChain = false;
    extraRadius = 0;
    if (!cities[priority]) priority = cities.findIndex(Boolean);
    truck = -200;
    plane = 900;
    perfect = true;
    stopped = false;
    if (radio) c.say(districts[priority]);
    siegeCue = wave === 4 ? 2.7 : 0;
    retryIn = 0;
    age = 0;
    next = 0.7;
    sent = 0;
    count = 6 + wave + Math.floor(level / 4) + (wave === 4 ? 4 : 0);
    for (let i = 0; i < 3; i++)
      ammo[i] = cities[i] ? 4 + Number(wave === 4) : 0;
    if (ammo[chosen] === 0) chosen = ammo.findIndex((a) => a > 0);
    orbs.length = fields.length = 0;
    again = false;
    supply();
  }
  setup();
  function spawn(x: number, y: number, i: number, fork: boolean) {
    for (let k = 0; k < 3 && !cities[i]; k++) i = (i + 1) % 3;
    const speed = 99 + wave * 12 + level * 2;
    stars.push({
      x,
      y,
      ox: x,
      oy: y,
      vx: ((center(i) - x) * speed) / (ground - y),
      vy: speed,
      city: i,
      split: fork,
      smart: wave >= 2 && sent % 5 === 3 && y === 213,
      gone: false,
    });
  }
  // Ordinary resupplies cap at six. Keep any extra rounds earned by a word match.
  function refill(i: number, amount: number) {
    if (ammo[i] < 6) ammo[i] = Math.min(6, ammo[i] + amount);
  }
  function cityBonus() {
    if (payChain) return;
    payChain = true;
    const bonus = route.gift;
    if ([0, 5, 6, 9].includes(bonus)) refill(chosen, 2);
    if ([3, 7, 9].includes(bonus)) for (let i = 0; i < 3; i++) if (cities[i]) refill(i, bonus === 7 ? 2 : 1);
    if ([1, 4, 6, 9].includes(bonus) && cities[priority]) cities[priority] = 2;
    if ([2, 4, 5, 8, 9].includes(bonus)) extraRadius = bonus === 8 ? 34 : 21;
    c.fx.burst(center(chosen), base - 45, "#aaffdf", 37);
    c.fx.popup(center(chosen), base - 90, route.bonus, "#d2ffe5");
  }
  function choose(i: number) {
    if (!ammo[i]) return;
    chosen = i;
    c.sfx("tick");
  }
  function send(p: Pt) {
    if (c.over || clear) return;
    aim.x = clamp(p.x, 25, 695);
    aim.y = clamp(p.y, 222, ground - 12);
    if (!ammo[chosen]) {
      const alt = ammo.findIndex((a) => a > 0);
      if (alt < 0) return;
      chosen = alt;
    }
    const x = center(chosen),
      y = base - 48;
    orbs.push({
      x,
      y,
      station: activate(),
      ox: x,
      oy: y,
      tx: aim.x,
      ty: aim.y,
      t: 0,
      span: Math.hypot(aim.x - x, aim.y - y) / 610,
    });
    ammo[chosen]--;
    total++;
    c.sfx("pop");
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
    c.fx.burst(center(i), ground, "#ff8854", 16);
    if (cities[i] === 0) {
      ammo[i] = call ? 1 : 0;
      c.hurt(center(i), ground);
      if (!cities.some(Boolean) && c.lives > 0) {
        cities[i] = 1;
        ammo[i] = 3;
      }
    } else c.sfx("bad");
  }
  function update(dt: number) {
    if (c.over || c.lives <= 0) return;
    refreshCards();
    dt *= c.speed;
    clock += dt;
    if (clear) {
      clear -= dt;
      if (tally < 3 && clear <= 2.85 - tally * 0.94) {
        if (cities[tally] && radio) c.say(districts[tally]);
        tally++;
      }
      if (clear <= 0) {
        clear = 0;
        if (wave === 4) c.finish(true);
        else setup();
      }
      return;
    }
    aim.x = clamp(
      aim.x + dt * 435 * (Number(c.held("right")) - Number(c.held("left"))),
      24,
      696,
    );
    aim.y = clamp(
      aim.y + dt * 435 * (Number(c.held("down")) - Number(c.held("up"))),
      222,
      926,
    );
    age += dt;
    if (siegeCue > 0 && (siegeCue -= dt) <= 0 && radio)
      c.say(districts[priority]);
    if (retryIn > 0 && (retryIn -= dt) <= 0 && !call) supply();
    if (age > 2 && age - dt <= 2 && radio) c.say(T.ammoS);
    if (truck < 780) {
      truck += dt * 108;
      for (let i = 0; i < 3; i++)
        if (cities[i] && truck >= center(i) && truck - 108 * dt < center(i))
          refill(i, 1);
    }
    if (plane > -60) {
      plane -= dt * 131;
      if (plane <= 360 && plane + dt * 131 > 360)
        spawn(360, 368, priority, false);
      if (fields.some((f) => Math.hypot(f.x - plane, f.y - 368) < f.r + 17)) {
        plane = -100;
        const repair = cities.findIndex((a) => !a);
        if (repair >= 0 && (!radio || cargo)) {
          cities[repair] = 1;
          ammo[repair] = 2;
          c.fx.popup(center(repair), 731, "+1", "#7dffda");
        } else points += 350;
        c.sfx("good");
      }
    }
    if (!again && age > 4.1 && wave <= c.goal - 4 && !call && retryIn <= 0) {
      again = true;
      supply();
    }
    if (age >= next && sent < count) {
      const scripted = route.start[(sent + 2 * (wave - 1)) % route.start.length];
      const approach = 62 + ((sent * 163 + wave * 271 + level * 49) % 602);
      const x = wave === 4 ? approach * .68 + scripted * .32 : scripted;
      const district =
        wave !== 4
          ? (route.ends[sent % 9] + wave - 1) % 3
          : sent % 5 === 3
            ? (priority + 1 + (Math.floor(sent / 5) % 2)) % 3
            : priority;
      spawn(x, 213, district, wave >= 2 && sent % 4 === 2);
      sent++;
      next +=
        wave === 4
          ? sent % 4 === 0
            ? 1.48
            : 0.44
          : sent % 3 === 0
            ? 1.87
            : 0.53;
    }
    for (const o of orbs) {
      o.t += dt;
      const f = Math.min(1, o.t / o.span);
      o.x = o.ox + (o.tx - o.ox) * f;
      o.y = o.oy + (o.ty - o.oy) * f;
      if (f >= 1) field(o.tx, o.ty, false, o.station);
    }
    retain(orbs, (o) => o.t < o.span);
    for (const f of fields) {
      f.life += dt;
      f.r =
        (f.secondary ? 72 : (f.station >= 0 ? 156 : 110) + extraRadius) *
        Math.min(1, 0.1 + f.life * 3.8, 1.82 - f.life * 1.55);
    }
    retain(fields, (f) => f.r > 0);
    for (let j = stars.length - 1; j >= 0; j--) {
      const s = stars[j];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.split && !s.warn && s.y >= 451 - s.vy) {
        s.warn = true;
        if (radio) c.say(T.powerRed);
      }
      if (Math.hypot(s.x - truck, s.y - 774) < 42) {
        truck = 900;
        stopped = true;
        c.sfx("bad");
      }
      if (s.split && s.y >= 451) {
        s.split = false;
        split++;
        spawn(s.x, s.y, (s.city + 2) % 3, false);
        spawn(s.x, s.y, (s.city + 1) % 3, false);
        c.sfx("tick");
      }
      for (const f of fields)
        if (Math.hypot(f.x - s.x, f.y - s.y) < f.r + 11) {
          if (s.smart && Math.hypot(f.x - s.x, f.y - s.y) > 42 && s.y < 660) {
            s.x = clamp(s.x + Math.sign(s.x - f.x) * dt * 117, 20, 700);
            continue;
          }
          if (++streak % 7 === 0) {
            points += 500;
            c.extraCoins++;
          }
          if (!f.combo && f.station >= 0 && cities[f.station]) {
            refill(f.station, 2);
            cities[f.station] = 2;
            c.fx.burst(center(f.station), base, "#8affe8", 12);
          }
          f.combo++;
          if (f.combo === 3) {
            if (radio) c.say(T.chainS);
            refill(chosen, 1);
            f.life *= 0.6;
            cityBonus();
          }
          combo = Math.max(combo, f.combo);
          saved++;
          s.gone = true;
          c.fx.burst(s.x, s.y, "#ffed91", 10);
          field(s.x, s.y, true);
          c.sfx("good");
          break;
        }
      if (!s.gone && s.y >= ground) impact(s);
    }
    retain(stars, (a) => !a.gone);
    if (sent === count && !stars.length && c.lives > 0) {
      if (wave === 4) {
        if (!cities[priority]) {
          c.finish(false);
          return;
        }
        if (radio && c.progress < c.goal) {
          if (!call && retryIn <= 0) supply();
          count += 3;
          next = age + 0.85;
          return;
        }
      }
      stock = ammo[0] + ammo[1] + ammo[2];
      clear = 2.95;
      tally = 0;
      if (cities[priority] > 0) cities[priority] = 2;
      points += cities.filter(Boolean).length * 300 + stock * 30;
      if (perfect && !stopped) c.extraCoins += 3;
      c.extraCoins += Math.min(3, Math.floor(stock / 3));
      c.sfx("good");
    }
  }
  function pilot() {
    if (clear) return;
    for (const a of stars) {
      if (a.y < 269 || a.y > 774) continue;
      if (orbs.some((b) => Math.hypot(b.tx - a.x, b.ty - a.y) < 185)) continue;
      if (
        fields.some(
          (f) => f.life < 0.72 && Math.hypot(a.x - f.x, a.y - f.y) < 115,
        )
      )
        continue;
      let best = Infinity,
        pad = -1;
      for (let j = 0; j < 3; j++) {
        const dist = Math.abs(center(j) - a.x) - ammo[j] * 22;
        if (ammo[j] && dist < best) {
          best = dist;
          pad = j;
        }
      }
      if (call && ammo[pads[call.options.indexOf(call.target)]])
        pad = pads[call.options.indexOf(call.target)];
      if (pad < 0) return;
      if (chosen !== pad) choose(pad);
      const t =
        Math.hypot(center(pad) - a.x, base - 48 - a.y) / (610 + a.vy) + 0.18;
      send({ x: a.x + t * a.vx, y: a.y + t * a.vy });
      return;
    }
  }
  function control(d: Dir) {
    if (d === "left" || d === "right") {
      aim.x = clamp(aim.x + (d === "left" ? -51 : 51), 24, 696);
    } else aim.y = clamp(aim.y + (d === "up" ? -50 : 50), 222, 926);
  }
  function draw(g: G) {
    scenery(g);
    for (let j = 0; j < 3; j++) {
      const x = center(j);
      for (let i = 0; i < 7; i++) {
        const h =
          cities[j] === 0
            ? 14 + (i % 3) * 7
            : cities[j] === 1 && i % 2
              ? 24
              : 51 + ((i * 53 + j * 29) % 84);
        const xx = x - 103 + i * 30;
        slab(g, xx, 856 - h, 29, h, cities[j] ? "#37507c" : "#372641", 3);
        if (h > 26)
          for (let k = 0; k < h - 17; k += 20) {
            slab(g, xx + 6, 860 - h + k, 6, 9, "#ffcb80", 1);
            slab(g, xx + 17, 860 - h + k, 6, 9, "#8be8fa", 1);
          }
      }
      slab(g, x - 87, 831, 174, 35, "#16172e");
      label(g, districts[j], x, 811, 21, j === priority ? "#ffe762" : "#fff");
      label(
        g,
        cityHealth[cities[j]],
        x,
        847,
        22,
        cities[j] ? "#ffda78" : "#ff645c",
      );
    }
    for (const s of stars) {
      line(g, s.ox, s.oy, s.x, s.y, "#f18e684d", 4);
      line(g, s.x - s.vx * 0.21, s.y - s.vy * 0.21, s.x, s.y, "#ff9045", 9);
      oval(g, s.x, s.y, 15, 15, "#f85442");
      oval(g, s.x, s.y, 9, 9, "#fff6a3");
      if (s.smart) label(g, "listo", s.x, s.y - 32, 19);
      if (s.warn && s.split) label(g, T.powerRed, s.x, s.y + 42, 19);
      if (s.split) ring(g, s.x, s.y, 22, "#ee8bff");
    }
    if (plane > -60) {
      slab(g, plane - 42, 360, 90, 16, "#e6edff", 8);
      line(g, plane - 12, 344, plane + 14, 368, "#8eafe0", 10);
      line(g, plane - 12, 392, plane + 14, 368, "#8eafe0", 10);
      line(g, plane + 27, 368, plane + 42, 349, "#ffa85f", 8);
      if (cargoCard && paintedCargo === cargo) g.drawImage(cargoCard, plane - 99.5, 267, 199, 102);
      else if (cargo) c.item(g, cargo, "w2p", plane, 318, 58);
      label(g, cargo ? cargo.es + " +" : "★", plane, 414, 19);
    }
    if (truck < 780) {
      slab(g, truck - 48, 744, 67, 36, "#148b92", 7);
      slab(g, truck + 19, 754, 24, 26, "#ff9340", 5);
      for (let j = -1; j <= 1; j += 2) {
        oval(g, truck + j * 26, 781, 9, 9, "#131d34");
        oval(g, truck + j * 26, 781, 4, 4, "#abe8fc");
      }
      label(g, T.ammoS, truck - 14, 763, 14);
    }
    if (wave === 4) {
      const u = center(priority);
      ring(g, u, 765, 43 + 6 * Math.sin(7 * age), "#ffcf5b", 0.85);
      label(g, "▼ " + districts[priority], u, 704, 21, "#ffda64");
      slab(g, 115, 258, 490, 8, "#122035", 4);
      slab(g, 115, 258, (490 * sent) / count, 8, "#ff9663", 4);
    }
    label(g, districts[priority] + "   ★ " + points, 360, 236, 21);
    if (age < 2.5) label(g, route.name, 360, 268, 20);
    for (const o of orbs) {
      line(g, o.ox, o.oy, o.x, o.y, "#70fbff88", 4);
      oval(g, o.x, o.y, 10, 10, "#aaffff");
      ring(g, o.tx, o.ty, 14, "#b4ffff");
    }
    for (const f of fields) {
      oval(g, f.x, f.y, f.r, f.r, f.secondary ? "#ffde723b" : "#00ccff3f");
      ring(g, f.x, f.y, f.r, f.secondary ? "#ffe496" : "#79ffec");
    }
    ring(g, aim.x, aim.y, 21, "#eefaff", 0.85);
    line(g, aim.x - 30, aim.y, aim.x + 30, aim.y, "#cbfffc", 3);
    line(g, aim.x, aim.y - 30, aim.x, aim.y + 30, "#cbfffc", 3);
    slab(g, 0, 160, 720, 53, "#16152a", 0);
    label(g, "☄ " + wave + " / 4", 104, 187);
    label(g, "✦ " + saved, 350, 187);
    label(g, "× " + combo, 608, 187);
    for (let j = 0; j < 3; j++) {
      const x = center(j);
      glass(
        g,
        x - 114,
        876,
        228,
        114,
        !ammo[j] ? "#2b2544" : j === chosen ? "#196676" : "#33345c",
      );
      const option = pads.indexOf(j), w = call?.options[option];
      const tile = cards[option];
      if (w && tile && painted === call) g.drawImage(tile, x - 148.5, 868, 199, 102);
      else if (w && call)
        c.item(g, w, call.mode, x - 49, 919, 70, {
          hl: +(c.hintOn && call.target === w),
        });
      label(
        g,
        String.fromCharCode(65 + j) + "  " + ammo[j],
        x + (w ? 45 : 0),
        919,
        30,
      );
      for (let k = 0; k < Math.min(9, ammo[j]); k++)
        slab(g, x - 85 + k * 19, 954, 15, 12, "#80fffa");
    }
    if (aim.y >= 873) ring(g, aim.x, aim.y, 23, "#ffe687");
    if (clear) {
      slab(g, 91, 392, 538, 148, "#131830");
      label(g, "WAVE " + wave + " CLEAR", 360, 436, 33);
      label(
        g,
        cities.filter(Boolean).length + " DISTRICTS   •   " + stock + " LEFT",
        360,
        493,
        24,
        "#ffdb8d",
      );
    }
  }
  onSurge(c, () => {
    for (let j = 0; j < 3; j++) if (cities[j]) ammo[j] = Math.max(ammo[j], 6);
  });
  return {
    draw,
    update,
    solve: pilot,
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    act() {
      if (aim.y >= 873) choose(Math.floor(aim.x / 240));
      else send(aim);
    },
    dir: control,
    down(p: Pt) {
      if (p.y >= 873) choose(clamp(Math.floor(p.x / 240), 0, 2));
      else send(p);
    },
    dbg: () => ({
      route: route.name,
      wave,
      priority,
      count,
      sent,
      stopped,
      points,
      truck,
      plane,
      cargo,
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
