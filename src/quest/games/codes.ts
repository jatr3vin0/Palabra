import { horizon, tone } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { slab, line, ring, type G } from "./field";
export const adivina: GameDef = {
  id: "adivina",
  mechanic: "letter-deduction",
  name: { es: "Clave de colores", en: "Color Code" },
  theme: "night",
  icon: "🟩",
  goal: 3,
  howto: {
    es: "Descifra la palabra. Verde confirma la posición. Amarillo indica otra posición.",
    en: "Green confirms a position. Yellow means a different position.",
  },
  make: (c) => guided(c,"adivina",()=>codes(c, true)),
};
const letters = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
const fill = ["#51617b", "#ffcc6b", "#45d7a8"];
const bank = [
  "FKRF",
  "VLLZ",
  "QQSJ",
  "RTKW",
  "KFVS",
  "RDDF",
  "QBRZX",
  "XLNVQ",
  "SSKDV",
  "OKPPD",
  "ZXZWG",
  "ZTTKF",
  "VRQQWZ",
  "FZGKPD",
  "KSQQLZ",
  "RRSXVP",
  "VLLLLV",
];
export function grade(secret: string, probe: string) {
  const match = new Array<number>(probe.length).fill(0);
  const unused = secret.split("");
  for (let i = 0; i < probe.length; i++)
    if (probe[i] === secret[i]) {
      match[i] = 2;
      unused[i] = "";
    }
  for (let i = 0; i < probe.length; i++)
    if (!match[i]) {
      const j = unused.indexOf(probe[i]);
      if (j >= 0) {
        match[i] = 1;
        unused[j] = "";
      }
    }
  return match;
}
function label(g: G, t: string, x: number, y: number, size = 27, color = "#fff", width = 675) {
  g.font = "900 " + size + "px system-ui";
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y, width);
}
type Row = { probe: string; result: number[] };
export function codes(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  let secret = "",
    entry = "",
    cursor = 0,
    round = 0,
    tries = 0,
    wait = 0,
    next = 0.9,
    note = "",
    success = false,
    feedback = 0,
    focus = -1;
  const rows: Row[] = [],
    keys = new Int8Array(27);
  let candidates: string[] = [],
    plan = "";
  const quota = radio ? c.goal : 3;
  let word: Round["target"] | undefined;
  const used = new Set<string>();
  function fold(s: string) {
    return s
      .toLocaleUpperCase("es")
      .replaceAll("Á", "A")
      .replaceAll("É", "E")
      .replaceAll("Í", "I")
      .replaceAll("Ó", "O")
      .replace(/[ÚÜ]/g, "U")
      .replace(/[^A-ZÑ]/g, "");
  }
  let cash = 2,
    trap = "",
    ward = false,
    penalty = 0,
    run = 0,
    lane = 0,
    seen = false,
    clue = "",
    floor = 1,
    loot = "",
    tour = 0,
    doors = 0,
    px = 0,
    py = 0,
    targetX = 0,
    targetY = 0;
  const keysWon = new Set<number>(),
    day = Math.floor(Date.now() / 86400000);
  const limit = () => 6 - Number(floor >= 4) - penalty;
  const daily = () => round === quota - 1;
  function buy(i: number) {
    if (!word || wait || c.over) return;
    if (i === 3) {
      const k = [...keysWon].find((j) => !(doors & (1 << j)));
      if (k === undefined) return;
      targetX = k;
      targetY = k % 2;
      doors |= 1 << k;
      cash++;
      tour++;
      c.sfx("flip");
      return;
    }
    if (cash < 1 + Number(i === 2)) {
      c.sfx("bad");
      return;
    }
    if (i === 0) {
      if (seen) return;
      seen = true;
    }
    if (i === 1) c.say(word.es);
    if (i === 2) {
      let k = secret.split("").findIndex((_, j) => !keysWon.has(j) && clue[j] === "·");
      if (k < 0) return;
      clue = clue.slice(0, k) + secret[k] + clue.slice(k + 1);
    }
    cash -= 1 + Number(i === 2);
    c.sfx("tick");
  }
  function deal() {
    const pool = c.pool().filter((w) => w.es.length <= 22 && w.en.length <= 26 && fold(w.es));
    const eligible = pool.filter(
      (w) => (daily() || !used.has(w.id)) && fold(w.es).length >= 3 && fold(w.es).length <= 9,
    );
    const exact = eligible.filter(
      (w) => fold(w.es).length === Math.min(7, 3 + (daily() ? quota : floor) + Math.floor((level - 1) / 4)),
    );
    const from = exact.length ? exact : eligible.length ? eligible : pool;
    word = c.round(1, {
      from: daily() && from.length ? [from.slice().sort((a, b) => a.id.localeCompare(b.id))[day % from.length]] : from,
      speak: false,
      mode: "e2w",
    }).target;
    used.add(word.id);
    secret = fold(word.es);
    candidates = Array.from(new Set(pool.map((w) => fold(w.es)).filter((t) => t.length === secret.length)));
    c.setPrompt({ say: adivina.howto.es, es: "◆ ".repeat(Math.min(10, secret.length)), en: limit() + " tries" });
  }
  function setup() {
    trap = "";
    px = py = targetX = targetY = penalty = run = lane = doors = tour = 0;
    keysWon.clear();
    seen = level <= 2;
    loot = "";
    if (radio) deal();
    else {
      const len = 4 + ((round + level - 1) % 3);
      candidates = bank.filter((w) => w.length === len);
      secret = candidates[(round + level + tries) % candidates.length];
    }
    clue = "·".repeat(secret.length);
    rows.length = 0;
    keys.fill(-1);
    entry = plan = note = "";
    cursor = 0;
    focus = -1;
    feedback = 0;
    next = 1.5;
    success = false;
  }
  setup();
  function submit() {
    if (entry.length !== secret.length) {
      note = "FILL ALL SLOTS";
      feedback = 1;
      return;
    }
    if (rows.some((r) => r.probe === entry)) {
      note = "ALREADY TRIED";
      feedback = 1;
      return;
    }
    const result = grade(secret, entry);
    if (trap && entry.includes(trap) && !penalty) {
      if(ward) { ward=false; trap=""; c.fx.popup(360,420,"Shield","#8effee"); } else penalty = 1;
      if(penalty) c.fx.popup(280, 385, "−1", "#fa6");
    }
    result.forEach((v, j) => {
      if (v === 2) {
        run = Math.min(secret.length, run + 1);
        if (!keysWon.has(j)) {
          keysWon.add(j);
          cash++;
        }
      } else if (v === 1) lane = 1 - lane;
    });
    if (level >= 4 && !trap) {
      trap = entry.split("").find((k) => !secret.includes(k)) || "";
      if (trap) c.say(T.trapLetter);
    }
    targetX = run;
    targetY = lane;
    rows.push({ probe: entry, result });
    for (let j = 0; j < entry.length; j++) {
      const i = letters.indexOf(entry[j]);
      keys[i] = Math.max(keys[i], result[j]);
    }
    success = entry === secret;
    entry = plan = "";
    cursor = 0;
    feedback = 0;
    if (success || rows.length >= limit()) {
      wait = 2.2;
      tries++;
      if (word) {
        c.answer(success, 360, 420, word, true);
        c.setPrompt({ say: word.es, es: word.es, en: word.en, emoji: word.emoji });
      }
      if (success) {
        ward = true;
        if (daily()) {
          loot = rows.length <= 2 ? "🏆" : rows.length <= 4 ? "💎" : "🪙";
          c.extraCoins += Math.max(1, 7 - rows.length);
        }
        if (tour >= 2) c.extraCoins += 2;
        if (rows.length === 1) c.extraCoins += 2;
        floor++;
        round++;
        c.sfx("good");
        c.extraCoins += Math.max(0, 4 - rows.length);
      } else {
        floor = Math.max(1, floor - 1);
        c.hurt(360, 428);
      }
    } else c.sfx("flip");
  }
  function press(k: string) {
    if (wait || c.over) return;
    if (k === "OK") {
      submit();
      return;
    }
    feedback = 0;
    if (k === "Backspace") {
      if (!cursor && entry) cursor = entry.length;
      if (cursor) {
        entry = entry.slice(0, cursor - 1) + entry.slice(cursor);
        cursor--;
      }
      return;
    }
    if (k.length !== 1 || !letters.includes(k) || cursor >= secret.length) return;
    entry = entry.slice(0, cursor) + k + entry.slice(cursor + 1);
    cursor++;
    c.sfx("tick");
  }
  function typed(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || c.over || e.repeat) return;
    const k = e.key === "Backspace" ? e.key : e.key.length === 1 ? fold(e.key) : e.key;
    if (k === "Backspace" || (k.length === 1 && letters.includes(k))) {
      e.stopPropagation();
      e.preventDefault();
      focus = -1;
      press(k);
    }
  }
  if (typeof window !== "undefined") window.addEventListener("keydown", typed, true);
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    px += (targetX - px) * Math.min(1, dt * 5);
    if (Math.abs(px - targetX) < 0.22) py += (targetY - py) * Math.min(1, dt * 8);
    feedback -= dt;
    next -= dt;
    if (wait) {
      wait -= dt;
      if (wait <= 0) {
        wait = 0;
        if (round === quota) c.finish(true);
        else setup();
      }
    }
  }
  function solve() {
    if (wait || next > 0) return;
    if (!plan) {
      const valid = candidates.filter((w) => rows.every((r) => grade(w, r.probe).every((v, i) => r.result[i] === v)));
      if (!rows.length && radio) {
        plan = "AEOSRINTLUCMDPBVGYHQFJ".slice(0, secret.length);
      } else {
        // Prefer candidates that separate the remaining possibilities into small groups.
        let best = Infinity;
        for (const probe of valid.slice(0, 50)) {
          const buckets = new Map<string, number>();
          let cost = 0;
          for (const w of valid) {
            const k = grade(w, probe).join(""),
              n = buckets.get(k) ?? 0;
            buckets.set(k, n + 1);
            cost += 2 * n + 1;
          }
          if (cost < best) {
            best = cost;
            plan = probe;
          }
        }
      }
    }
    if (entry.length < plan.length) {
      press(plan[entry.length]);
      next = radio ? 0.42 : 0.57;
    } else {
      press("OK");
      next = 1.35;
    }
  }
  function draw(g: G) {
    g.fillStyle = "#15172e";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    const len = secret.length,
      w = Math.min(104, 564 / len);
    label(g, (daily() ? "🎁 " : "▲ " + floor + "  ") + "🪙" + cash, 90, 186, 25, "#7ce0c4", 168);
    label(
      g,
      feedback > 0
        ? note
        : wait
          ? secret
          : (seen && word ? word.emoji + " " : "") +
            (word && (rows.length >= 2 || c.hintOn) ? word.en + " " : "") +
            clue +
            (trap ? " ⚠ " + trap : ""),
      434,
      186,
      24,
      feedback > 0 ? "#ffc080" : "#fee8ac",
      505,
    );
    for (let j = 0; j < limit(); j++)
      for (let i = 0; i < len; i++) {
        const x = 298 + (i - (len - 1) / 2) * w,
          y = 241 + 49 * j,
          r = rows[j],
          active = j === rows.length && !wait;
        const k = r ? r.probe[i] : active ? entry[i] : "";
        slab(g, x - w / 2 + 3, y - 22, w - 6, 44, r ? fill[r.result[i]] : active ? tone(c,4) : "#11163394", 10);
        if(active&&!k&&c.hintOn)label(g,secret[i],x,y,27,"#77efdc");
        if (k) label(g, k, x, y, 34, r && r.result[i] ? "#172442" : "#fff");
        if (i === cursor && active) line(g, x - w * 0.3, y + 21, x + w * 0.3, y + 21, "#68ffe2", 4);
      }
    slab(g, 599, 221, 111, 111, "#573f60");
    label(g, "⌫", 654, 276, 39);
    for (let i = 0; i < 4; i++) {
      slab(g, 594, 336 + 64 * i, 120, 60, i === 3 ? "#345966" : "#34365d");
      label(g, ["🖼 1", "🔊 1", "A  2", "🔑 " + (keysWon.size - tour)][i], 654, 367 + 64 * i, 25);
    }
    for (let j = 0; j <= len; j++) {
      const tx = 44 + (488 * j) / len;
      for (let l = 0; l < 2; l++) {
        slab(g, tx - 21, 511 + l * 39, 44, 37, (j + l) % 3 === 1 ? "#2f4459" : "#264160");
        if (j < len && keysWon.has(j) && l === j % 2)
          label(g, doors & (1 << j) ? "✓" : secret[j], tx, 530 + l * 39, 21, "#fc7");
      }
    }
    label(g, success ? "🏆" : "🚪", 554, 550, 32);
    label(g, "🐺", 44 + (488 * rows.length) / limit(), 571, 27);
    label(g, "🧑‍🚀", 44 + (488 * px) / len, 528 + py * 30, 34);
    for (let j = 0; j < 28; j++) {
      const x = 51 + (j % 7) * 103,
        y = 645 + 101 * Math.floor(j / 7);
      const v = keys[j];
      slab(g, x - 49, y - 48, 98, 96, j === 27 ? "#36c9ac" : v >= 0 ? fill[v] : tone(c,3), 13);
      label(g, letters[j] ?? "OK", x, y, 33, j === 27 || v > 0 ? "#142333" : "#fff");
      if (focus === j) ring(g, x, y, 43, "#ffe68e");
    }
    if (wait) {
      slab(g, 60, 395, 600, 117, "#12172cf5");
      label(
        g,
        (success ? loot + " ✓  " : "") + (word?.es ?? secret),
        360,
        453,
        39,
        success ? "#64e1b5" : "#ff9676",
        560,
      );
    }
  }
  function control(d: Dir) {
    if (focus < 0) focus = 0;
    else focus = (focus + (d === "left" ? -1 : d === "right" ? 1 : d === "up" ? -7 : 7) + 28) % 28;
  }
  onSurge(c, () => { cash+=3; });
  return {
    update,
    draw,
    solve,
    hint() {
      if (!word || wait) return;
      c.setPrompt({ say: adivina.howto.es, sub: word.en, emoji: word.emoji });
      note = secret[0] + " · " + word.en;
      feedback = 5;
    },
    dir: control,
    act() {
      press(focus < 0 ? "OK" : (letters[focus] ?? "OK"));
    },
    down(p: Pt) {
      focus = -1;
      if (p.x > 590 && p.y >= 336 && p.y < 594) buy(Math.min(3, Math.floor((p.y - 336) / 64)));
      else if (p.y >= 594) {
        const j = Math.floor(p.x / 103) + Math.min(3, Math.floor((p.y - 594) / 101)) * 7;
        press(letters[j] ?? "OK");
      } else if (p.x > 590 && p.y < 340) press("Backspace");
      else if (p.y > 218 + 49 * rows.length && p.y < 264 + 49 * rows.length && p.x < 590) {
        const w = Math.min(104, 564 / secret.length);
        cursor = Math.max(0, Math.min(entry.length, Math.floor((p.x - 298) / w + secret.length / 2)));
      }
    },
    destroy() {
      if (typeof window !== "undefined") window.removeEventListener("keydown", typed, true);
    },
    dbg: () => ({
      rows,
      cash,
      trap,
      run,
      lane,
      floor,
      entry,
      cursor,
      round,
      tries,
      wait,
      keys: Array.from(keys),
      length: secret.length,
      success,
    }),
  };
}
