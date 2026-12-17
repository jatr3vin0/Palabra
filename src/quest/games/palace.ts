import { card, person, shuffle, txt } from "../draw";
import type { GameCtx } from "../engine";
import type { Word } from "../words";
import { T } from "../spoken";

type G = CanvasRenderingContext2D;
type Tile = {
  x: number;
  y: number;
  w: Word;
  done: boolean;
  open: number;
  room: number;
  flash: number;
  sound: boolean;
  pic: boolean;
};
const spaces = [
  {
    name: "la cocina",
    sound: T.pairKitchen,
    wall: "#883d30",
    trim: "#ffc57b",
    wood: "#632c26",
    feature: "range",
  },
  {
    name: "el jardín",
    sound: T.pairGarden,
    wall: "#12484d",
    trim: "#81f7c6",
    wood: "#163a39",
    feature: "plant",
  },
  {
    name: "el taller",
    sound: T.pairWorkshop,
    wall: "#2b3565",
    trim: "#a1ccff",
    wood: "#252844",
    feature: "gear",
  },
  {
    name: "el baño",
    sound: T.pairBath,
    wall: "#07547c",
    trim: "#a4f5ff",
    wood: "#0e3453",
    feature: "water",
  },
];
const captions = { size: 25, color: "#fff7dc" };
const small = { size: 20, color: "#fff7dc" };
function disc(g: G, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function ornament(g: G, room: number, x: number, y: number, t: number) {
  const a = spaces[room];
  g.save();
  g.translate(x, y);
  g.strokeStyle = a.trim;
  g.lineWidth = 5;
  switch (a.feature) {
    case "plant":
      for (let i = -1; i < 2; i++) {
        g.fillStyle = i === 0 ? "#92e473" : "#4dd4a2";
        g.beginPath();
        g.ellipse(
          16 * i,
          -8,
          10,
          23,
          i * 0.74 + Math.sin(t * 2) * 0.09,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
      g.fillStyle = "#d57545";
      g.fillRect(-19, 4, 38, 21);
      g.fillStyle = "#ffb263";
      g.fillRect(-24, 3, 48, 7);
      break;
    case "gear":
      g.rotate(t * 0.34);
      for (let i = 0; i < 8; i++) {
        g.rotate(Math.PI / 4);
        g.fillStyle = a.trim;
        g.fillRect(-6, -33, 12, 14);
      }
      disc(g, 0, 0, 25, a.trim);
      disc(g, 0, 0, 15, a.wood);
      disc(g, 0, 0, 6, a.trim);
      break;
    case "range":
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.moveTo(i * 12, -10);
        g.quadraticCurveTo(i * 12 + 9 * Math.sin(t * 3), -20, i * 12, -31);
        g.stroke();
      }
      g.fillStyle = a.trim;
      g.fillRect(-22, -2, 44, 24);
      g.fillRect(-31, -3, 62, 6);
      g.fillStyle = "#ff9e48";
      g.fillRect(-15, 24, 30, 4);
      break;
    case "water":
      g.fillStyle = a.trim;
      g.beginPath();
      g.arc(0, 0, 28, 0, Math.PI);
      g.fill();
      for (let i = 0; i < 4; i++) {
        const dy = (t * 18 + i * 12) % 38;
        g.beginPath();
        g.arc(-18 + i * 11, -dy, 3 + i, 0, Math.PI * 2);
        g.stroke();
      }
  }
  g.restore();
}
export function memoryHouse<A extends Tile>(
  ctx: GameCtx,
  chapter: number,
  look: Parameters<typeof person>[4],
) {
  const rooms = [0, 1, chapter % 2 === 0 ? 2 : 3],
    pose = { walk: 0, face: 1 };
  let room = 0,
    goal = 0,
    x = 360,
    tx = 360,
    phase = 0,
    visited = 0,
    clock = 0,
    lit = 0;
  let target: A | undefined;
  const busy = () => !!phase || !!target;
  const walk = (to: number) => {
    tx = to;
    pose.face = to > x ? 1 : -1;
  };
  function enter(i: number) {
    room = i;
    visited |= 1 << room;
    ctx.say(spaces[rooms[i]].sound);
  }
  function arrange(cards: A[]) {
    // Distribute each set across distinct rooms, then scramble each shelf independently.
    const groups = new Map<string, A[]>();
    for (const a of cards) {
      if (!groups.has(a.w.id)) groups.set(a.w.id, []);
      groups.get(a.w.id)!.push(a);
    }
    const bins: A[][] = [[], [], []];
    let next = chapter % 3;
    for (const set of groups.values()) {
      for (const a of set) {
        bins[next].push(a);
        next = (next + 1) % 3;
      }
    }
    for (let i = 0; i < 3; i++) {
      const bin = shuffle(bins[i]);
      for (let k = 0; k < bin.length; k++) {
        const a = bin[k];
        a.room = i;
        a.x =
          bin.length === 1 || (bin.length === 3 && k === 2)
            ? 265
            : 110 + 310 * (k % 2);
        a.y = bin.length < 3 ? 449 : 361 + 181 * Math.floor(k / 2);
      }
    }
    target = undefined;
    phase = visited = 0;
    x = tx = 360;
    lit = 0;
    enter(cards.some((a) => a.room === room) ? room : cards[0].room);
  }
  function go(to: number) {
    if (busy() || to === room || to < 0 || to > 2) return;
    goal = to;
    phase = 1;
    walk(goal > room ? 696 : 24);
    ctx.sfx("tick");
  }
  function approach(a: A) {
    if (busy()) return;
    if (a.room !== room) {
      go(a.room);
      return;
    }
    target = a;
    walk(a.x + 95);
  }
  function update(dt: number, flip: (a: A) => void) {
    clock += dt;
    lit = Math.max(0, lit - dt);
    const step = dt * 960 * Math.min(1.3, ctx.speed);
    pose.walk = x === tx ? 0 : 1;
    if (Math.abs(tx - x) > step) {
      x += pose.face * step;
      return false;
    }
    x = tx;
    if (phase === 1) {
      const fresh = !(visited & (1 << goal));
      x = 720 - x;
      phase = 2;
      walk(360);
      enter(goal);
      return fresh;
    }
    if (phase === 2) phase = 0;
    if (target) {
      const a = target;
      target = undefined;
      flip(a);
    }
    return false;
  }
  function paint(g: G, cards: A[], held: A | null, preview: number) {
    const index = rooms[room],
      a = spaces[index];
    g.save();
    g.fillStyle = a.wall;
    g.fillRect(0, 281, 720, 719);
    g.fillStyle = "#090d2329";
    for (let i = 0; i < 720; i += 40) g.fillRect(i, 282, 3, 451);
    g.fillStyle = a.wood;
    g.fillRect(0, 710, 720, 290);
    g.strokeStyle = "#ffffff1b";
    g.lineWidth = 3;
    for (let i = -4; i <= 4; i++) {
      g.beginPath();
      g.moveTo(360 + 80 * i, 710);
      g.lineTo(360 + 145 * i, 930);
      g.stroke();
    }
    g.fillStyle = "#00000033";
    g.fillRect(0, 719, 720, 10);
    g.fillRect(0, 798, 720, 4);
    g.fillStyle = "#111530a8";
    g.fillRect(0, 282, 720, 65);
    for (const j of [59, 661]) ornament(g, index, j, 314, clock);
    txt(g, a.name, 360, 315, { size: 36, color: a.trim });
    for (const c of cards) {
      if (c.room !== room) continue;
      const left = c.x - 23,
        top = c.y - 8;
      card(g, left, top, 236, 166, {
        fill: a.wood,
        fill2: "#171228",
        border: c.done ? "#fff794" : a.trim,
        r: 16,
        shadow: 6,
      });
      g.fillStyle = a.wood;
      g.fillRect(left - 9, top + 151, 254, 22);
      g.fillStyle = a.trim;
      g.fillRect(left - 9, top + 151, 254, 5);
      if (c.done) {
        disc(g, left + 118, top + 79, 67, "#ffbf332b");
        ctx.item(g, c.w, c.w.emoji ? "w2p" : "p2w", left + 118, top + 62, 89);
        if (c.w.emoji) txt(g, c.w.es, left + 118, top + 132, small);
        else txt(g, "✓", left + 118, top + 132, captions);
      }
    }
    if (lit > 0) {
      g.globalAlpha = Math.min(1, lit) * 0.2;
      disc(g, x, 706, 135 + 8 * Math.sin(clock * 6), "#ffce54");
      g.globalAlpha = 1;
    }
    person(g, x, 832, 0.69, look, clock, pose);
    g.fillStyle = "#111831";
    g.fillRect(0, 840, 720, 160);
    txt(
      g,
      held
        ? "Find its match in another room"
        : preview > 0
          ? "Remember the objects"
          : "Tap an object or enter a room",
      360,
      861,
      small,
    );
    for (let i = 0; i < 3; i++) {
      const b = spaces[rooms[i]],
        l = 13 + 234 * i;
      let left = 0,
        on = false,
        glow = false;
      for (const c of cards)
        if (c.room === i) {
          if (!c.done) left++;
          if (!c.done && c.open) on = true;
          if (!c.done && c.flash > 0) glow = true;
        }
      card(g, l, 887, 224, 96, {
        fill: i === room ? b.wall : "#222e48",
        fill2: b.wood,
        border: on ? "#ffda5b" : i === room || glow ? b.trim : "#526484",
        r: 20,
      });
      txt(g, b.name, l + 112, 917, captions);
      txt(
        g,
        on ? "◆" : !left ? "✓" : (visited & (1 << i) ? "" : "• ") + left,
        l + 112,
        955,
        { size: 22, color: on ? "#ffda5b" : b.trim },
      );
    }
    g.restore();
  }
  return {
    arrange,
    go,
    approach,
    update,
    paint,
    busy,
    light() {
      lit = 2;
    },
    room: () => room,
    dbg: () => ({ room, rooms, visited, x, phase, walking: busy() }),
  };
}
