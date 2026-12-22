import { padStart } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { line, slab, oval, ring, retain, type G } from "./field";
export const invasores: GameDef = {
  id: "invasores",
  mechanic: "invaders",
  name: { es: "Invasores de Palabras", en: "Word Invaders" },
  icon: "👾",
  theme: "night",
  goal: 8,
  howto: {
    es: "Deslízate y dispara. Estaciónate bajo el refugio nombrado para repararlo.",
    en: "Slide and fire. Park under the named shelter to repair it.",
  },
  make: (c) => padStart(guided(c,"invasores",()=>outpost(c, true))),
};
type Drone = { col: number; row: number };
type Block = Pt & { live: boolean; id: number };
function text(g: G, t: string, x: number, y: number, size = 27, col = "#fff9ce") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
const depot = (i: number) => 133 + i * 227;
export function outpost(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const fleet: Drone[] = [],
    cover: Block[] = [],
    rain: (Pt & { type: number; origin: number })[] = [];
  let wave = 0,
    x = 360,
    aim = x,
    shift = 0,
    dx = 1,
    drop = 0,
    clock = 0,
    fire = 0,
    heat = 0,
    shield = 0,
    wait = 0,
    down = false,
    bolt: Pt | undefined,
    score = 0,
    shots = 0,
    kills = 0,
    chips = 0,
    turns = 0,
    enemyTurn = 0,
    bounty = -80,
    bonus = 0;
  let mark: Round | undefined,
    beat = 0,
    tempo = 0,
    lastVoice = -2,
    repelled = false,
    counter = 0,
    chain = 0,
    jackpot = 0;
  const heldAt = Array<number>(7).fill(0);
  const pauses = Array<number>(7).fill(0),
    names = [T.boltLine, T.boltSnake, T.boltRoll];
  const token = (a: Drone) => mark?.options[(fleet.length === 1 ? turns : a.col) % mark.options.length];
  const width = () => 6 + Number(level > 4);
  const pace = () =>
    fleet.length === 1 ? 211 + level * 2 : 44 + level * 2 + wave * 6 + 92 * (1 - fleet.length / (width() * 3)) ** 2;
  const X = (a: Drone) => (pauses[a.col] ? heldAt[a.col] : shift + 100 + a.col * (520 / (width() - 1))),
    Y = (a: Drone) => 271 + a.row * 71 + drop;
  let call: Round | undefined,
    cooldown = 0,
    hover = 0,
    selected = -1,
    repairs = 0;
  // Each repaired shelter powers a fraction of the wave. Missed shots
  // still cost firing time, but only destroyed drones consume the charge.
  const quota = () => Math.ceil(wave * c.goal / 2);
  let charge = 0, docking = false;
  function repair(dt: number) {
    if (!radio || charge || c.progress >= quota()) return;
    if (!call) {
      cooldown -= dt;
      if (cooldown > 0) return;
      mark = undefined;
      call = c.round(3);
      docking = false;
      lastVoice = clock;
      selected = -1;
      hover = 0;
    }
    if (!docking) return;
    const place = Math.round((x - depot(0)) / 227);
    if (place < 0 || place > 2 || Math.abs(x - depot(place)) > 65) {
      hover = 0;
      selected = -1;
      return;
    }
    if (place !== selected) {
      selected = place;
      hover = 0;
    }
    hover += dt;
    if (hover < 1.45) return;
    const w = call.target,
      ok = call.options[place] === w;
    c.answer(ok, x, 733, w);
    c.sfx(ok ? "pop" : "bad");
    for (let row = 0; row < 3; row++)
      c.fx.burst(depot(place), 790 - row * 66, ok ? "#6cfff1" : "#ff5528", ok ? 23 + c.combo * 2 : 37);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      for (const b of cover) if (b.id === place) b.live = true;
      shield = 8;
      score += 300;
      mark = call;
      repairs++;
      charge = Math.ceil(fleet.length / (quota() - c.progress + 1));
    } else {
      shield = 0;
      for (const b of cover) if (b.id === place) b.live = false;
    }
    call = undefined;
    cooldown = ok ? 0 : 1.2;
  }
  function setup() {
    call = undefined;
    cooldown = 0;
    charge = 0;
    wave++;
    mark = undefined;
    repelled = false;
    tempo = beat = 0;
    pauses.fill(0);
    lastVoice = -2;
    shift = drop = clock = heat = enemyTurn = 0;
    fire = 1.7;
    dx = wave === 1 ? 1 : -1;
    bolt = undefined;
    rain.length = 0;
    cover.length = 0;
    for (let row = 0; row < 3; row++) for (let col = 0; col < width(); col++) fleet.push({ row, col });
    for (let i = 0; i < 3; i++)
      for (let j = -3; j <= 3; j++)
        for (let k = 0; k < 3; k++) {
          if ((k === 0 && Math.abs(j) === 3) || (k === 2 && Math.abs(j) <= 1)) continue;
          cover.push({ id: i, x: depot(i) + j * 21, y: 735 + k * 21, live: true });
        }
  }
  setup();
  function shoot() {
    if (call) docking = true;
    if (wait || heat || bolt || c.over || (radio && !charge)) return;
    bolt = { x, y: 852 };
    heat = 0.32;
    shots++;
    c.sfx("flip");
  }
  function chip(p: Pt) {
    for (const b of cover)
      if (b.live && Math.abs(b.x - p.x) < 13 && Math.abs(b.y - p.y) < 14) {
        b.live = false;
        chips++;
        c.fx.burst(b.x, b.y, "#61e6bf", 4);
        return true;
      }
    return false;
  }
  function fireBack() {
    const a = fleet[(enemyTurn++ * 7 + 3) % fleet.length];
    let low = a;
    for (const f of fleet) if (f.col === a.col && f.row > low.row) low = f;
    const type = enemyTurn % 3;
    if (pauses[low.col]) {
      fire = 0.45;
      return;
    }
    rain.push({ x: X(low), y: Y(low) + 25, type, origin: X(low) });
    if (radio && clock - lastVoice > 2 && !call) {
      c.say(names[type]);
      lastVoice = clock;
    }
    fire = 1.78 - wave * 0.14 - level * 0.027;
  }
  function tick(dt: number) {
    if (wait) {
      wait = Math.max(0, wait - dt);
      if (!wait) {
        if (wave === 2) c.finish(c.progress >= c.goal);
        else setup();
      }
      return;
    }
    repair(dt);
    clock += dt;
    heat = Math.max(0, heat - dt);
    shield = Math.max(0, shield - dt);
    const key = Number(c.held("right")) - Number(c.held("left"));
    if (key) aim = clamp(aim + dt * 590 * key, 32, 688);
    x += clamp(aim - x, -dt * 995, dt * 995);
    if (down || c.held("up")) shoot();
    if (clock > 4) bounty += dt * 125;
    if (bounty > 815) bounty = -250;
    tempo += dt;
    if (tempo > 27 / pace()) {
      tempo = 0;
      beat++;
      c.sfx(beat % 4 ? "tick" : "flip");
      for (let i = 0; i < 7; i++) if (pauses[i] > 0) pauses[i]--;
    }
    shift += pace() * dt * dx;
    for (const a of fleet) {
      if ((dx > 0 && X(a) > 673) || (dx < 0 && X(a) < 47)) {
        dx *= -1;
        drop += 8 + wave;
        if (mark && radio && clock - lastVoice > Math.max(1.1, 2.6 - drop / 150)) {
          lastVoice = clock;
          c.say(drop > 380 ? T.invasionAlert : mark.target.es);
        }
        turns++;
        break;
      }
    }
    for (const a of fleet)
      if (Y(a) > 828) {
        c.finish(false);
        return;
      }
    fire -= dt;
    if (fire <= 0) fireBack();
    for (const p of rain) {
      p.y += dt * (p.type === 2 ? 195 : 243);
      if (p.type === 1) p.x = p.origin + Math.sin(p.y * 0.041) * 38;
      if (chip(p)) p.y = 1100;
      if (!shield && p.y > 861 && p.y < 920 && Math.abs(p.x - x) < 36) {
        p.y = 1100;
        shield = 3.5;
        c.hurt(x, 902);
        if (c.over) return;
      }
    }
    retain(rain, (p) => p.y < 991);
    if (!bolt) return;
    for (const p of rain)
      if (Math.abs(p.x - bolt.x) < 17 && Math.abs(p.y - bolt.y) < 21) {
        c.fx.burst(p.x, p.y, "#ffce74", 5);
        p.y = 1100;
        bonus++;
        counter++;
        score += 25;
        if (counter % 3 === 0) {
          shield = 3;
          c.sfx("jump");
        }
      }
    bolt.y -= dt * 1120;
    if (chip(bolt) || bolt.y < 166) {
      bolt = undefined;
      return;
    }
    if (Math.abs(bolt.x - bounty) < 51 && Math.abs(bolt.y - 204) < 25 && clock > 4) {
      bonus++;
      const jackpotHit = mark && mark.options[Math.floor((bounty + 80) / 190) % mark.options.length] === mark.target;
      score += jackpotHit ? 1000 + (shots % 7) * 100 : 100 + (shots % 7) * 25;
      if (jackpotHit) {
        jackpot++;
        shield = 6;
        c.fx.popup(360, 336, "★ " + score, "#ffe48d");
      }
      c.extraCoins += 2;
      shield = Math.max(shield, 4);
      bounty = -370;
      bolt = undefined;
      c.sfx("good");
      return;
    }
    for (let i = fleet.length - 1; i >= 0; i--) {
      const a = fleet[i];
      if (Math.abs(X(a) - bolt.x) > 32 || Math.abs(Y(a) - bolt.y) > 27) continue;
      const correct = mark && token(a) === mark.target;
      if (correct && fleet.length === 1) score += 750;
      if (a.row === 2) {
        heldAt[a.col] = X(a);
        pauses[a.col] = 2;
        score += correct ? 250 : 50;
      }
      if (correct && drop + 413 > 795 && !repelled) {
        drop -= 8 + wave;
        repelled = true;
        shield = 3;
      }
      if (correct) {
        chain++;
        score += chain * 40;
      } else chain = 0;
      fleet.splice(i, 1);
      score += (3 - a.row) * 40;
      kills++;
      if (radio) charge--;
      if (kills % 4 === 0) shield = 5;
      c.fx.burst(X(a), Y(a), "#ffbf83", 12);
      c.sfx("pop");
      bolt = undefined;
      if (!fleet.length) {
        wait = 1.6;
        c.sfx("good");
      }
      return;
    }
  }
  function update(dt: number) {
    const n = Math.ceil(dt * c.speed * 125);
    for (let i = 0; i < n && !c.over; i++) tick((dt * c.speed) / n);
  }
  function steer(p: Pt) {
    if (call) docking = true;
    aim = clamp(p.x, 32, 688);
  }
  function solve() {
    if (wait || c.over || !fleet.length) return;
    if (call) {
      steer({ x: depot(call.options.indexOf(call.target)), y: 908 });
      if (!shield && rain.some((p) => p.y > 733 && p.y < 908 && Math.abs(p.x - x) < 62))
        aim = x > 360 ? x - 95 : x + 95;
      return;
    }
    for (const p of rain)
      if (!shield && p.y > 749 && p.y < 922 && Math.abs(p.x - x) < 88) {
        aim = p.x + (p.x < 127 || (p.x < 576 && x >= p.x) ? 91 : -91);
        return;
      }
    let left = 720,
      right = 0;
    for (const a of fleet) {
      left = Math.min(left, X(a));
      right = Math.max(right, X(a));
    }
    let best = Infinity,
      dest = x;
    for (const a of fleet) {
      const travel = (pace() * (852 - Y(a) - 20)) / 1120;
      const edge = dx > 0 ? 673 - right : left - 47;
      const u = X(a) + dx * (travel > edge ? 2 * edge - travel : travel);
      let cost = Math.abs(x - u) + a.col * 17 - a.row * 172;
      for (const b of cover) if (b.live && Math.abs(b.x - u) < 13) cost += 21;
      if (cost < best) {
        best = cost;
        dest = u;
      }
    }
    for (const p of rain) if (!shield && p.y > 773 && p.y < 925 && (dest - p.x) * (x - p.x) <= 0) return;
    steer({ x: dest, y: 920 });
    if (Math.abs(x - aim) < (fleet.length === 1 ? 33 : 21)) shoot();
  }
  function draw(g: G) {
    g.fillStyle = "#0b1128";
    g.fillRect(0, 0, 720, 1000);
    for (let i = 0; i < 95; i++) oval(g, (i * 1537) % 719, (i * 669 + clock * 15) % 1000, 1 + (i % 3), 2, "#8da5df88");
    oval(g, 585, 514, 155, 155, "#262557");
    oval(g, 556, 493, 145, 147, "#191940");
    text(g, "◆ " + wave + " / 2", 111, 179, 24);
    text(g, String(score).padStart(6, "0"), 604, 179, 24, "#ffd45d");
    if (clock > 4) {
      oval(g, bounty, 200, 28, 21, "#66dafe");
      oval(g, bounty, 207, 52, 11, "#ffcd5c");
      if (mark && bounty >= 0)
        c.item(g, mark.options[Math.floor((bounty + 80) / 190) % mark.options.length], mark.mode, bounty, 204, 59);
    }
    for (const a of fleet) {
      const u = X(a),
        v = Y(a),
        col = ["#ff7599", "#a595ff", "#64e6d8"][a.row];
      const beat = Math.sin(clock * 9 + a.col) * 9;
      for (const j of [-1, 1]) {
        line(g, u + j * 16, v + 6, u + j * 29, v + 19 + beat, col, 8);
        line(g, u + j * 9, v - 11, u + j * 24, v - 27 - beat / 2, col, 6);
      }
      slab(g, u - 28, v - 19, 56, 39, col, 12);
      slab(g, u - 22, v - 11, 44, 19, "#142545", 8);
      for (const j of [-1, 1]) oval(g, u + j * 11, v - 2, 5, 6, drop > 380 ? "#ff3232" : "#fff5bc");
      if (mark && (a.row === 2 || fleet.length === 1 || (drop > 380 && token(a) === mark.target)))
        c.item(g, token(a)!, mark.mode, u, v, 55, { hl: +(c.hintOn && token(a) === mark.target) });
      if (pauses[a.col]) ring(g, u, v, 38, "#98ffff");
    }
    for (const a of cover) if (a.live) slab(g, a.x - 10, a.y - 10, 20, 20, "#67dcb7", 4);
    if (call)
      call.options.forEach((w, i) => {
        const u = depot(i);
        c.item(g, w, call!.mode, u, 657, 93, { hl: +(c.hintOn && w === call!.target) });
        if (i === selected) ring(g, u, 657, 55, "#ffda63", hover / 1.45);
      });
    if (radio) text(g, "⚡ × " + charge, 590, 220, 26, charge ? "#7dffcf" : "#ffb253");
    if (bolt) line(g, bolt.x, bolt.y, bolt.x, bolt.y + 37, "#fff379", 8);
    for (const a of rain) {
      if (a.type === 2) ring(g, a.x, a.y, 17, "#ffcc61");
      if (a.type === 1) line(g, a.x - 16, a.y - 13, a.x + 9, a.y - 7, "#fa7fff", 7);
      line(g, a.x, a.y - 23, a.x, a.y, "#ff705c", 8);
      oval(g, a.x, a.y, 7, 7, "#fff0c2");
    }
    if (drop > 380) {
      text(g, T.invasionAlert, 360, 586, 34, "#ff7287");
      line(g, 8, 240, 8, 840, "#ff6168", 6 + Math.sin(clock * 15) * 3);
    }
    text(g, "◎ " + (counter % 3) + " / 3", 108, 962, 21);
    text(g, "×" + chain, 608, 961, 24);
    line(g, 12, 840, 708, 840, "#f5608144", 3);
    if (shield) ring(g, x, 896, 62, "#93fff2");
    for (const j of [-1, 1]) {
      line(g, x, 882, x + j * 47, 914, "#4ec4fd", 21);
      line(g, x + j * 37, 901, x + j * 37, 884, "#f7ce6d", 8);
    }
    slab(g, x - 13, 849, 26, 71, "#e9faff", 13);
    oval(g, x, 890, 10, 18, "#4f59bc");
    text(g, "◀      " + fleet.length + "      ▶", 360, 963, 27, "#a6c4f5");
    if (wait) text(g, "✓", 360, 467, 75);
  }
  onSurge(c, () => { for(const b of cover) b.live=true; rain.length=0; shield=8; });
  return {
    draw,
    update,
    solve,
    move(p: Pt) {
      if (down) steer(p);
    },
    down(p: Pt) {
      steer(p);
      down = true;
      shoot();
    },
    up() {
      down = false;
    },
    act: shoot,
    dir(d: Dir) {
      if (call) docking = true;
      if (d === "up") shoot();
      else if (d !== "down") aim = clamp(x + (d === "right" ? 52 : -52), 32, 688);
    },
    dbg: () => ({
      x,
      aim,
      wave,
      clock,
      shots,
      kills,
      chips,
      chain,
      jackpot,
      counter,
      beat,
      repelled,
      repairs, charge, loading: !!call, selected, hover,
      turns,
      bonus,
      shield,
      drop,
      pace: pace(),
      live: fleet.length,
      cover,
      bolt,
    }),
  };
}
