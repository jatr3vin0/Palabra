import { horizon } from "./horizons";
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
  goal: 3,
  howto: {
    es: "Deslízate y dispara. Estaciónate bajo el refugio nombrado para repararlo.",
    en: "Slide and fire. Park under the named shelter to repair it.",
  },
  make: (c) => guided(c, "invasores", () => outpost(c, true)),
};
type Drone = { col: number; row: number };
type Block = Pt & { live: boolean; id: number };
type Countershot = Pt & { type: number; origin: number };
const dangerTop = 861;
const dangerBottom = 920;
const shipRadius = 36;
const shotX = (p: Countershot, y: number) =>
  p.type === 1 ? p.origin + Math.sin(y * 0.041) * 38 : p.origin;
const shotSpeed = (p: Countershot) => p.type === 2 ? 195 : 243;
function text(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 27,
  col = "#fff9ce",
) {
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
    rain: Countershot[] = [];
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
  const release = Array<number>(7).fill(0);
  const heldDrop = Array<number>(7).fill(0);
  let rejected = -1,
    payout = 0,
    perfect = 0,
    settle = 0;
  const bountyWord = () =>
    mark?.options[
      Math.max(0, Math.floor((bounty + 80) / 190)) % mark.options.length
    ];
  const cycle = () => (shots ? ((shots - 1) % 7) + 1 : 0);
  const quota = () => Math.ceil((wave * c.goal) / 2);
  const heldAt = Array<number>(7).fill(0);
  const pauses = Array<number>(7).fill(0),
    names = [T.boltLine, T.boltSnake, T.boltRoll];
  const token = (a: Drone) =>
    mark?.options[(fleet.length === 1 ? turns : a.col) % mark.options.length];
  const width = () => 6 + Number(level > 4);
  const pace = () =>
    fleet.length === 1
      ? 211 + level * 2
      : 44 +
        level * 2 +
        wave * 6 +
        92 * (1 - fleet.length / (width() * 3)) ** 2;
  const X = (a: Drone) => {
      const to = shift + 100 + a.col * (520 / (width() - 1));
      return pauses[a.col]
        ? heldAt[a.col]
        : to + (heldAt[a.col] - to) * release[a.col];
    },
    Y = (a: Drone) =>
      271 + a.row * 71 + (pauses[a.col] ? heldDrop[a.col] : drop);
  let call: Round | undefined,
    cooldown = 3,
    hover = 0,
    selected = -1,
    repairs = 0;
  function repair(dt: number) {
    if (!radio || c.progress >= Math.ceil((wave * c.goal) / 2)) return;
    if (!call) {
      cooldown -= dt;
      if (cooldown > 0) return;
      mark = call = c.round(3, { mode: "w2p" });
      lastVoice = clock;
      selected = -1;
      hover = 0;
    }
    if (clock < 1.15) return;
    const place = Math.round((x - depot(0)) / 227);
    if (place < 0 || place > 2 || Math.abs(x - depot(place)) > 65) {
      rejected = -1;
      hover = 0;
      selected = -1;
      return;
    }
    if (place === rejected) return;
    rejected = -1;
    if (place !== selected) {
      selected = place;
      hover = 0;
    }
    hover += dt;
    if (hover < 3) return;
    const w = call.target,
      ok = call.options[place] === w;
    c.answer(ok, x, 733, w, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      for (const b of cover) if (b.id === place) b.live = true;
      shield = 8;
      score += 300;
      repairs++;
    } else {
      shield = 0;
      hover = 0;
      selected = -1;
      rejected = place;
      c.fx.burst(depot(place), 732, "#ff6342", 24);
      // Keep the call and its three fixed locations for the recovery.
      c.say(w.es);
      return;
    }
    call = undefined;
    cooldown = 3.35;
  }
  function setup() {
    call = undefined;
    cooldown = 3;
    wave++;
    mark = call = radio ? c.round(3, { mode: "w2p" }) : undefined;
    rejected = selected = -1;
    hover = 0;
    bounty = -80;
    payout = 0;
    repelled = false;
    tempo = beat = 0;
    pauses.fill(0);
    release.fill(0);
    lastVoice = 0;
    shift = drop = clock = heat = enemyTurn = 0;
    fire = 1.7;
    dx = wave === 1 ? 1 : -1;
    bolt = undefined;
    rain.length = 0;
    cover.length = 0;
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < width(); col++) fleet.push({ row, col });
    for (let i = 0; i < 3; i++)
      for (let j = -3; j <= 3; j++)
        for (let k = 0; k < 3; k++) {
          if ((k === 0 && Math.abs(j) === 3) || (k === 2 && Math.abs(j) <= 1))
            continue;
          cover.push({
            id: i,
            x: depot(i) + j * 21,
            y: 735 + k * 21,
            live: true,
          });
        }
  }
  setup();
  function shoot() {
    if (!fleet.length || wait || heat || bolt || c.over) return;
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
        if (wave === 2) c.finish(true);
        else setup();
      }
      return;
    }
    // The guardian takes over before the session ends. Remaining physics
    // steps in that frame must not fire from a fleet that no longer exists.
    if (!fleet.length) return;
    repair(dt);
    clock += dt;
    heat = Math.max(0, heat - dt);
    shield = Math.max(0, shield - dt);
    const key = Number(c.held("right")) - Number(c.held("left"));
    if (key) aim = clamp(aim + dt * 590 * key, 32, 688);
    x += clamp(aim - x, -dt * 995, dt * 995);
    if (down || c.held("up")) shoot();
    settle -= dt;
    if (clock > 4) bounty += dt * 125;
    if (bounty > 815) bounty = -250;
    for (let i = 0; i < 7; i++)
      if (release[i] > 0) release[i] = Math.max(0, release[i] - dt * 6);
    tempo += dt;
    if (tempo > 27 / pace()) {
      tempo = 0;
      beat++;
      c.sfx(beat % 4 ? "tick" : "flip");
      for (let i = 0; i < 7; i++)
        if (pauses[i] > 0 && --pauses[i] === 0) release[i] = 1;
    }
    shift += pace() * dt * dx;
    for (const a of fleet) {
      if ((dx > 0 && X(a) > 673) || (dx < 0 && X(a) < 47)) {
        dx *= -1;
        drop += 8 + wave;
        if (
          mark &&
          radio &&
          clock - lastVoice > Math.max(1.1, 2.6 - drop / 150)
        ) {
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
      p.y += dt * shotSpeed(p);
      p.x = shotX(p, p.y);
      if (chip(p)) p.y = 1100;
      if (!shield && p.y > dangerTop && p.y < dangerBottom && Math.abs(p.x - x) < shipRadius) {
        p.y = 1100;
        shield = 4.4;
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
    if (
      Math.abs(bolt.x - bounty) < 51 &&
      Math.abs(bolt.y - 204) < 25 &&
      clock > 4
    ) {
      bonus++;
      const jackpotHit = mark && bountyWord() === mark.target;
      const lucky = jackpotHit && cycle() === 7;
      payout = lucky
        ? 2500
        : jackpotHit
          ? 1000 + cycle() * 100
          : 100 + cycle() * 25;
      score += payout;
      settle = 1.4;
      c.fx.burst(bounty, 205, lucky ? "#ffdf5d" : "#66dafe", lucky ? 42 : 18);
      if (lucky) {
        perfect++;
        c.extraCoins += 5;
      }
      if (jackpotHit) {
        jackpot++;
        shield = 6;
        c.fx.popup(360, 336, "★ +" + payout, "#ffe48d");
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
      if (Math.abs(X(a) - bolt.x) > 32 || Math.abs(Y(a) - bolt.y) > 27)
        continue;
      const correct = mark && token(a) === mark.target;
      if (fleet.length === 1 && radio && c.progress < quota()) {
        bolt = undefined;
        c.sfx("tick");
        return;
      }
      if (fleet.length === 1 && mark && !correct) {
        bolt = undefined;
        c.sfx("tick");
        shield = 2.1;
        return;
      }
      if (correct && fleet.length === 1) score += 750;
      if (a.row === 2) {
        heldAt[a.col] = X(a);
        heldDrop[a.col] = drop;
        pauses[a.col] = 2;
        c.fx.burst(X(a), Y(a), correct ? "#ffe88b" : "#a5ffff", 19);
        if (correct) {
          c.fx.popup(X(a), Y(a) - 44, "Ⅱ ×2", "#c1fffb");
          for (const p of rain) if (Math.abs(p.origin - X(a)) < 56) p.y = 1100;
        }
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
        if (chain % 3 === 0) {
          shield = Math.max(shield, 4);
          c.fx.popup(x, 780, "escudo ×" + chain, "#8afff0");
          c.fx.burst(x, 875, "#5fffe3", 30);
        }
      } else chain = 0;
      fleet.splice(i, 1);
      score += (3 - a.row) * 40;
      kills++;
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
    aim = clamp(p.x, 32, 688);
  }
  function dodge(goal: number) {
    for (const p of rain) {
      const seconds = (dangerTop - p.y) / shotSpeed(p);
      if (p.y >= dangerBottom || seconds > 0.5 ||
          shield > (dangerBottom - p.y) / shotSpeed(p)) continue;
      const start = shotX(p, Math.max(dangerTop, p.y));
      const end = shotX(p, dangerBottom);
      const middle = shotX(p, (Math.max(dangerTop, p.y) + dangerBottom) / 2);
      const left = Math.min(start, middle, end) - shipRadius - 14;
      const right = Math.max(start, middle, end) + shipRadius + 14;
      if ((x < left && goal < left) || (x > right && goal > right)) continue;
      const preferLeft = x < left || (x <= right && x - left <= right - x);
      return left < 32 || (!preferLeft && right <= 688)
        ? clamp(right + 6, 32, 688)
        : clamp(left - 6, 32, 688);
    }
    return goal;
  }
  function solve() {
    if (wait || c.over || !fleet.length) return;
    if (call) {
      aim = dodge(depot(call.options.indexOf(call.target)));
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
    const firingLane = clamp(dest, 32, 688);
    aim = dodge(firingLane);
    if (aim === firingLane && Math.abs(x - aim) < (fleet.length === 1 ? 33 : 21)) shoot();
  }
  function draw(g: G) {
    g.fillStyle = "#0b1128";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 95; i++)
      oval(
        g,
        (i * 1537) % 719,
        (i * 669 + clock * 15) % 1000,
        1 + (i % 3),
        2,
        "#8da5df88",
      );
    oval(g, 585, 514, 155, 155, "#262557");
    oval(g, 556, 493, 145, 147, "#191940");
    for (const p of rain) {
      const landing = shotX(p, (dangerTop + dangerBottom) / 2);
      if (p.y < 676 || p.y >= dangerTop || Math.abs(landing - x) >= 150 ||
          shield > (dangerBottom - p.y) / shotSpeed(p)) continue;
      line(g, p.x, p.y, landing, 930, "#ff853580", 4);
      slab(g, landing - shipRadius, 928, shipRadius * 2, 9, "#ff6735", 5);
      text(g, "¡cuidado!", clamp(landing, 78, 640), 827, 22, "#ffe5ae");
      break;
    }
    text(g, "◆ " + wave + " / 2", 111, 179, 24);
    text(g, String(score).padStart(6, "0"), 604, 179, 24, "#ffd45d");
    if (clock > 4) {
      oval(g, bounty, 200, 28, 21, "#66dafe");
      oval(g, bounty, 207, 52, 11, "#ffcd5c");
      const w = bountyWord();
      if (w && bounty >= 0 && bounty <= 720) {
        const xx = clamp(bounty, 82, 638);
        slab(g, xx - 79, 188, 158, 34, "#272550", 12);
        g.font = "800 22px system-ui";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = cycle() === 7 ? "#ffdd75" : "#fff";
        g.fillText(w.es, xx, 206, 148);
      }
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
      for (const j of [-1, 1])
        oval(g, u + j * 11, v - 2, 5, 6, drop > 380 ? "#ff3232" : "#fff5bc");
      if (
        mark &&
        (a.row === 2 ||
          fleet.length === 1 ||
          (drop > 380 && token(a) === mark.target))
      )
        c.item(g, token(a)!, mark.mode, u, v, 55, {
          hl: +(c.hintOn && token(a) === mark.target),
        });
      if (a.row === 2 && mark)
        line(g, u - 19, v - 30, u + 19, v - 30, "#ffe082", 5);
      if (pauses[a.col]) {
        ring(g, u, v, 38, "#98ffff");
        text(g, "Ⅱ", u, v, 24, "#fff");
      }
      if (fleet.length === 1 && radio && c.progress < quota())
        ring(g, u, v, 39, "#ffb459");
    }
    for (const a of cover)
      if (a.live) slab(g, a.x - 10, a.y - 10, 20, 20, "#67dcb7", 4);
    if (call)
      call.options.forEach((w, i) => {
        const u = depot(i);
        c.item(g, w, call!.mode, u, 657, 93, {
          hl: +(c.hintOn && w === call!.target),
        });
        if (i === selected) ring(g, u, 657, 55, "#ffda63", hover / 3);
      });
    if (bolt) line(g, bolt.x, bolt.y, bolt.x, bolt.y + 37, "#fff379", 8);
    for (const a of rain) {
      if (a.type === 2) ring(g, a.x, a.y, 17, "#ffcc61");
      if (a.type === 1)
        line(g, a.x - 16, a.y - 13, a.x + 9, a.y - 7, "#fa7fff", 7);
      line(g, a.x, a.y - 23, a.x, a.y, "#ff705c", 8);
      oval(g, a.x, a.y, 7, 7, "#fff0c2");
    }
    if (drop > 380) {
      text(g, T.invasionAlert, 360, 586, 34, "#ff7287");
      line(g, 8, 240, 8, 840, "#ff6168", 6 + Math.sin(clock * 15) * 3);
    }
    slab(g, 258, 164, 204, 38, "#1d2146", 14);
    if (settle > 0) text(g, "+" + payout, 360, 184, 25, "#ffe786");
    else
      for (let j = 0; j < 7; j++)
        oval(
          g,
          279 + 27 * j,
          183,
          9,
          9,
          j < cycle() ? (j === 6 ? "#ffe154" : "#6efcf6") : "#424a75",
        );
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
  onSurge(c, () => {
    for (const b of cover) b.live = true;
    rain.length = 0;
    shield = 8;
  });
  return {
    draw,
    update,
    solve,
    hint() {
      if (mark) c.say(mark.target.es);
    },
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
      if (d === "up") shoot();
      else if (d !== "down")
        aim = clamp(x + (d === "right" ? 52 : -52), 32, 688);
    },
    dbg: () => ({
      word: mark?.target.es,
      target: call ? call.options.indexOf(call.target) : -1,
      hover,
      pauses,
      payout,
      perfect,
      bounty,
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
      repairs,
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
