import { passport } from "./passport";
import type { GameCtx, Result } from "../engine";
import { S } from "../store";
import { line, oval, tau, type G } from "./field";
import { insignia } from "./insignia";
import { festival, specials } from "./surge";
import { omens } from "./pilgrimageEvents";
import type { LessonId } from "./lessons";

export const family = ["Sol", "Luna", "Mar", "Río", "Paz", "Luz"];
const coats = [
  "#53f5d1",
  "#feaa7b",
  "#82b8ff",
  "#dcadff",
  "#ffdc6a",
  "#fca3cf",
];
const memory = new Map<string, string>();
function read(key: string) {
  try {
    return localStorage.getItem("pal.caravan." + key) ?? memory.get(key);
  } catch {
    return memory.get(key);
  }
}
function write(key: string, value: string) {
  memory.set(key, value);
  try {
    localStorage.setItem("pal.caravan." + key, value);
  } catch {
    /* Ephemeral play in a private tab. */
  }
}
export function player() {
  const slot = Number(read("player"));
  return family[slot] ? slot : 0;
}
export function selectPlayer(slot: number) {
  if (family[slot]) write("player", String(slot));
}
type Mark = {
  slot: number;
  points: number;
  time: number;
  fastest: number;
  stars: number;
  gold: number;
  word: string;
  badge: string;
  bestChain: number;
};
function loadBoard(key: string): Mark[] {
  try {
    const list: Mark[] = JSON.parse(read(key) || "[]");
    return list.filter(
      (r) => family[r.slot] && Number.isFinite(r.points) && r.time > 0,
    );
  } catch {
    return [];
  }
}
const variants = ["Brisa", "Alba", "Lluvia", "Estrellas"] as const;
const rules = [
  "Longer relief",
  "Extra points on pairs",
  "Longer rare powers",
  "Bigger chains",
];
let audio: AudioContext | undefined;
function note(step: number, anticipate = false) {
  if (typeof window === "undefined" || !window.AudioContext || S().muted)
    return;
  try {
    audio ??= new AudioContext();
    const a = audio,
      osc = a.createOscillator(),
      gain = a.createGain(),
      now = a.currentTime;
    const f = anticipate
      ? 390
      : 523 * Math.pow(2, (Math.min(10, step) * 2) / 12);
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.linearRampToValueAtTime(
      f * (anticipate ? 1.5 : 1.08),
      now + 0.13,
    );
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain).connect(a.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  } catch {
    /* No audio device. */
  }
}
// Keep reward randomness separate from word selection and terrain generation.
const entropy = new Uint32Array(1);
function roll() {
  return typeof crypto !== "undefined" && crypto.getRandomValues
    ? crypto.getRandomValues(entropy)[0] / 4294967296
    : Math.random();
}
export function waveRate(seconds: number, variant: number, remix: boolean) {
  if (seconds < 15) return 0.86;
  const i = Math.floor((seconds - 15) / 32),
    within = (seconds - 15) % 32;
  const crest = Math.min(0.16, i * 0.03) + (remix ? 0.1 : 0);
  if (within < 8) return 1 + crest;
  if (within < (variant === 0 ? 22 : 19)) return 0.83;
  if (within < 28) return 1.05 + crest;
  return 0.88;
}
const active = new WeakMap<GameCtx, ReturnType<typeof makeRun>>();
export function runOf(c?: GameCtx | null) {
  return c ? active.get(c) : undefined;
}
export function startRun(
  c: GameCtx,
  id: LessonId,
  level: number,
  reduced: boolean,
) {
  const run = makeRun(c, id, level, reduced);
  active.set(c, run);
  return run;
}
let nextRemix = false;
export function launchRemix(play: () => void) {
  nextRemix = true;
  try {
    play();
  } finally {
    nextRemix = false;
  }
}
function makeRun(c: GameCtx, id: LessonId, level: number, reduced: boolean) {
  const slot = player(),
    name = family[slot],
    remix = nextRemix;
  const road = passport(slot, id, read, write, roll);
  const game = id + "." + slot,
    stamp = game + ".event",
    key = id + "." + level + (remix ? ".remix" : "");
  const [event, formation, repeat, pace] = omens[id],
    symbol = insignia(id);
  const variant = ((Number(read(game + ".visit")) || 0) + 1) % 4;
  write(game + ".visit", String(variant));
  const board = loadBoard(key);
  const best = board.find((r) => r.slot === slot);
  const target = pace * (1 + (level - 1) * 0.052) * (remix ? 0.9 : 1);
  const rival =
    board
      .filter((r) => r.slot !== slot)
      .reverse()
      .find((r) => r.points > (best?.points ?? 0)) ?? best;
  const ghostTime = rival?.time ?? target,
    ghost = rival ? (rival.slot === slot ? "PB" : family[rival.slot]) : "Guide";
  let elapsed = 0,
    countdown = Number(read(stamp)) || Math.ceil(300 + roll() * 300),
    nextSave = 5,
    eventTime = 0,
    eventCount = 0,
    eventAgain = false,
    points = 0,
    chain = 0,
    high = 0,
    gold = 0,
    rare = 0,
    bonus = 0,
    glow = 0,
    last = "",
    goldWord = "",
    ticker = "",
    status = "",
    pulse = 0,
    prev = -1,
    relief = 0,
    hitAt = 0,
    helped = 0;
  const queue: {
    due: number;
    tier: number;
    word: string;
    streak: number;
    award: string;
  }[] = [];
  const bagKey = game + ".deck";
  let bag = read(bagKey) || "";
  function drawTier() {
    if (!/^[012]{1,20}$/.test(bag)) {
      const set = "00000000000000111112".split("");
      for (let j = set.length - 1; j > 0; j--) {
        const i = Math.floor(roll() * (j + 1));
        [set[i], set[j]] = [set[j], set[i]];
      }
      bag = set.join("");
    }
    const tier = Number(bag[0]);
    bag = bag.slice(1);
    write(bagKey, bag);
    return tier;
  }
  function match(ok: boolean, es: string, assisted: boolean, en = "") {
    hitAt = elapsed;
    if (!ok || assisted) {
      pulse = 0;
      chain = 0;
      if (assisted && ok) helped++;
      return;
    }
    high = Math.max(high, ++chain);
    last = es || last;
    queue.push({
      due: elapsed + 0.68,
      award: road.collect(es, en),
      tier: drawTier(),
      word: es,
      streak: chain,
    });
    note(0, true);
  }
  function pay() {
    const item = queue.shift()!;
    const { tier, word, streak } = item;
    bonus =
      (tier === 2 ? 125 : tier ? 38 : 10) +
      (variant === 1 && streak % 2 === 0 ? 8 : 0) +
      Math.min(streak, 10) * (variant === 3 ? 3 : 2);
    points += bonus;
    if (tier === 2) {
      gold++;
      goldWord = word || goldWord;
    }
    if (tier === 1) rare++;
    if (tier)
      relief = Math.max(
        relief,
        (tier === 2 ? 4 : 1.6) * (variant === 2 ? 1.5 : 1),
      );
    if (item.award === "Bridge") relief = Math.max(relief, 5);
    note(streak);
    status =
      (tier === 2 ? "ORO" : tier ? "RARA" : "+" + bonus) +
      (tier ? " +" + bonus : "") +
      "  ×" +
      streak;
    if (item.award)
      status =
        (item.award === "Bridge" ? "Bridge · 5s slow" : item.award) +
        " · " +
        status;
    pulse = 1.15;
    glow = Math.min(5, streak) + tier * 2;
    if (!reduced)
      c.fx.burst(
        360,
        220,
        tier === 2 ? "#ffe164" : tier ? "#ad90ff" : "#4bffcf",
        5 + glow * 5,
      );
  }
  function tick(dt: number, boss: boolean) {
    if (c.over) return;
    elapsed += dt;
    pulse = Math.max(0, pulse - dt);
    relief = Math.max(0, relief - dt);
    while (queue.length && queue[0].due <= elapsed) pay();
    if (!boss) {
      countdown -= dt;
      if (countdown <= 1.2 && countdown + dt > 1.2) note(1, true);
      if (countdown <= 0) {
        eventTime = repeat + 2;
        eventAgain = true;
        eventCount++;
        countdown = 300 + Math.floor(roll() * 301);
        write(stamp, String(countdown));
        festival(c);
        c.sfx("win");
        if (!reduced) c.fx.confetti(720);
      }
      if (eventTime > 0) {
        eventTime = Math.max(0, eventTime - dt);
        if (eventAgain && eventTime <= 2) {
          eventAgain = false;
          festival(c);
          c.sfx("jump");
        }
      }
      if (elapsed >= nextSave) {
        write(stamp, String(countdown));
        nextSave = elapsed + 5;
      }
    }
    const second = Math.floor(elapsed);
    if (second !== prev) {
      prev = second;
      ticker =
        second +
        "s   " +
        (second % 6 < 3
          ? road.gap() + " mi left" + (road.factor === 2 ? " ×2" : "")
          : ghost + " " + Math.floor(ghostTime) + "s");
    }
  }
  function rate() {
    return waveRate(elapsed, variant, remix) * (relief ? 0.81 : 1);
  }
  function pilgrim(g: G, x: number, y: number, color: string, stars: number) {
    line(g, x - 4, y, x - 7, y + 5, "#e1eeff", 3);
    line(g, x + 4, y, x + 7, y + 5, "#e1eeff", 3);
    oval(g, x, y - 6, 9, 10, color);
    oval(g, x, y - 14, 7, 7, "#ffe3be");
    g.fillStyle = color;
    g.fillRect(x - 10, y - 19, 20, 4);
    g.fillRect(x - 6, y - 24, 12, 7);
    for (let i = 0; i < stars; i++)
      oval(g, x - 12, y - 12 + i * 5, 2, 2, "#ffdd64");
  }
  let strip: G | null = null,
    cachedProgress = -1,
    cachedGoal = -1,
    goalLabel = "",
    scoreLabel = "",
    lastChain = -1,
    lastPoints = -1;
  const intro =
    (remix ? "REMIX · " : "") + variants[variant] + " · " + rules[variant];
  const signal = event + " · " + specials[id][0];
  function draw(g: G, boss: boolean, fraction: number) {
    if (!strip && typeof document !== "undefined")
      strip =
        (
          document.getElementById("pal-race") as HTMLCanvasElement | null
        )?.getContext("2d") ?? null;
    if (strip) {
      const h = strip;
      if (cachedProgress !== c.progress || cachedGoal !== c.goal) {
        cachedGoal = c.goal;
        cachedProgress = c.progress;
        goalLabel = c.progress + "/" + c.goal;
      }
      if (lastChain !== chain || lastPoints !== points) {
        lastChain = chain;
        lastPoints = points;
        scoreLabel = name + " " + points + "  ×" + chain;
      }
      h.setTransform(2, 0, 0, 2, 0, 0);
      h.fillStyle = "#08162f";
      h.fillRect(0, 0, 480, 58);
      h.textBaseline = "middle";
      h.textAlign = "left";
      h.font = "800 22px system-ui";
      h.fillStyle = "#f8f6e6";
      h.fillText(ticker, 11, 15, 175);
      h.fillStyle = coats[slot];
      h.fillText(goalLabel, 11, 43, 83);
      const start = 101,
        span = 199;
      const a = start + Math.min(1, elapsed / ghostTime) * span,
        b = start + fraction * span;
      line(h, start, 49, start + span, 49, "#516077", 5);
      line(h, start, 49, b, 49, coats[slot], 4);
      pilgrim(h, a, 47, "#fb9466", rival?.stars ?? 0);
      pilgrim(h, b, 50, coats[slot], best?.stars ?? 0);
      h.textAlign = "right";
      h.fillStyle = coats[slot];
      h.fillText(scoreLabel, 469, 43, 146);
      if (queue.length) {
        const k = queue[0],
          q = Math.min(1, 1 - (k.due - elapsed) / 0.68);
        h.fillStyle = "#ffe18a";
        h.fillText(k.word || "BONUS", 469, 14, 233);
        line(h, 310, 27, 310 + q * 156, 27, "#ffda72", 3);
      } else if (pulse) {
        h.font = "900 " + (22 + Math.floor(glow * pulse)) + "px system-ui";
        h.fillStyle = "#ffd468";
        h.fillText(status, 469, 15, 209);
      } else {
        h.fillStyle = "#b1dbff";
        h.fillText(
          elapsed < 4
            ? intro
            : boss
              ? "Guardian"
              : c.hintOn
                ? "Guided · no bonus"
                : "Tap for trail",
          469,
          14,
          223,
        );
      }
    }
    g.save();
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "900 25px system-ui";
    if (!boss && (countdown < 1.2 || eventTime > 0)) {
      const t = repeat + 2 - eventTime;
      if (!reduced && eventTime > 0)
        for (let i = 0; i < 16; i++) {
          const q = i / 16,
            angle = t * 1.7 + q * tau;
          let x = 360 + 304 * Math.cos(angle),
            py = 582 + 312 * Math.sin(angle);
          switch (formation) {
            case 0:
              x = ((t * 336 + i * 94) % 870) - 80;
              py = 522 + Math.abs(7 - i) * 40;
              break;
            case 1:
              x = 48 + q * 664;
              py = 677 - 205 * Math.abs(Math.sin(q * 5 + t * 2));
              break;
            case 2:
              x = 50 + ((i * 137) % 640);
              py = 960 - ((t * 207 + i * 73) % 700);
              break;
            case 3:
              x = 70 + q * 612;
              py = 612 + 164 * Math.sin(t * 4 + q * 9);
              break;
            case 4:
              x = 52 + i * 41;
              py = 280 + ((t * 240 + i * 81) % 655);
              break;
            case 5:
              x = 360 + Math.cos(angle) * ((t * 216) % 370);
              py = 568 + Math.sin(angle) * ((t * 216) % 370);
              break;
            case 6:
              x = 360 + 288 * Math.sin(angle);
              py = 592 + 188 * Math.sin(angle * 2);
              break;
          }
          g.globalAlpha = 0.48;
          symbol(g, x, py, 44, "#ffe681");
        }
      g.globalAlpha = 1;
      g.fillStyle = "#131331ef";
      g.fillRect(90, 294, 540, 50);
      g.fillStyle = "#ffde75";
      g.textAlign = "center";
      g.fillText(signal, 360, 319, 514);
    }
    g.restore();
  }
  function finish(r: Result) {
    while (queue.length) pay();
    const time = Math.max(0.1, Math.round(elapsed * 10) / 10);
    const total =
      points +
      Math.round((500 * target) / (time + target)) +
      Math.max(0, c.lives) * 12;
    const record = r.win && (!best || total > best.points);
    if (record && best) {
      note(10);
      c.sfx("win");
    }
    const mark: Mark = {
      slot,
      points: total,
      time,
      fastest: Math.min(best?.fastest ?? Infinity, time),
      stars: r.stars,
      gold,
      word: goldWord || last,
      badge: gold ? "Oro" : high >= 5 ? "Racha" : r.win ? "Meta" : "",
      bestChain: high,
    };
    if (r.win) {
      const at = board.findIndex((b) => b.slot === slot);
      if (record) {
        if (at >= 0) board.splice(at, 1);
        board.push(mark);
      } else if (best) best.fastest = mark.fastest;
      board.sort((a, b) => b.points - a.points || a.time - b.time);
      write(key, JSON.stringify(board));
    }
    const display = board.slice();
    if (display.length < 2) {
      for (let i = 0; i < 3; i++)
        display.push({
          slot: 6 + i,
          points: [90, 300, 560][i],
          time: Math.round(target * [1.4, 1, 0.8][i]),
          fastest: 0,
          stars: i + 1,
          word: "",
          badge: "Guide",
          gold: 0,
          bestChain: 0,
        });
    }
    display.sort((a, b) => b.points - a.points || a.time - b.time);
    const rank = display.findIndex((b) => b.slot === slot);
    const above = display[rank - 1],
      personal = display[rank];
    return {
      road: road.summary(),
      board: display,
      rank,
      personal,
      above,
      record,
      mark,
      level,
      id,
      remix,
      slot,
      high,
      helped,
      old: best?.points,
      goal: c.goal,
      progress: c.progress,
    };
  }
  let stopped = false;
  const run = {
    draw,
    match,
    tick,
    rate,
    finish,
    level,
    id,
    remix,
    slot,
    guide: () => {},
    failed: false,
    gap: () => "",
    onStop: undefined as undefined | (() => void),
    stop() {
      if (!stopped) {
        stopped = true;
        run.onStop?.();
      }
    },
    save: () => write(stamp, String(countdown)),
    since: () => elapsed - hitAt,
    stats: () => ({
      elapsed,
      points,
      chain,
      high,
      gold,
      rare,
      helped,
      variant,
      remix,
      event,
      countdown,
      eventCount,
      rate: rate(),
      pending: queue.length,
    }),
  };
  return run;
}
export type Summary = ReturnType<ReturnType<typeof makeRun>["finish"]>;
