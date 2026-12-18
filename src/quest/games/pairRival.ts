import { card, txt } from "../draw";
import type { GameCtx } from "../engine";
import type { Word } from "../words";
import { T } from "../spoken";

type Piece = {
  retry: boolean;
  stolen: boolean;
  flash: number;
  w: Word;
  done: boolean;
  open: number;
  seenBy: number;
  x: number;
  y: number;
  hazard: number;
};
type G = CanvasRenderingContext2D;

// The chooser sees slot numbers and the last revealed identities only.
export function chooseSlot(
  slots: number[],
  known: Map<number, string>,
  want: string | undefined,
  size: number,
) {
  if (want) {
    const match = slots.find((i) => known.get(i) === want);
    if (match !== undefined) return match;
  } else {
    let best = 1,
      candidate = -1;
    for (const i of slots) {
      const id = known.get(i);
      if (!id) continue;
      let count = 0;
      for (const j of slots) if (known.get(j) === id) count++;
      if (count > best) {
        candidate = i;
        best = count;
      }
    }
    if (best === size || (candidate >= 0 && slots.length > size))
      return candidate;
  }
  const unseen = slots.filter((i) => !known.has(i));
  const bag = unseen.length ? unseen : slots;
  return bag[Math.floor(Math.random() * bag.length)];
}

