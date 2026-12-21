import { horizon, tone } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { oval, glass, slab, line, ring, type G } from "./field";
import { codeVault, paintVault, railHeight, wardOpen } from "./codeVaults";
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
  make: (c) => guided(c, "adivina", () => codes(c, true)),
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
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 27,
  color = "#fff",
  width = 675,
) {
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
  const district = (Math.max(1, level) - 1) % 10 + 1;
  const vault = codeVault(district);
  const vaultArt = radio ? paintVault(district, vault) : undefined;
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
  let wolf = 0,
    wolfX = 0,
    setback = 0,
    snare = 0,
    dailyTurns = 0,
    previousFloor = 1,
    lead = 0,
    gate = -1,
    clock = 0,
    arrival = 0,
    shift = 0,
    fall = false,
    repeat = false,
    final = false,
    tier = 0,
    medal = 0,
    album = 0;
  // A second press on an open door can risk the ward. The normal passage
  // remains safe and awards its usual hint coin without a timing check.
  let rush = 0;
  let replayCoupon = false;
  let vaultClearBonus = 0;
  const steps = () => 6 - Number(floor >= 3) - Number(floor >= 5);
  let laps = 6;
  const limit = () => laps - penalty + setback;
  const rowHeight = () => (limit() > 6 ? 29 : 34);
  const altitude = () =>
    floor +
    (previousFloor - floor) * Math.max(0, 1 - (2.2 - shift) * 1.25) ** 2;
  const recent = new Uint8Array(7);
  const recordKey = "pal.code.medals";
  function medals(prize = 0) {
    try {
      const saved = JSON.parse(localStorage.getItem(recordKey) ?? "{}");
      const best = Number(saved[day]) || 0;
      medal = Math.max(prize, best);
      if (prize > best) {
        saved[day] = prize;

        localStorage.setItem(recordKey, JSON.stringify(saved));
      }
      album = Object.keys(saved).length;
      for (let i = 0; i < 7; i++) recent[i] = Number(saved[day - 6 + i]) || 0;
    } catch {
      medal = Math.max(medal, prize);
      recent[6] = medal;
      if (medal) album = Math.max(1, album);
    }
  }
  if (radio) medals();
  const paceX = (v: number) => 44 + (488 * v) / secret.length;
  const gateX = (i: number) => paceX(i + 0.5);
  const trackY = (x: number, y: number) =>
    516 + y * 29 + (radio ? railHeight(vault, x / secret.length) : 0);
  const wardReadyAt = (i: number) => wardOpen(district, clock, i);
  function riskWard() {
    if (!radio || rush || gate < 0 || wait || c.over) return;
    const x = gateX(gate), y = trackY(gate + 0.5, gate % 2);
    if (wardReadyAt(gate)) {
      rush = 1;
      c.fx.burst(x, y, vault.light, 23);
      c.sfx("flip");
    } else {
      rush = -1;
      note = district >= 8 ? "Ward hit · −1 heart" : "Ward hit · hint coin lost";
      feedback = 1.15;
      c.fx.burst(x, y, "#ff5c47", 34);
      if (district >= 8) c.hurt(x, y);
      else {
        cash = Math.max(0, cash - 1);
        c.sfx("bad");
      }
    }
  }
  function visit(i: number) {
    if (gate === i) return riskWard();
    if (gate >= 0 || wait || !keysWon.has(i) || doors & (1 << i)) return;
    gate = i;
    rush = 0;
    targetX = i + 0.5;
    targetY = i % 2;
    c.sfx("tick");
  }
  const daily = () => round === quota - 1;
  function revealLetter() {
    for (let j = 0; j < secret.length; j++) {
      if (keysWon.has(j) || clue[j] !== "·") continue;
      clue = clue.slice(0, j) + secret[j] + clue.slice(j + 1);
      c.assisted = true;
      return true;
    }
    return false;
  }
  function buy(i: number) {
    if (!word || wait || c.over) return;
    if (i === 3) {
      if (gate >= 0) return riskWard();
      for (const k of keysWon)
        if (!(doors & (1 << k))) {
          visit(k);
          break;
        }
      return;
    }
    if (i === 1 && replayCoupon) {
      replayCoupon = false;
      c.assisted = true;
      c.say(word.es);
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
    if (i === 2 && !revealLetter()) return;
    c.assisted = true;
    cash -= 1 + Number(i === 2);
    c.sfx("tick");
  }
  function deal() {
    const pool = c
      .pool()
      .filter((w) => w.es.length <= 22 && w.en.length <= 26 && fold(w.es));
    const candidatesByLength = pool.filter(
      (w) => fold(w.es).length >= 3 && fold(w.es).length <= 7,
    );
    const pictures = candidatesByLength.filter((w) => w.emoji);
    const bank = level <= 2 && pictures.length ? pictures : candidatesByLength;
    const available = bank.length ? bank : pool;
    const desired = daily() ? 7 : Math.min(7, 3 + floor);
    // In a sparse beginner pool spend the pictures on teaching rounds
    // first and reserve a different spelling for the chest.
    const finals =
      level <= 2 &&
      pictures.length < quota &&
      candidatesByLength.some((w) => !w.emoji)
        ? candidatesByLength.filter((w) => !w.emoji)
        : available;
    const longest = Math.max(...finals.map((w) => fold(w.es).length));
    const finale = finals.filter((w) => fold(w.es).length === longest);
    const list = (finale.length ? finale : available)
      .slice()
      .sort((a, b) => a.id.localeCompare(b.id));
    const chosen = list[day % list.length];
    // Use each distinct spelling before repeating it. A small picture bank
    // still gets first choice even when it cannot fill the whole tower.
    const reserved = chosen ? fold(chosen.es) : "";
    const unused = available.filter(
      (w) => !used.has(fold(w.es)) && fold(w.es) !== reserved,
    );
    const fallback = candidatesByLength.filter(
      (w) => !used.has(fold(w.es)) && fold(w.es) !== reserved,
    );
    const options = unused.length
      ? unused
      : fallback.length
        ? fallback
        : available;
    const distance = Math.min(
      ...options.map((w) => Math.abs(fold(w.es).length - desired)),
    );
    const from =
      repeat && word
        ? [word]
        : daily() && chosen
          ? [chosen]
          : options.filter(
              (w) => Math.abs(fold(w.es).length - desired) === distance,
            );
    word = c.round(1, {
      from: from.length ? from : undefined,
      speak: false,
      mode: "e2w",
    }).target;
    used.add(fold(word.es));
    secret = fold(word.es);
    candidates = Array.from(
      new Set(
        pool.map((w) => fold(w.es)).filter((t) => t.length === secret.length),
      ),
    );
    c.setPrompt({
      say: adivina.howto.es,
      es: "◆ ".repeat(Math.min(10, secret.length)),
      en: limit() + " tries",
    });
  }
  function setup() {
    final = daily();
    previousFloor = floor;
    if (!repeat) dailyTurns = 0;
    setback = snare = 0;
    wolf = wolfX = lead = arrival = tier = 0;
    gate = -1;
    rush = vaultClearBonus = 0;
    replayCoupon = false;
    laps = steps();
    trap = "";
    px = py = targetX = targetY = penalty = run = lane = doors = tour = 0;
    keysWon.clear();
    seen = level <= 2 || repeat;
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
    if (gate >= 0) {
      note = "Opening…";
      feedback = 0.45;
      return;
    }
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
      if (ward) {
        ward = false;
        trap = "";
        c.fx.popup(360, 420, "Shield", "#8effee");
      } else penalty = 1;
      if (penalty) c.fx.popup(280, 385, "−1", "#fa6");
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
    if (final) dailyTurns++;
    wolf = Math.min(laps, rows.length + penalty - setback);
    lead = laps - wolf;
    if (success) {
      run = secret.length;
      targetX = run;
      targetY = 0;
    } else if (result.includes(2)) {
      c.fx.burst(paceX(run), 531, "#7ef9cd", 16);
      c.sfx("tick");
    }
    entry = plan = "";
    cursor = 0;
    feedback = 0;
    if (success || wolf >= laps) {
      previousFloor = floor;
      repeat = !success;
      fall = !success;
      shift = 2.2;
      wait = 2.2;
      tries++;
      if (word) {
        c.answer(success, 360, 420, word, true);
        c.setPrompt({
          say: word.es,
          es: word.es,
          en: word.en,
          emoji: word.emoji,
        });
      }
      if (success) {
        ward = true;
        if (final) {
          tier = dailyTurns <= 2 ? 3 : dailyTurns <= 4 ? 2 : 1;
          loot = tier === 3 ? "Oro" : tier === 2 ? "Plata" : "Bronce";
          if (radio) medals(tier);
          c.extraCoins += Math.max(1, 7 - dailyTurns);
          c.fx.burst(360, 449, "#ffdf77", 52);
        }
        if (lead >= 2) c.extraCoins++;
        c.extraCoins += vaultClearBonus;
        c.fx.burst(525, 528, "#6ffada", 35);
        if (tour >= 2) c.extraCoins += 2;
        if ((final ? dailyTurns : rows.length) === 1) c.extraCoins += 2;
        floor++;
        round++;
        c.sfx("good");
        c.extraCoins += Math.max(0, 4 - (final ? dailyTurns : rows.length));
      } else {
        floor = Math.max(1, floor - 1);
        c.fx.burst(525, 548, "#ff5946", 38);
        if (!word) c.hurt(360, 428);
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
    if (k.length !== 1 || !letters.includes(k) || cursor >= secret.length)
      return;
    entry = entry.slice(0, cursor) + k + entry.slice(cursor + 1);
    cursor++;
    c.sfx("tick");
  }
  function typed(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || c.over || e.repeat) return;
    const k =
      e.key === "Backspace" ? e.key : e.key.length === 1 ? fold(e.key) : e.key;
    if (k === "Backspace" || (k.length === 1 && letters.includes(k))) {
      e.stopPropagation();
      e.preventDefault();
      focus = -1;
      press(k);
    }
  }
  if (typeof window !== "undefined")
    window.addEventListener("keydown", typed, true);
  function turnBack() {
    if (setback || wolf <= 0) return false;
    setback = 1;
    wolf--;
    lead = laps - wolf;
    snare = 1.25;
    c.fx.burst(44 + (488 * wolfX) / laps, 574, "#ffac56", 35);
    c.fx.popup(363, 528, "+1 turno", "#9ffff2");
    c.sfx("pop");
    return true;
  }
  function wardReward(i: number) {
    switch (district) {
      case 1: cash++; break;
      case 2: cash += 2; break;
      case 3: replayCoupon = true; break;
      case 4:
        if (trap) trap = "";
        else cash++;
        break;
      case 5: ward = true; break;
      case 6:
        if (!turnBack()) cash++;
        break;
      case 7:
        if (!revealLetter()) cash++;
        break;
      case 8: cash++; ward = true; break;
      case 9: vaultClearBonus += 2; break;
      default: turnBack(); ward = true;
    }
    feedback = 1.3;
    note = vault.reward;
    c.fx.burst(gateX(i), trackY(i + 0.5, i % 2), "#ffe88d", 42);
    c.sfx("win");
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    clock += dt;
    shift = Math.max(0, shift - dt);
    arrival = Math.max(0, arrival - dt);
    snare = Math.max(0, snare - dt);
    wolfX += Math.max(-dt * 5, Math.min(wolf - wolfX, dt * 4));
    if (
      gate >= 0 &&
      Math.abs(px - targetX) < 0.08 &&
      Math.abs(py - targetY) < 0.12
    ) {
      doors |= 1 << gate;
      tour++;
      if (tour === 2) turnBack();
      cash++;
      arrival = 0.6;
      c.sfx("good");
      c.fx.burst(gateX(gate), trackY(gate + 0.5, gate % 2), "#ffce6d", 20);
      if (rush === 1) wardReward(gate);
      else c.fx.popup(gateX(gate), 488, "+1", "#ffcd59");
      gate = -1;
      targetX = run;
      targetY = lane;
    }
    px += (targetX - px) * Math.min(1, dt * 5);
    if (Math.abs(px - targetX) < 0.22)
      py += (targetY - py) * Math.min(1, dt * 8);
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
    if (wait || next > 0 || gate >= 0) return;
    if (!plan) {
      const valid = candidates.filter((w) =>
        rows.every((r) => grade(w, r.probe).every((v, i) => r.result[i] === v)),
      );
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
  // The date selects one of seven pilgrim seals. The rim records its tier.
  function seal(
    g: G,
    x: number,
    y: number,
    index: number,
    rank: number,
    r: number,
  ) {
    const metal = rank === 3 ? "#ffdf68" : rank === 2 ? "#d2edff" : "#efa276";
    g.save();
    g.translate(x, y);
    g.scale(r / 20, r / 20);
    oval(g, 0, 2, 20, 20, "#481f38");
    oval(g, 0, 0, 20, 20, metal);
    oval(g, 0, 0, 16, 16, "#243553");
    switch (index % 7) {
      case 0: // key
        ring(g, -4, -4, 6, metal);
        line(g, 0, 0, 9, 9, metal, 4);
        line(g, 6, 6, 10, 2, metal, 3);
        break;
      case 1: // mountain pass
        line(g, -11, 7, 0, -9, metal, 4);
        line(g, 0, -9, 11, 7, metal, 4);
        line(g, -11, 7, 11, 7, metal, 3);
        break;
      case 2: // lantern
        ring(g, 0, -7, 5, metal);
        slab(g, -7, -6, 14, 15, metal, 2);
        oval(g, 0, 1, 3, 5, "#fff");
        break;
      case 3: // open book
        slab(g, -11, -8, 10, 16, metal, 2);
        slab(g, 1, -8, 10, 16, metal, 2);
        line(g, 0, -5, 0, 11, "#fff", 2);
        break;
      case 4: // anchor
        ring(g, 0, -7, 4, metal);
        line(g, 0, -3, 0, 10, metal, 3);
        line(g, -10, 2, 0, 10, metal, 4);
        line(g, 10, 2, 0, 10, metal, 4);
        break;
      case 5: // staff
        ring(g, 0, -7, 5, metal);
        line(g, 5, -7, 0, 12, metal, 4);
        break;
      default: // crown
        for (let k = -1; k <= 1; k++)
          line(g, k * 6, 6, k * 10, k === 0 ? -10 : -6, metal, 5);
        slab(g, -9, 3, 18, 6, metal, 2);
    }
    oval(g, -11, -12, 3, 2, "#fff");
    g.restore();
  }
  function draw(g: G) {
    g.fillStyle = "#15172e";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    if (vaultArt) g.drawImage(vaultArt, 0, 241);
    const wardReady = gate >= 0 && wardReadyAt(gate);
    const len = secret.length,
      w = Math.min(104, 564 / len);
    slab(g, 14, 176, 690, 61, "#11192d", 11);
    for (let i = 0; i <= quota; i++) {
      const h = 43 / (quota + 1);
      slab(
        g,
        25,
        228 - (i + 1) * h,
        30,
        h - 1,
        i < floor ? "#49bfb7" : "#465577",
        1,
      );
    }
    oval(
      g,
      61,
      228 - ((altitude() - 0.5) * 43) / (quota + 1),
      6,
      6,
      fall && wait ? "#ff695a" : "#ffe197",
    );
    label(g, "▲" + floor + "  ◈" + cash, 139, 207, 23, "#a9ffde", 134);
    label(
      g,
      feedback > 0
        ? note
        : wait
          ? (word?.en ?? secret)
          : gate >= 0 && !rush
            ? wardReady ? "Gold · tap again to rush" : "Ward · wait for gold"
            : clue + (trap ? " ⚠ " + trap : ""),
      402,
      204,
      28,
      feedback > 0 ? "#ffc080" : "#fee8ac",
      355,
    );
    label(
      g,
      (final ? "★ " : "") + rows.length + "/" + limit(),
      648,
      207,
      23,
      "#fff",
      112,
    );
    if (seen && word && word.emoji) c.item(g, word, "w2p", 650, 307, 64);
    else if (seen && word) label(g, word.en, 650, 301, 20, "#fff", 118);
    else if (album) label(g, "★ " + album, 650, 301, 25, "#ffdb67", 106);
    if (album && final && !wait) {
      for (let j = 0; j < 7; j++) {
        const m = recent[j],
          x = 609 + 14 * j;
        oval(
          g,
          x,
          251,
          6,
          6,
          m === 3
            ? "#ffdb67"
            : m === 2
              ? "#cee6ff"
              : m === 1
                ? "#bf754a"
                : "#324059",
        );
        if (m) oval(g, x - 2, 249, 2, 2, "#fff6c4");
      }
    }
    if (
      word &&
      !wait &&
      (rows.length >= 2 || c.hintOn || (seen && !word.emoji))
    )
      label(g, word.en, 284, 268, 24, "#baffe6", 490);
    else if (radio && !rows.length && !wait)
      label(g, vault.name, 284, 268, 24, vault.light, 490);
    const stride = rowHeight();
    for (let j = 0; j < limit(); j++)
      for (let i = 0; i < len; i++) {
        const x = 298 + (i - (len - 1) / 2) * w,
          y = 305 + stride * j,
          r = rows[j],
          active = j === rows.length && !wait;
        const k = r ? r.probe[i] : active ? entry[i] : "";
        slab(
          g,
          x - w / 2 + 3,
          y - stride / 2 + 1,
          w - 6,
          stride - 2,
          r ? fill[r.result[i]] : active ? tone(c, 4) : "#11163394",
          10,
        );
        if (active && !k && c.hintOn) label(g, secret[i], x, y, 27, "#77efdc");
        if (k) label(g, k, x, y, 27, r && r.result[i] ? "#172442" : "#fff");
        if (i === cursor && active)
          line(
            g,
            x - w * 0.3,
            y + stride / 2 - 3,
            x + w * 0.3,
            y + stride / 2 - 3,
            "#68ffe2",
            4,
          );
      }
    for (let i = 0; i < 5; i++) {
      const y = 366 + 50 * i;
      glass(
        g,
        592,
        y - 23,
        122,
        46,
        i === 4 ? (keysWon.size > tour ? "#0c9686" : "#285469") : "#374873",
        9,
      );
      if (i === 4 && keysWon.size > tour)
        line(g, 602, y + 18, 701, y + 18, "#ffdf76", 4);
      label(
        g,
        i === 0
          ? "⌫"
          : i === 1
            ? seen
              ? "✓"
              : "▧  1"
            : i === 2
              ? "♪  1"
              : i === 3
                ? "A  2"
                : gate >= 0
                  ? rush === 1 ? "✦" : rush < 0 ? "×" : wardReady ? "RUSH" : "WAIT"
                : setback
                  ? "✓ +1"
                  : keysWon.size > tour
                    ? "◆ " + tour + "/2"
                    : "◆ " + (keysWon.size - tour),
        653,
        y,
        25,
        i === 4 && gate >= 0 && wardReady && !rush ? "#ffe88d" : "#fff",
        112,
      );
    }
    // The key path and the rival's shorter turn track use independent scales.
    for (let j = 0; j < len; j++) {
      const x = gateX(j),
        u = 488 / len;
      for (let l = 0; l < 2; l++) {
        const y = trackY(j + 0.5, l);
        slab(
          g,
          x - u / 2 + 1,
          y - 15,
          u - 2,
          30,
          (j + l) % 3 === 1 ? "#365676" : "#25395d",
          6,
        );
        if (keysWon.has(j) && l === j % 2) {
          glass(
            g,
            x - 16,
            y - 15,
            32,
            30,
            doors & (1 << j) ? "#197769" : gate === j && wardReady && !rush ? "#b57828" : "#97542d",
            6,
          );
          label(g, doors & (1 << j) ? "✓" : secret[j], x, y, 22, "#ffe98d");
          if (gate === j) {
            const color = rush > 0 || (wardReady && !rush) ? "#ffe88d" : "#ff6f65";
            ring(g, x, y, 22 + 3 * Math.sin(clock * 8), color);
          }
        }
      }
    }
    for (let j = 0; j < laps; j++)
      slab(
        g,
        44 + (j * 488) / laps,
        570,
        488 / laps - 2,
        19,
        j < wolf ? "#b24649" : "#58334a",
        5,
      );
    const hx = paceX(px),
      hy = trackY(px, py) + 3 * Math.sin(clock * 10),
      rx = 44 + (488 * wolfX) / laps,
      ry = 574 - 5 * Math.abs(Math.sin(clock * 8));
    if (snare) {
      const u = 1 - Math.min(1, snare / 0.95);
      const bx = 44 + (488 * (wolf + 0.55)) / laps;
      for (let k = -2; k <= 2; k++)
        line(
          g,
          bx + k * 8,
          548 - u * 13,
          bx + k * 8,
          588 - u * 13,
          "#ffba67",
          5,
        );
      line(g, bx - 21, 555 - u * 13, bx + 21, 555 - u * 13, "#ffe493", 5);
    }
    if (wolf === laps - 1 && !wait)
      ring(g, rx, ry, 20 + 5 * Math.sin(clock * 9), "#ff6a67");
    if (ward || arrival) ring(g, hx, hy, 21, "#79fff0");
    oval(g, hx, hy + 6, 14, 12, "#0fc5ab");
    oval(g, hx, hy - 7, 13, 13, "#ffdfaf");
    slab(g, hx - 16, hy - 19, 32, 10, "#69ffe8", 4);
    oval(g, hx + 6, hy - 7, 2, 3, "#1a2635");
    for (let j = -1; j <= 1; j += 2)
      line(g, rx + 6 * j, ry - 4, rx + 13 * j, ry - 17, "#d6614e", 7);
    oval(g, rx, ry, 17, 12, "#e56852");
    oval(g, rx + 12, ry + 5, 10, 6, "#ffca90");
    oval(g, rx + 6, ry - 3, 4, 3, "#240f24");
    if (final) {
      glass(g, 538, 523, 46, 38, "#ab592a", 6);
      glass(g, 538, success ? 490 : 514, 46, 16, "#ffbc42", 5);
      if (!success) slab(g, 555, 525, 12, 14, "#ffdd67", 3);
      else
        oval(
          g,
          561,
          512 + Math.sin(clock * 6) * 5,
          12,
          11,
          tier === 3 ? "#ffdd55" : tier === 2 ? "#cdf7ff" : "#ff9464",
        );
    } else {
      slab(g, 542, 511, 32, 49, success ? "#22a085" : "#945237", 6);
      label(g, success ? "✓" : "◆", 558, 535, 21, "#ffdf80");
    }
    for (let j = 0; j < 28; j++) {
      const x = 51 + (j % 7) * 103,
        y = 645 + 101 * Math.floor(j / 7);
      const v = keys[j];
      slab(
        g,
        x - 49,
        y - 48,
        98,
        96,
        j === 27 ? "#36c9ac" : v >= 0 ? fill[v] : tone(c, 3),
        13,
      );
      label(
        g,
        letters[j] ?? "OK",
        x,
        y,
        33,
        j === 27 || v > 0 ? "#142333" : "#fff",
      );
      if (focus === j) ring(g, x, y, 43, "#ffe68e");
    }
    if (wait && success && final) {
      glass(g, 77, 235, 435, 54, "#162844", 16);
      for (let i = 0; i < 7; i++) {
        const x = 115 + i * 60;
        if (recent[i])
          seal(g, x, 261, day - 6 + i, recent[i], i === 6 ? 23 : 18);
        else ring(g, x, 261, 16, "#51718f");
      }
      const f = Math.min(1, (2.2 - shift) * 1.6);
      seal(g, 559, 518 - 72 * f, day, tier, 13 + 18 * f);
    }
    if (wait) {
      const y = 384 + (fall ? 1 : -1) * Math.min(1, (2.2 - shift) * 1.5) * 21;
      glass(g, 22, y - 63, 550, 128, success ? "#0c4c56" : "#712f42", 19);
      label(
        g,
        (success ? "✓  " : "×  ") + (word?.es ?? secret),
        296,
        y - 20,
        36,
        "#fff",
        514,
      );
      label(
        g,
        (fall ? "↓ " : "↑ ") +
          floor +
          (tier
            ? "   ★ " + loot + "   × " + album
            : success
              ? "   +" + lead + " steps"
              : "   Retry"),
        296,
        y + 29,
        26,
        "#ffd981",
        511,
      );
    }
  }
  function control(d: Dir) {
    if (focus < 0) focus = 0;
    else
      focus =
        (focus +
          (d === "left" ? -1 : d === "right" ? 1 : d === "up" ? -7 : 7) +
          28) %
        28;
  }
  onSurge(c, () => {
    cash += 3;
  });
  return {
    update,
    draw,
    solve,
    hint() {
      if (!word || wait) return;
      c.assisted = true;
      c.setPrompt({ say: adivina.howto.es, sub: word.en, emoji: word.emoji });
      note = secret[0] + " · " + word.en;
      feedback = 5;
    },
    dir: control,
    act() {
      if (focus < 0 && gate >= 0) riskWard();
      else press(focus < 0 ? "OK" : (letters[focus] ?? "OK"));
    },
    down(p: Pt) {
      focus = -1;
      if (p.x >= 590 && p.y >= 341 && p.y < 594) {
        const i = Math.min(4, Math.floor((p.y - 341) / 50));
        if (i === 0) press("Backspace");
        else buy(i - 1);
      } else if (p.y >= 501 && p.y < 569 && p.x >= 44 && p.x < 532)
        visit(Math.floor(((p.x - 44) * secret.length) / 488));
      else if (p.y >= 594) {
        const j =
          Math.floor(p.x / 103) +
          Math.min(3, Math.floor((p.y - 594) / 101)) * 7;
        press(letters[j] ?? "OK");
      } else if (
        p.y > 305 + rowHeight() * (rows.length - 0.5) &&
        p.y < 305 + rowHeight() * (rows.length + 0.5) &&
        p.x < 590
      ) {
        const w = Math.min(104, 564 / secret.length);
        cursor = Math.max(
          0,
          Math.min(
            entry.length,
            Math.floor((p.x - 298) / w + secret.length / 2),
          ),
        );
      }
    },
    destroy() {
      if (typeof window !== "undefined")
        window.removeEventListener("keydown", typed, true);
    },
    dbg: () => ({
      wolf,
      wolfX,
      setback,
      snare,
      dailyTurns,
      altitude: altitude(),
      seal: day % 7,
      lead,
      gate,
      px,
      py,
      tour,
      doors,
      district,
      rush,
      wardReadyAt,
      replayCoupon,
      vaultClearBonus,
      shift,
      fall,
      repeat,
      final,
      tier,
      medal,
      album,
      seen,
      pictured: !!word?.emoji,
      clue,
      ward,
      limit: limit(),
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
