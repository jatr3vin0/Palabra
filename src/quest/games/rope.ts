import { horizon, tone } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { line, slab, oval, runner, type G } from "./field";
export const ahorcado: GameDef = {
  id: "ahorcado",
  mechanic: "hangman",
  name: { es: "El Ahorcado Amable", en: "Gentle Hangman" },
  icon: "🔤",
  theme: "water",
  goal: 5,
  howto: {
    es: "Completa el puente. Escuchar la palabra cuesta un tramo de cuerda.",
    en: "Build the bridge. Hearing the word costs one rope segment.",
  },
  make: (c) => guided(c, "ahorcado", () => rescue(c, true)),
};
const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
function text(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 28,
  col = "#fff7de",
  width = 650,
) {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y, width);
}
function fold(k: string) {
  return k
    .toUpperCase()
    .normalize("NFC")
    .replace(/[ÁÉÍÓÚÜ]/g, (ch) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(ch)]);
}
export function rescue(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const used = new Set<string>(),
    pencil: string[] = [];
  let answer = "",
    code = "",
    rope = 0,
    spare = 0,
    done = 0,
    wait = 0,
    complete = false,
    writing = false,
    t = 0,
    pace = 0,
    wrong = 0;
  let coins = 3,
    water = 0,
    peek = 0,
    back = 0,
    place = "",
    family = "",
    boss = false,
    walk = 0,
    pad = 21,
    target = 21,
    jump = 0,
    tx = 0,
    ty = 0,
    bonus = -1,
    stock = 0;
  let loss = 0,
    retry = false,
    steps = 0,
    flight = 0,
    falling = false;
  const spans: number[] = [];
  const picked = new Set<string>(),
    vowels = "AEIOU";
  const X = (i: number) => 60 + (i % 7) * 100,
    Y = (i: number) => 653 + Math.floor(i / 7) * 104;
  function fetch(k: string) {
    if (wait || c.over || jump > 0) return;
    if (writing || k.length !== 1 || !alphabet.includes(k)) {
      choose(k);
      return;
    }
    if (used.has(k)) return;
    target = alphabet.indexOf(k);
    tx = X(pad);
    ty = Y(pad);
    jump = 0.46;
  }
  function shown(i: number) {
    return !alphabet.includes(code[i]) || used.has(code[i]);
  }
  function mask() {
    return Array.from(answer, (k, i) =>
      shown(i) || wait ? k : pencil[i] || "_",
    ).join("");
  }
  function unfinished() {
    return Array.from(code).findIndex((_, i) => !shown(i) && !pencil[i]);
  }
  let call: Round | undefined,
    heard = false;
  function listen() {
    if (!call || wait || c.over || writing || rope <= 1) return;
    rope--;
    heard = true;
    peek = 3;
    c.assisted = true;
    c.say(call.target.es);
  }
  function school(pool: Round["options"]) {
    const left = c.goal - done;
    if (family) {
      const same = pool.filter((w) => fold(w.es).endsWith(family));
      if (same.length >= left) return same;
    }
    for (const width of [3, 2, 1]) {
      const groups = new Map<string, Round["options"]>();
      for (const w of pool) {
        const k = fold(w.es);
        if (k.length <= width) continue;
        const suffix = k.slice(-width);
        if (!/^[A-ZÑ]+$/.test(suffix)) continue;
        if (!groups.has(suffix)) groups.set(suffix, []);
        groups.get(suffix)!.push(w);
      }
      const fits = [...groups].filter(([, words]) => words.length >= left);
      if (fits.length) {
        const match =
          fits.find(([key]) => key === family) ??
          fits[(level - 1) % fits.length];
        family = match[0];
        return match[1];
      }
    }
    family = "";
    return pool;
  }
  function begin() {
    falling = false;
    steps = flight = 0;
    heard = false;
    water = peek = jump = back = walk = 0;
    bonus = Math.floor(Math.random() * 27);
    boss = done === c.goal - 1;
    coins = Math.max(2, coins);
    used.clear();
    pencil.length = 0;
    complete = writing = false;
    rope = 7 + spare - Math.floor(level / 4);
    spare = 0;
    pace = 0.94;
    const left = alphabet[Math.floor(Math.random() * 25)];
    answer =
      left +
      "EBE " +
      alphabet[(done + 6) % 26] +
      "E" +
      alphabet[(level + done + 11) % 26] +
      "O";
    if (radio) {
      const pool = c
        .pool()
        .filter(
          (w) =>
            fold(w.es).match(/[A-ZÑ]/) &&
            w.es.length <= 18 &&
            w.en.length <= 26 &&
            !picked.has(w.id),
        );
      if (!retry || !call) {
        const from = school(pool);
        call = c.round(1, {
          mode: "e2w",
          speak: false,
          ...(from.length ? { from } : {}),
        });
      }
      retry = false;
      const w = call.target;
      answer = w.es.normalize("NFC").toUpperCase();
      picked.add(w.id);
      place = /animal|granja/i.test(w.cat)
        ? T.farmR
        : /casa|ropa|famil/i.test(w.cat)
          ? T.homeR
          : /comida|fruta|alimento/i.test(w.cat)
            ? T.marketR
            : /transporte/i.test(w.cat)
              ? T.portR
              : T.parkR;
      if (!boss) c.say(place);
      c.setPrompt({ say: "", sub: boss ? "★" : w.en });
    }
    code = fold(answer);
    if (unfinished() < 0) resolve(true);
  }
  begin();
  function resolve(win: boolean) {
    if (call && !falling) {
      const w = call.target;
      c.answer(win, 360, 355, w, true);
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    }
    complete = win;
    wait = win ? 1.95 : 2.24;
    if (win) {
      if (writing) {
        stock++;
        c.extraCoins += 2;
        coins += 2;
      }
      if (water < 0.3) c.extraCoins++;
      if (!heard && rope >= 5) c.extraCoins += 2;
      steps = code.length;
      spans.push(writing ? 2 : 1);
      done++;
      spare = rope >= 5 ? 2 : 1;
      c.sfx("good");
      c.fx.burst(360, 390, "#fff7c1", 14);
    } else {
      retry = true;
      if (falling || !call) c.hurt(358, 391);
      c.fx.burst(360, 332, "#ff6541", 26);
      c.sfx("bad");
    }
  }
  function penalty(n: number, flood = false) {
    loss = n;
    steps = Math.max(0, steps - n);
    c.fx.burst(94 + 520 * walk, 319, "#eb7941", 15);
    wrong++;
    back = 1.15;
    rope = Math.max(0, rope - n);
    pencil.length = 0;
    writing = false;
    if (!rope) {
      falling = flood;
      resolve(false);
    } else c.sfx("bad");
  }
  function choose(k: string) {
    if (wait || c.over || jump) return;
    if (k === "✎") {
      writing = !writing;
      pencil.length = 0;
      return;
    }
    if (k === "⌫" && !writing) {
      listen();
      return;
    }
    if (k === "⌫") {
      if (writing)
        for (let i = pencil.length - 1; i >= 0; i--)
          if (pencil[i]) {
            pencil[i] = "";
            break;
          }
      return;
    }
    if (k === "✓" && writing && unfinished() < 0) {
      if (fold(mask()) === code) resolve(true);
      else penalty(2);
      return;
    }
    if (k.length !== 1 || !alphabet.includes(k)) return;
    if (writing) {
      const i = unfinished();
      if (i >= 0) pencil[i] = k;
      return;
    }
    if (used.has(k)) return;
    if (vowels.includes(k)) {
      if (!coins) {
        c.fx.popup(352, 408, "🪙 −1", "#ff7");
        return;
      }
      coins--;
    } else if (code.includes(k)) coins++;
    if (bonus === alphabet.indexOf(k)) {
      coins++;
      water = Math.max(0, water - 0.16);
      bonus = -1;
    }
    used.add(k);
    if (!code.includes(k)) penalty(1);
    else {
      let found = 0;
      for (let i = 0; i < code.length; i++) if (code[i] === k) found++;
      steps = Math.min(code.length, steps + found);
      flight = 0.45;
      c.fx.burst(94 + (520 * steps) / code.length, 318, "#ffe28c", 14);
      if (unfinished() < 0) resolve(true);
      else c.sfx("tick");
    }
  }
  function keyboard(e: KeyboardEvent) {
    if (c.over || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.key.length === 1 && alphabet.includes(fold(e.key)))
      fetch(fold(e.key));
    else if (e.key === "?") listen();
    else if (writing && e.key === "Backspace") choose("⌫");
    else if (e.key === "Enter") choose(writing ? "✓" : "✎");
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
  if (typeof window !== "undefined")
    window.addEventListener("keydown", keyboard, true);
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    pace -= dt;
    peek -= dt;
    back -= dt;
    if (!wait) {
      water += dt / 82;
      if (water >= 1) {
        water = 0.52;
        if (radio) c.say(T.ropeWater);
        penalty(1, true);
      }
      if (!wait && jump > 0) {
        jump = Math.max(0, jump - dt);
        if (!jump) {
          pad = target;
          choose(alphabet[pad]);
        }
      }
    }
    flight = Math.max(0, flight - dt);
    walk += ((complete ? 1 : steps / code.length) - walk) * Math.min(1, dt * 5);
    if (wait) {
      wait = Math.max(0, wait - dt);
      if (!wait) {
        if (done >= c.goal) c.finish(true);
        else begin();
      }
    }
  }
  function solve() {
    if (wait || pace > 0 || c.over) return;
    if (jump) return;
    if (writing) {
      if (unfinished() < 0) choose("✓");
      else choose(code[unfinished()]);
      pace = 0.27;
      return;
    }
    const k = Array.from(code).find(
      (ch, j) => !shown(j) && (!vowels.includes(ch) || coins > 0),
    );
    if (k) fetch(k);
    else choose("✎");
    pace = 0.95;
  }
  function down(p: Pt) {
    if (p.y >= 570 && p.y < 986 && p.x >= 10 && p.x < 710) {
      const i =
        Math.floor((p.y - 570) / 104) * 7 + Math.floor((p.x - 10) / 100);
      fetch(alphabet[i] ?? "✎");
    } else if (p.y >= 456 && p.y < 566)
      choose(p.x < 240 ? "✎" : p.x < 480 ? "⌫" : "✓");
  }
  function draw(g: G) {
    g.fillStyle = "#15394d";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c, 0.9);
    for (let j = 0; j < 11; j++)
      oval(g, j * 76, 381 + Math.sin(t * 2 + j) * 9, 61, 35, "#2188a0");
    for (let j = 0; j < code.length; j++) {
      const w = 520 / code.length;
      slab(
        g,
        94 + j * w,
        319,
        w - 3,
        22,
        complete || shown(j) ? "#efb465" : "#254c62",
        4,
      );
    }
    for (let j = 0; j < c.goal; j++) {
      const w = 520 / c.goal;
      slab(g, 94 + j * w, 349, w - 4, 9, j < done ? "#f7ae68" : "#26546a", 5);
      if (spans[j] === 2) slab(g, 94 + j * w, 360, w - 4, 6, "#ffe777", 3);
    }
    const x = 94 + walk * 520;
    const retreat = back > 0;
    const unit = 520 / Math.max(7, rope);
    for (let j = 0; j < rope; j++)
      line(
        g,
        94 + j * unit,
        305,
        94 + (j + 1) * unit - 5,
        305,
        rope < 3 ? "#ff6451" : "#ffd57c",
        4,
      );
    slab(g, 614, 273, 62, 68, complete ? "#ffce58" : "#496a80", 6);
    slab(g, 626, 284, 38, 57, "#163044", 12);
    runner(
      g,
      x,
      wait && !complete ? 382 : 319 - 27 * Math.sin((Math.PI * flight) / 0.45),
      t,
      retreat ? "#ff7359" : "#25d6af",
    );
    if (retreat) text(g, "−" + loss, x, 282, 22, "#ff8564");
    if (family && done && !boss && !wait)
      text(g, "–" + family, 546, 264, 22, "#ffe589", 90);

    for (let i = 0; i < rope; i++)
      line(
        g,
        61 + i * Math.min(61, 438 / rope),
        189,
        56 + (i + 1) * Math.min(61, 438 / rope),
        189,
        "#ffe493",
        13,
      );
    text(
      g,
      (stock ? "★" + stock + " " : "⚑ ") + done + "/" + c.goal,
      613,
      192,
      28,
    );
    if (call) {
      const w = call.target;
      if (!boss)
        text(
          g,
          place === T.homeR
            ? "🏡"
            : place === T.farmR
              ? "🐄"
              : place === T.marketR
                ? "🍊"
                : place === T.portR
                  ? "⛵"
                  : "🌳",
          53,
          256,
          42,
        );
      if (w.emoji && (peek > 0 || wait)) c.item(g, w, "w2p", 659, 258, 77);
      const article = /^(el|la|los|las|un|una|unas|unos) /i.exec(answer)?.[1];
      const marks = Array.from(answer).filter((k) => fold(k) !== k).length;
      const clue =
        article ??
        (w.cat && w.cat.toLowerCase() !== w.es.toLowerCase() ? w.cat : "");
      text(
        g,
        [
          boss ? "★" : place + " " + clue,
          marks ? "´ × " + marks : "",
          heard ? "♫" : "",
        ]
          .filter(Boolean)
          .join("  ·  "),
        350,
        223,
        20,
        "#ffe795",
        370,
      );
      if (c.hintOn && unfinished() >= 0)
        text(g, code[unfinished()], 356, 272, 31);
    } else
      text(
        g,
        "A = 1    ·    " +
          Array.from(code, (k) =>
            k === " " ? "  /  " : String(alphabet.indexOf(k) + 1),
          ).join(" "),
        422,
        262,
        25,
        "#ddfff4",
        481,
      );
    const word = mask();
    text(
      g,
      word.split("").join(" "),
      360,
      405,
      43,
      wait ? (complete ? "#86fadb" : "#ffbc9a") : "#fff6d5",
    );
    for (let i = 0; i < 3; i++) {
      if (i !== 2 || writing)
        slab(
          g,
          12 + i * 236,
          459,
          224,
          99,
          writing ? tone(c, 4) : tone(c, 3),
          16,
        );
      text(
        g,
        [
          writing ? "×  CANCEL" : "✎  SOLVE",
          writing ? "⌫" : "♫ −1",
          writing
            ? "✓ ×2  /  −2"
            : "🪙 " + coins + "  · " + Math.ceil((1 - water) * 82) + "s",
        ][i],
        124 + i * 236,
        509,
        25,
      );
    }
    if (writing)
      for (let j = 0; j < 2; j++)
        line(
          g,
          499 + j * 102,
          545,
          592 + j * 102,
          545,
          rope <= 2 ? "#ff443f" : "#ffc065",
          7,
        );
    for (let i = 0; i < 28; i++) {
      const k = alphabet[i] ?? "✎",
        x = 10 + (i % 7) * 100,
        y = 570 + Math.floor(i / 7) * 104;
      const chosen = used.has(k);
      slab(
        g,
        x + 3,
        y + 3,
        94,
        98,
        chosen ? (code.includes(k) ? "#4abb9f" : "#9e5360") : "#fff1cd",
        13,
      );
      if (!chosen && !writing && vowels.includes(k))
        text(g, "−1", x + 76, y + 20, 18, "#a45b13");
      if (i === bonus) text(g, "★", x + 21, y + 19, 23, "#f59931");
      line(g, x + 9, y + 94, x + 90, y + 94, "#946045", 6);
      text(g, k, x + 50, y + 54, 39, chosen ? "#fff" : "#163451");
    }
    const f = 1 - jump / 0.46;
    g.fillStyle = "#119acc55";
    g.fillRect(0, 1000 - 430 * water, 720, 430 * water);
    g.save();
    g.translate(
      (jump ? tx + (X(target) - tx) * f : X(pad)) - 29,
      (jump ? ty + (Y(target) - ty) * f - 95 * Math.sin(Math.PI * f) : Y(pad)) +
        6,
    );
    g.scale(0.46, 0.46);
    runner(g, 0, 0, t, "#ea615a");
    g.restore();
  }
  onSurge(c, () => {
    if (wait) spare += 2;
    else rope += 2;
  });
  return {
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    dir(d: "left" | "right" | "up" | "down") {
      if (writing || jump || wait) return;
      const j = pad + { left: -1, right: 1, up: -7, down: 7 }[d];
      if (j >= 0 && j < 27) fetch(alphabet[j]);
    },
    draw,
    down,
    solve,
    update,
    act() {
      choose(writing ? "✓" : "✎");
    },
    destroy() {
      if (typeof window !== "undefined")
        window.removeEventListener("keydown", keyboard, true);
    },
    dbg: () => ({
      radio,
      code,
      word: call?.target.es,
      family,
      steps,
      walk,
      spans,
      retry,
      falling,
      peek,
      place,
      bonus,
      coins,
      water,
      jump,
      pad,
      boss,
      heard,
      used: [...used],
      mask: mask(),
      rope,
      done,
      spare,
      wrong,
      writing,
      wait,
      complete,
    }),
  };
}