const entries = [
  ["Fácil", "Rival remembers three recent cards"],
  ["Difícil", "Rival remembers every revealed card"],
  ["2P   •   Turnos", "Pass the phone on a miss. Steal for double."],
  ["Frases", "Join two halves to hear the sentence"],
  ["Fortaleza  •  8 × 8", "Match tool seals to open four gates"],
];
export function pairMenu(g: G) {
  g.fillStyle = "#0d172d";
  g.fillRect(0, 180, 720, 820);
  txt(g, "Modos", 360, 214, { size: 32, color: "#a5e9ff" });
  card(g,15,920,289,75,{fill:"#177769",r:18});
  txt(g,"Reto diario",159,957,{size:27,color:"#fff"});
  card(g,318,920,237,75,{fill:"#783967",r:18});
  txt(g,"Travesía",435,957,{size:27,color:"#fff"});
  txt(g,"Volver",635,957,{size:26,color:"#ffeece"});
  for (let i = 0; i < entries.length; i++) {
    const y = 304 + i * 125;
    card(g, 36, y, 648, 111, {
      fill: i === 4 ? "#354358" : "#245778",
      fill2: "#0c2843",
      border: i === 4 ? "#a6b8db" : "#62e4d8",
      r: 23,
    });
    txt(g, entries[i][0], 360, y + 35, { size: 31, color: "#ffdd80" });
    txt(g, entries[i][1], 360, y + 78, { size: 23, color: "#fff" });
  }
}
export function pairRival<A extends Piece>(c: GameCtx, size: number) {
  let mode = 0,
    turn = 1,
    wait = 0,
    call = false,
    capture = 0,
    target = -1,
    turns = 0,
    loss = false,
    wins = 0,
    losses = 0;
  const memory = new Map<number, string>(),
    picked: number[] = [],
    scores = [0, 0, 0],
    points = [0, 0, 0];
  const cpu = () => mode === 1 || mode === 2;
  function reset() {
    turn = 1;
    wait = capture = 0;
    call = false;
    target = -1;
    memory.clear();
    picked.length = 0;
    points[1] = points[2] = 0;
  }
  function see(i: number, id: string) {
    if (!cpu()) return;
    memory.delete(i);
    memory.set(i, id);
    if (mode === 1 && memory.size > 3)
      memory.delete(memory.keys().next().value!);
  }
  function claim() {
    if (!mode || (turn === 2 && cpu()) || call) return;
    call = true;
    c.say(T.pairMine);
    c.fx.popup(360, 345, "¡Mío!", "#ffd764");
  }
  function miss() {
    call = false;
    turn = 3 - turn;
    wait = 0.5;
  }
  function score(steal: boolean) {
    const value = (steal ? 2 : 1) + (steal && call ? 1 : 0);
    points[turn] += value;
    scores[turn] += value;
    if (value > 1)
      c.fx.popup(
        360,
        480,
        (cpu() && turn === 2 ? "Rival" : "¡Mío!") + " ×" + value,
        "#ffe44b",
      );
    call = false;
  }
  function won(steal: boolean, finished: boolean) {
    if (!mode) return;
    score(steal);
    if (cpu() && !finished) {
      turn = 2;
      wait = 0.5;
    }
  }
  function settle() {
    if (!mode) return;
    const delta = points[1] - points[2];
    loss = cpu() && delta < 0;
    if (delta > 0) wins++;
    if (delta < 0) losses++;
    if (!cpu()) {
      c.fx.popup(
        360,
        620,
        delta === 0 ? "Empate" : delta > 0 ? "P1 ★" : "P2 ★",
        "#ffde70",
      );
    } else if (delta > 0) {
      c.extraCoins += 3;
      c.fx.confetti(720);
      c.fx.popup(360, 588, "Victoria   +3", "#ffe56a");
    } else if (delta < 0) {
      c.fx.popup(360, 588, "Rival   ★", "#ff867a");
      c.fx.burst(360, 520, "#f84860", 38);
      c.fx.popup(360, 680, "Next preview ×½", "#ffb299");
    } else c.fx.popup(360, 588, "Empate", "#f5d679");
  }
  // Only flips performed in view are passed into see(). No answer, album or
  // language progression is emitted by the CPU, even when it clears the board.
  function update(dt: number, cards: A[]) {
    if ((wait -= dt) > 0) return false;
    if (capture) {
      for (const i of picked) {
        const b = cards[i];
        b.open = 0;
        if (capture === 1) {
          // The rival wins the race to this set. A missed word still belongs
          // on the board until the learner personally recovers it.
          b.stolen = true;
          b.done = !b.retry;
          b.seenBy = b.retry ? 2 : -1;
          if (b.retry) b.flash = 1.2;
          memory.delete(i);
        } else if (!b.retry) b.seenBy = 2;
      }
      picked.length = 0;
      turn = 1;
      turns++;
      capture = 0;
      target = -1;
      return cards.every((b) => b.done);
    }
    if (target < 0) {
      const slots: number[] = [];
      for (let i = 0; i < cards.length; i++)
        if (
          !cards[i].done &&
          !cards[i].stolen &&
          !picked.includes(i)
        )
          slots.push(i);
      if (!slots.length) {
        turn = 1;
        return cards.every((b) => b.done);
      }
      target = chooseSlot(
        slots,
        memory,
        picked.length ? cards[picked[0]].w.id : undefined,
        size,
      );
      wait = 0.32;
      return false;
    }
    const i = target,
      b = cards[i];
    if (b.hazard === 1) {
      b.hazard = 0;
      wait = 0.34;
      c.fx.burst(b.x + 95, b.y + 75, "#98f2ff", 20);
      return false;
    }
    picked.push(i);
    target = -1;
    b.open = 1;
    see(i, b.w.id);
    c.say(b.w.es);
    c.sfx("flip");
    wait = 0.76;
    if (cards[picked[0]].w.id !== b.w.id) {
      capture = 2;
      wait = 1;
    } else if (picked.length === size) {
      score(picked.some((j) => cards[j].seenBy === 1));
      capture = 1;
      wait = 1.15;
      c.fx.burst(b.x + 95, b.y + 75, "#fd6b5d", 35);
      c.fx.popup(360, 360, "Rival   •   " + b.w.es, "#ff987b");
    }
    return false;
  }
  function hud(g: G, cards: A[]) {
    const playing = cpu() && turn === 2;
    g.fillStyle = "#121a33";
    g.fillRect(16, 179, 530, 63);
    txt(
      g,
      (cpu() ? "Tú" : "P1") +
        " " +
        scores[1] +
        "   •   " +
        (cpu() ? "Rival" : "P2") +
        " " +
        scores[2],
      144,
      210,
      { size: 23, color: "#fff" },
    );
    txt(g, playing ? "Rival…" : "P" + turn, 306, 210, {
      size: 22,
      color: playing ? "#ff9079" : "#97f9c4",
    });
    card(g, 382, 181, 164, 60, {
      fill: call ? "#13776c" : "#7b4621",
      fill2: "#342344",
      border: "#ffd378",
      r: 14,
    });
    txt(g, playing ? "…" : call ? "¡Mío! ✓" : "¡Mío!", 464, 211, {
      size: 26,
      color: "#ffdf77",
    });
    if (target >= 0) {
      const a = cards[target];
      g.strokeStyle = "#ff805f";
      g.lineWidth = 8;
      g.strokeRect(a.x - 3, a.y - 3, 196, 156);
    }
  }
  return {
    reset,
    see,
    miss,
    won,
    claim,
    settle,
    hud,
    update,
    computer: cpu,
    previewFactor: () => (loss ? 0.5 : 1),
    auto: () => cpu() && turn === 2,
    player: () => turn,
    start(n: number) {
      mode = n;
      reset();
    },
    dbg: () => ({
      mode,
      turn,
      call,
      turns,
      points: points.slice(),
      scores: scores.slice(),
      wins,
      losses,
      known: [...memory.keys()],
      picked: picked.slice(),
      target,
      capture,
    }),
  };
}
