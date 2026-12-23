import { padStart } from "./padStart";
import { onSurge } from "./surge";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { slab, ring, type G } from "./field";
import { shuffle } from "../draw";
import { stageOf } from "../store";

export const simon: GameDef = {
  id: "simon",
  mechanic: "sequence-memory",
  name: { es: "Simón Dice", en: "Simon Says" },
  icon: "🧠",
  theme: "night",
  goal: 8,
  howto: {
    es: "Escucha las palabras y toca las imágenes en el mismo orden.",
    en: "Listen to the words and tap the pictures in order.",
  },
  make: (c) => padStart(c, "simon", chimes(c)),
};

const dirs: Dir[] = ["up", "left", "right", "down"];
const colors = ["#3ce3be", "#7fbfff", "#f8aa67", "#df97fc"];
// Ten arrangements, from a fixed diamond to pairs that change places between lists.
const layouts = [
  [360, 311, 170, 554, 550, 554, 360, 797],
  [198, 385, 198, 710, 522, 385, 522, 710],
  [360, 320, 153, 572, 567, 572, 360, 817],
  [192, 340, 192, 666, 528, 421, 528, 747],
  [360, 316, 158, 576, 562, 576, 360, 814],
  [170, 436, 170, 752, 550, 344, 550, 660],
  [360, 320, 159, 558, 561, 567, 360, 805],
  [205, 390, 205, 753, 515, 390, 515, 753],
  [360, 310, 176, 548, 544, 573, 360, 815],
  [360, 310, 130, 550, 590, 550, 360, 790],
];

export function chimes(c: GameCtx) {
  c.manualEnd = true;
  let round: Round,
    seq: number[] = [],
    index = 0,
    length = 1,
    clock = 0.25;
  let phase: "listen" | "echo" | "next" | "retry" = "listen";
  let flash = -1,
    glow = 0,
    failed = false,
    list = 0;
  let layout = layouts[0];
  const x = (i: number) => layout[i * 2],
    y = (i: number) => layout[i * 2 + 1];
  const pictures =
    new Set(
      c
        .pool()
        .filter((w) => w.es.length <= 22 && w.emoji)
        .map((w) => w.emoji),
    ).size >= 4;
  function begin() {
    round = c.round(4, { speak: false, mode: pictures ? "w2p" : undefined });
    const lead = round.options.indexOf(round.target);
    const other = shuffle([0, 1, 2, 3].filter((i) => i !== lead));
    // Only the round's own word may be new. Every other word in the list has been met before; with too few of them the list stays short.
    const known = other.filter((i) => stageOf(round.options[i].id) > 0);
    const usable = [lead, ...known];
    const want = known.length ? length : 1;
    seq = shuffle(usable.slice(0, want));
    while (seq.length < want) {
      const next = shuffle(
        usable.filter((i) => i !== seq[seq.length - 1]),
      );
      seq.push(next[0]);
    }

    layout =
      layouts[(c.level - 1 + (c.level >= 5 ? list : 0)) % layouts.length];
    replay();
  }
  function replay() {
    if (c.over || phase === "next" || phase === "retry") return;
    // Replay only the pending suffix. Already answered words cannot earn credit twice.
    clock = 0.2;
    phase = "listen";
    spoken = index;
    c.setPrompt({ say: "", sub: "🔊" });
  }
  let spoken = 0;
  begin();
  const early: number[] = [];
  function strike(i: number) {
    if (phase === "listen" && i >= 0 && early.length < seq.length - index) {
      early.push(i);
      c.sfx("tick");
      c.fx.burst(x(i), y(i), "#8bfff6", 12);
      return;
    }
    if (phase !== "echo" || c.over || i < 0) return;
    const word = round.options[seq[index]];
    const ok = round.options[i] === word;
    c.answer(ok, x(i), y(i), word);
    flash = i;
    failed = !ok;
    glow = 0.48;
    for (const side of [-1, 1])
      c.fx.burst(
        x(i) + side * 52,
        y(i),
        ok ? colors[i] : "#ff4066",
        ok ? 25 + 3 * c.combo : 55,
      );
    if (!ok) {
      phase = "retry";
      clock = 1.15;
      return;
    }
    index++;
    if (index === seq.length) {
      phase = "next";
      clock = 0.85;
      c.fx.confetti(c.W);
    }
  }
  function update(dt: number) {
    if (c.over) return;
    glow = Math.max(0, glow - dt);
    if (phase === "echo") {
      if (!glow && early.length) strike(early.shift()!);
      return;
    }
    clock -= dt;
    if (clock > 0) return;
    if (phase === "next" || phase === "retry") {
      if (phase === "next") {
        if (c.progress >= c.goal) {
          c.finish(true);
          return;
        }
        length++;
        list++;
      }
      early.length = 0;
      index = 0;
      phase = "listen";
      begin();
      return;
    }
    if (spoken < seq.length) {
      const word = round.options[seq[spoken++]];
      c.say(word.es);
      c.setPrompt({ say: word.es, es: word.es });
      clock = Math.max(1.18, 0.84 + word.es.length * 0.068);
    } else {
      phase = "echo";
      c.setPrompt({ say: "", sub: "👆" });
    }
  }
  function draw(g: G) {
    const bg = g.createRadialGradient(360, 490, 30, 360, 490, 640);
    bg.addColorStop(0, "#253b69");
    bg.addColorStop(1, "#090f28");
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 1000);
    for (let i = 0; i < 4; i++) {
      const w = round.options[i],
        active = flash === i && glow > 0;
      const rim = active && failed ? "#ff4066" : colors[i];
      slab(g, x(i) - 115, y(i) - 103, 230, 224, "#05091a", 44);
      slab(g, x(i) - 115, y(i) - 111, 230, 220, rim, 44);
      slab(
        g,
        x(i) - 109,
        y(i) - 105,
        218,
        208,
        active ? "#354770" : "#172543",
        40,
      );
      c.item(
        g,
        w,
        w.emoji ? "w2p" : "w2e",
        x(i),
        y(i) - 12,
        w.emoji ? 133 : 91,
        { hl: +(phase === "echo" && c.hintOn && i === seq[index]) },
      );
      g.textAlign = "center";
      g.font = "bold 30px system-ui";
      g.fillStyle = rim;
      g.fillText("↑←→↓"[i], x(i), y(i) + 93);
      if (active) ring(g, x(i), y(i), 104 + 30 * glow, rim);
    }
    for (let j = 0; j < seq.length; j++) {
      const u = 360 + (j - (seq.length - 1) / 2) * 53;
      slab(
        g,
        u - 19,
        174,
        38,
        16,
        j < index
          ? "#48ebba"
          : phase === "listen" && j < spoken
            ? "#ffce74"
            : "#7589ac",
        8,
      );
    }
  }
  onSurge(c, replay);
  return {
    draw,
    update,
    replay,
    down(p: Pt) {
      for (let i = 0; i < 4; i++)
        if (Math.abs(p.x - x(i)) <= 115 && Math.abs(p.y - y(i)) <= 111) {
          strike(i);
          break;
        }
    },
    dir(d: Dir) {
      strike(dirs.indexOf(d));
    },
    solve() {
      if (phase === "echo" && !glow) strike(seq[index]);
    },
    preview(g: G, i: number, x: number, y: number) {
      const word = round.options[i];
      c.item(g, word, word.emoji ? "w2p" : "w2e", x, y, word.emoji ? 88 : 51);
    },
    dbg: () => ({ seq, phase, index, spoken, layout }),
  };
}
