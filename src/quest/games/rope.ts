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
  goal: 8,
  howto: {
    es: "Completa el puente. Escuchar la palabra cuesta un tramo de cuerda.",
    en: "Build the bridge. Hearing the word costs one rope segment.",
  },
  make: (c) => guided(c, "ahorcado", () => rescue(c, true)),
};
const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
function text(g: G, t: string, x: number, y: number, size = 28, col = "#fff7de", width = 650) {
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
  const used = new Set<string>();
  let answer = "",
    code = "",
    rope = 0,
    spare = 0,
    done = 0,
    wait = 0,
    complete = false,
    t = 0,
    pace = 0,
    wrong = 0;
  let water = 0,
    back = 0,
    cursor = 0,
    boss = false,
    walk = 0;
  const keys = Array.from(alphabet);
  // The keyboard stays in alphabetical order on every level. Levels change the rope and the water, not where A lives.
  function fetch(k: string) {
    choose(k);
  }
  function shown(i: number) {
    return !alphabet.includes(code[i]) || used.has(code[i]);
  }
  function mask() {
    return Array.from(answer, (k, i) => (shown(i) || wait ? k : "_")).join("");
  }
  function unfinished() {
    return Array.from(code).findIndex((_, i) => !shown(i));
  }
  let call: Round | undefined;
  function begin() {
    water = back = walk = 0;
    boss = done === c.goal - 1;
    used.clear();
    complete = false;
    rope = 7 + spare - Math.floor(level / 4);
    spare = 0;
    pace = 3.2;
    {
      call = c.round(1, { speak: false });
      const w = call.target;
      answer = w.es.normalize("NFC").toUpperCase();
      c.setPrompt({ say: w.es, sub: "♫" });
      c.say(w.es);
    }
    code = fold(answer);
    if (unfinished() < 0) resolve(true);
  }
  begin();
  function resolve(win: boolean) {
    if (call) {
      const w = call.target;
      c.answer(win, 360, 355);
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    }
    complete = win;
    wait = win ? 1.95 : 2.24;
    if (win) {
      if (water < 0.3) c.extraCoins++;
      if (rope >= 5) c.extraCoins += 2;
      done++;
      spare = rope >= 5 ? 2 : 1;
      c.sfx("good");
      c.fx.burst(360, 390, "#fff7c1", 35 + c.combo * 3);
    } else {
      c.fx.burst(358, 391, "#ff5226", 65);
    }
  }
  function penalty(n: number) {
    wrong++;
    back = 1.15;
    rope = Math.max(0, rope - n);
    if (!rope) resolve(false);
    else c.sfx("bad");
  }
  function choose(k: string) {
    if (wait || c.over || k.length !== 1 || !alphabet.includes(k) || used.has(k)) return;
    used.add(k);
    if (!code.includes(k)) penalty(1);
    else if (unfinished() < 0) resolve(true);
    else c.sfx("tick");
  }
  function keyboard(e: KeyboardEvent) {
    if (c.over || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.key.length === 1 && alphabet.includes(fold(e.key))) fetch(fold(e.key));
    else return;
    e.preventDefault();
    e.stopPropagation();
  }

  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    pace -= dt;
    back -= dt;
    if (!wait) {
      water += dt / (92 - level * 3);
      if (water >= 1) {
        water = 0.52;
        if (radio) c.say(T.ropeWater);
        penalty(1);
      }
    }
    const amount = complete ? 1 : Array.from(code).filter((_, i) => shown(i)).length / code.length;
    walk += (Math.max(0, amount - (back > 0 ? 0.18 : 0)) - walk) * Math.min(1, dt * 5);
    if (wait) {
      wait = Math.max(0, wait - dt);
      if (!wait) {
        if (done >= c.goal) c.finish(c.progress >= c.goal);
        else begin();
      }
    }
  }
  function solve() {
    if (wait || pace > 0 || c.over) return;
    const k = Array.from(code).find((_, j) => !shown(j));
    if (k) fetch(k);
    pace = 0.95;
  }
  function down(p: Pt) {
    if (p.y >= 570 && p.y < 986 && p.x >= 10 && p.x < 710) {
      const i = Math.floor((p.y - 570) / 104) * 7 + Math.floor((p.x - 10) / 100);
      if (keys[i]) fetch(keys[i]);
    }
  }
  function draw(g: G) {
    g.fillStyle = "#15394d";
    g.fillRect(0, 0, 720, 1000);
    for (let j = 0; j < 11; j++) oval(g, j * 76, 381 + Math.sin(t * 2 + j) * 9, 61, 35, "#2188a0");
    for (let j = 0; j < code.length; j++) {
      const w = 520 / code.length;
      slab(g, 94 + j * w, 319, w - 3, 22, complete || shown(j) ? "#efb465" : "#254c62", 4);
    }
    for (let j = 0; j < c.goal; j++) {
      const w = 520 / c.goal;
      slab(g, 94 + j * w, 349, w - 4, 9, j < done ? "#f7ae68" : "#26546a", 5);
    }
    const x = 94 + walk * 520;
    runner(g, x, wait && !complete ? 382 : 319, t);
    for (let i = 0; i < rope; i++) line(g, 61 + i * 61, 189, 111 + i * 61, 189, "#ffe493", 13);
    text(g, "⚑ " + done + "/" + c.goal, 613, 192, 28);
    if (call) {
      const w = call.target;
      c.item(g, w, w.emoji ? "w2p" : "w2e", 648, 258, 104);
      if (c.hintOn && unfinished() >= 0) text(g, code[unfinished()], 356, 250, 48, "#ffe795");
    }
    const word = Array.from(mask()),
      cell = Math.min(66, 690 / word.length),
      left = 360 - (cell * (word.length - 1)) / 2;
    word.forEach((k, i) => {
      if (k === " ") return;
      slab(g, left + i * cell - cell * 0.44, 446, cell * 0.88, 88, k === "_" ? "#0f2b3d" : wait && !complete ? "#8a3f45" : "#2d8a76", 12);
      if (k !== "_") text(g, k, left + i * cell, 492, cell * 0.72);
    });
    for (let i = 0; i < 27; i++) {
      const k = keys[i],
        x = 10 + (i % 7) * 100,
        y = 570 + Math.floor(i / 7) * 104;
      const chosen = used.has(k);
      slab(g, x + 3, y + 3, 94, 98, chosen ? (code.includes(k) ? "#4abb9f" : "#9e5360") : "#fff1cd", 13);
      if (i === cursor) slab(g, x + 12, y + 84, 75, 9, "#017aad", 4);
      line(g, x + 9, y + 94, x + 90, y + 94, "#946045", 6);
      text(g, k, x + 50, y + 54, 39, chosen ? "#fff" : "#163451");
    }
    g.fillStyle = "#119acc55";
    g.fillRect(0, 1000 - 430 * water, 720, 430 * water);
  }
  onSurge(c, () => {
    if (wait) spare += 2;
    else rope += 2;
  });
  return {
    dir(d: "left" | "right" | "up" | "down") {
      if (wait) return;
      const j = cursor + { left: -1, right: 1, up: -7, down: 7 }[d];
      if (j >= 0 && j < 27) cursor = j;
      else if (j === 27) cursor = 20; // the last row is one key short
    },
    draw,
    down,
    solve,
    update,
    act() {
      fetch(keys[cursor]);
    },
    replay() {
      if (!wait && call) c.say(call.target.es);
    },
    typed: keyboard,
    dbg: () => ({
      radio,
      keys,
      cursor,
      pace,
      water,
      boss,
      used: [...used],
      mask: mask(),
      rope,
      done,
      spare,
      wrong,
      wait,
      complete,
    }),
  };
}
