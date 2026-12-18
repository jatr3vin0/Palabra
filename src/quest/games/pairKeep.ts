import { shuffle } from "../draw";
import { T } from "../spoken";
import type { GameCtx, Session } from "../engine";
import type { Word } from "../words";
import { oval, slab, type G } from "./field";
import type { pairAlbum } from "./pairAlbum";

const seals = [
  "",
  T.pairKey,
  T.pairBridge,
  T.pairTorch,
  T.pairEye,
  T.pairClock,
  T.pairBomb,
  T.pairThief,
];
const names = ["I", "II", "III", "IV"];
const gold = "#ffdc88",
  mint = "#70f3d7",
  red = "#ff8179",
  ice = "#d3ecff";
type Tile = {
  slot: number;
  old: number;
  wing: number;
  w: Word;
  face: boolean;
  seal: number;
  banked: boolean;
  done: boolean;
  flash: number;
};
const wing = (i: number) => Number(i % 8 >= 4) + 2 * Number(i >= 32);
function text(
  g: G,
  s: string,
  x: number,
  y: number,
  n: number,
  tint: string,
  max: number,
) {
  g.font = "800 " + n + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = tint;
  g.fillText(s, x, y, max);
}
function emblem(g: G, k: number, x: number, y: number, z: number, t: number) {
  g.save();
  g.translate(x, y);
  g.scale(z, z);
  g.strokeStyle = gold;
  g.lineWidth = 4;
  g.lineCap = "round";
  g.beginPath();
  if (k === 1) {
    g.arc(-10, 0, 8, 0, Math.PI * 2);
    g.moveTo(-2, 0);
    g.lineTo(19, 0);
    g.lineTo(19, 7);
    g.moveTo(11, 0);
    g.lineTo(11, 6);
  }
  if (k === 2) {
    g.moveTo(-19, 8);
    g.quadraticCurveTo(0, -14, 19, 8);
    g.moveTo(-19, -7);
    g.lineTo(19, -7);
    g.moveTo(-16, -11);
    g.lineTo(-16, 8);
    g.moveTo(16, -11);
    g.lineTo(16, 8);
  }
  if (k === 3) {
    g.moveTo(0, 14);
    g.lineTo(0, -1);
    oval(g, 0, -7, 9, 11 + Math.sin(t * 9) * 3, "#ff683e");
    oval(g, 0, -5, 4, 7, gold);
    g.beginPath();
    g.moveTo(0, 14);
    g.lineTo(0, 2);
  }
  if (k === 4) {
    oval(g, 0, 0, 18, 10, ice);
    oval(g, 0, 0, 9, 9, "#137676");
    oval(g, 0, 0, 4, 4, "#09132a");
    g.beginPath();
  }
  if (k === 5) {
    g.arc(0, 0, 14, 0, Math.PI * 2);
    g.moveTo(0, -8);
    g.lineTo(0, 0);
    g.lineTo(8, 3);
  }
  if (k === 6) {
    oval(g, -1, 2, 13, 13, "#141224");
    oval(g, -5, -2, 4, 3, "#6f7199");
    oval(g, 13, -14, 4 + Math.sin(t * 13) * 2, 4, red);
    g.beginPath();
    g.moveTo(4, -8);
    g.lineTo(11, -12);
  }
  if (k === 7) {
    oval(g, 0, 0, 19, 11, "#191128");
    oval(g, -8, -1, 5, 3, red);
    oval(g, 8, -1, 5, 3, red);
    g.beginPath();
  }
  g.stroke();
  g.restore();
}
function keeper(g: G, t: number, attack: number, life: number) {
  g.save();
  g.translate(68, 216 + Math.sin(t * 3) * 4);
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    g.fillStyle = "#6a4f93";
    g.beginPath();
    g.moveTo(0, -19);
    g.lineTo(18, -36);
    g.lineTo(40, -31);
    g.lineTo(54, 26);
    g.lineTo(0, 33);
    g.fill();
    g.fillStyle = "#170d28";
    g.beginPath();
    g.moveTo(0, -18);
    g.lineTo(24, -14);
    g.lineTo(39, 24);
    g.lineTo(0, 32);
    g.fill();
    oval(g, 13, 1, 9, 3 + attack * 2, attack ? red : gold);
    g.strokeStyle = gold;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, -22);
    g.lineTo(27, -18);
    g.lineTo(40, -35);
    g.stroke();
    g.restore();
  }
  g.restore();
  slab(g, 18, 251, 105 * life, 6, red, 3);
}
export function pairKeep(
  c: GameCtx,
  level: number,
  album: ReturnType<typeof pairAlbum>,
) {
  let focus = 0,
    access = 0,
    first: Tile | undefined,
    wrong: Tile | undefined,
    wait = 0,
    time = 0,
    flips = 0,
    preview = 4,
    chain = 0;
  let fog = -1,
    veil = 0,
    pulse = 0,
    storm = 13,
    torch = 0,
    alarm = 0,
    stealIn = 26 - level,
    thief = false,
    stolen = 0;
  let charge = 0,
    shift = 0,
    queued = -1,
    boom = 0,
    look = 2,
    caption = "",
    message = 0,
    voice = "",
    delay = 0;
  const tiles: Tile[] = [],
    seen = [true, false, false, false],
    left = [8, 8, 8, 8],
    effects = [0, 0, 0, 0, 0, 0, 0, 0];
  const plans = [
    [1, 4, 5, 6],
    [2, 6, 4, 5],
    [3, 5, 4, 6],
    [7, 4, 5, 6],
  ];
  // Keep all practice draws in the caller's pool. Even very small mission
  // packs can supply 64 positions. Equal meanings remain interchangeable.
  for (let w = 0; w < 4; w++) {
    const words = c.round(8, { speak: false }).options;
    const slots = shuffle(
      Array.from(
        { length: 16 },
        (_, i) => (w >> 1) * 32 + (w % 2) * 4 + (i >> 2) * 8 + (i % 4),
      ),
    );
    for (let i = 0; i < 8; i++) {
      const word = words[i % words.length],
        seal = plans[w][i] || 0;
      for (let j = 0; j < 2; j++) {
        const slot = slots[i * 2 + j];
        tiles.push({
          slot,
          old: slot,
          wing: w,
          w: word,
          face: !!j,
          seal,
          banked: false,
          done: false,
          flash: 0,
        });
      }
    }
  }
  c.goal = 32;
  (c as Session).pushHud?.();
  c.setPrompt({
    say: T.pairs,
    es: T.pairs,
    en: "Match the key seal to open II",
  });
  c.say(T.pairs);
  const available = (a: Tile) => a.wing <= access && !a.done;
  const covered = (a: Tile) =>
    veil > 0 && a.slot >> 3 === fog && !a.flash && a !== first;
  const fits = (a: Tile, b: Tile) =>
    a.wing === b.wing &&
    a.face !== b.face &&
    a.w.id === b.w.id &&
    a.banked === b.banked;
  const px = (i: number) =>
    focus === -1 ? 59 + (i % 8) * 86 : 102 + (i % 4) * 172;
  const py = (i: number) =>
    focus === -1 ? 337 + (i >> 3) * 76 : 375 + ((i >> 3) % 4) * 152;
  function say(s: string) {
    caption = s;
    message = 2.4;
  }
  function speak(s: string) {
    voice = s;
    delay = 0.96;
  }
  function select(k: number) {
    if (k > access) {
      c.say(seals[access + 1]);
      say("Find " + seals[access + 1] + " in " + names[access]);
      return;
    }
    if (wait > 0 || shift > 0) return;
    if (first && k >= 0 && first.wing !== k) {
      say("Finish the pair in " + names[first.wing]);
      return;
    }
    focus = k;
    if (k >= 0 && !seen[k]) {
      seen[k] = true;
      preview = Math.max(1.6, 3.6 - level * 0.18);
    }
  }
  function unlock(a: Tile) {
    const k = a.seal;
    if (!k) return;
    effects[k]++;
    if (k <= 3) {
      access = Math.max(access, k);
      if (k === 3) {
        veil = 0;
        torch = 16;
      }
      charge = 1;
      look = Math.min(4, look + 1);
      c.fx.confetti(720);
      c.sfx("win");
      say(seals[k] + "  •  " + names[k] + " open");
      c.setPrompt({
        say: seals[k],
        es: seals[k],
        en:
          k === 1
            ? "Find the bridge in II"
            : k === 2
              ? "Find the torch in III"
              : "Stop the thief in IV",
      });
    }
    if (k === 4) {
      let n = 0;
      for (const b of tiles)
        if (available(b) && b.wing === a.wing && n < 3) {
          b.flash = 3;
          n++;
        }
      say(seals[k] + "   +" + n);
    }
    if (k === 5) {
      storm += 10;
      stealIn += 10;
      say(seals[k] + "   +10 s");
    }
    if (k === 6) {
      queued = a.slot;
      boom = 1.65;
      say(seals[k] + "  •  " + T.pairShift);
    }
    if (k === 7) {
      thief = true;
      alarm = 0;
      say(seals[k] + "   ✓   +5");
      c.extraCoins += 5;
    }
    speak(seals[k]);
  }
  function pick(a: Tile) {
    if (!available(a) || wait > 0 || shift > 0 || preview > 0 || c.over) return;
    if (covered(a)) {
      say(T.pairFog + "  " + Math.ceil(veil) + " s");
      return;
    }
    if (a === first) {
      c.say(a.w.es);
      return;
    }
    if (c.progress === 31 && stolen && !a.banked) {
      say("Recover the red pair first");
      return;
    }
    flips++;
    c.sfx("flip");
    voice = "";
    c.say(!first && a.seal ? seals[a.seal] : a.w.es);
    if (!first) {
      first = a;
      wait = 0.34;
      return;
    }
    const b = first;
    if (!fits(a, b)) {
      wrong = a;
      wait = 1.2;
      chain = 0;
      c.answer(false, px(a.slot), py(a.slot), b.w);
      c.fx.burst(px(a.slot), py(a.slot), red, 35);
      say(b.w.es + "  •  " + b.w.en);
      return;
    }
    first = undefined;
    wait = 0.62;
    // When a short pack repeats, matching either copy should preserve the
    // remaining seal pairs. The word half determines which power activates.
    const word = a.face ? b : a,
      pic = a.face ? a : b;
    if (pic.seal !== word.seal) {
      const other = tiles.find(
        (q) =>
          q !== pic &&
          q.face &&
          !q.done &&
          q.wing === word.wing &&
          q.w.id === word.w.id &&
          q.seal === word.seal &&
          q.banked === word.banked,
      );
      if (other) other.seal = pic.seal;
      pic.seal = word.seal;
    }
    a.done = b.done = true;
    left[a.wing]--;
    c.fx.burst(px(a.slot), py(a.slot), mint, 40);
    if (a.banked) {
      stolen--;
      say("Recovered   ✓");
      c.sfx("good");
      return;
    }
    a.banked = b.banked = true;
    chain++;
    unlock(word);
    if (chain % 3 === 0) {
      c.extraCoins += 2;
      c.fx.popup(360, 515, "×" + chain + "  +2", gold);
    }
    album.bank(a.w, !!word.seal, c.progress === 31, flips, 64);
    c.answer(true, px(a.slot), py(a.slot), a.w);
  }
  function take() {
    const a = tiles.find((q) => q.done && !q.seal && !q.face);
    if (!a) return;
    const b = tiles.find(
      (q) =>
        q.done && q.face && q.w.id === a.w.id && q.wing === a.wing && !q.seal,
    );
    if (!b) return;
    a.done = b.done = false;
    a.flash = b.flash = 2;
    left[a.wing]++;
    stolen++;
    c.sfx("bad");
    c.say(T.pairThief);
    say("Recover red pair  •  " + names[a.wing]);
    c.fx.burst(360, 541, red, 45);
  }
  function moveRow() {
    const row = queued >> 3,
      side = wing(queued);
    const col = queued % 8;
    queued = -1;
    let active = tiles.filter((q) => {
      if (q.done || q.wing !== side) return false;
      const dx = Math.abs((q.slot % 8) - col),
        dy = Math.abs((q.slot >> 3) - row);
      switch (level) {
        case 2:
          return dx === 0;
        case 3:
          return dx === dy;
        case 4:
          return !dx || !dy;
        case 5:
          return dx + dy <= 2;
        case 6:
          return dx === dy || dx + dy === 3;
        case 7:
          return (dx + dy) % 2 === 0;
        case 8:
          return dx <= 1 || dy === 0;
        case 9:
          return dy <= 1 || dx === 0;
        case 10:
          return true;
        default:
          return dy === 0;
      }
    });
    if (active.length < 2)
      active = tiles.filter((q) => !q.done && q.wing === side);
    if (active.length < 2) return;
    const last = active[active.length - 1].slot;
    for (const a of tiles) a.old = a.slot;
    for (let i = active.length - 1; i >= 0; i--) {
      const a = active[i];
      a.slot = i ? active[i - 1].slot : last;
      a.flash = 1.45;
    }
    shift = 1;
    c.sfx("bad");
    c.say(T.pairShift);
    c.fx.burst(px(last), py(last), red, 46);
  }
  function update(dt: number) {
    time += dt;
    message -= dt;

    charge = Math.max(0, charge - dt);
    if (voice && (delay -= dt) <= 0) {
      c.say(voice);
      voice = "";
    }
    for (const a of tiles) if (a.flash > 0) a.flash = Math.max(0, a.flash - dt);
    if (preview > 0) {
      preview -= dt;
      return;
    }
    if (wait > 0 && (wait -= dt) <= 0 && wrong) {
      first = wrong = undefined;
    }
    if (shift > 0) shift = Math.max(0, shift - dt * 1.9);
    if (queued >= 0 && (boom -= dt) <= 0 && !first && wait <= 0) moveRow();
    torch = Math.max(0, torch - dt);
    if (veil > 0) {
      veil = Math.max(0, veil - dt);
      if (!veil) fog = -1;
    }
    if (torch <= 0 && (storm -= dt) <= 0 && !shift) {
      const section = focus >= 0 ? focus : access;
      fog = (section >> 1) * 4 + ((level + 3 * pulse++) % 4);
      veil = 10;
      storm = 24 - level * 0.75;
      c.say(T.pairFog);
      c.sfx("tick");
    }
    if (access === 3 && !thief && !stolen) {
      stealIn -= dt;
      alarm = stealIn < 6 ? 1 : 0;
      if (stealIn <= 0 && !first && wait <= 0 && !shift) {
        take();
        stealIn = 26 - level;
        alarm = 0;
      }
    }
  }
  function surge() {
    veil = 0;
    torch = 6;
    for (const a of tiles) if (available(a)) a.flash = 2;
  }
  function hint() {
    const a =
      first ??
      tiles.find((q) => available(q) && q.banked) ??
      tiles.find((q) => available(q) && q.seal === access + 1) ??
      tiles.find(available);
    if (!a) return;
    focus = a.wing;
    seen[focus] = true;
    a.flash = 2;
    const b = tiles.find((q) => !q.done && fits(a, q));
    if (b) b.flash = 2;
  }
  function solve() {
    if (wait > 0 || preview > 0 || shift) return;
    const a = first
      ? tiles.find((q) => available(q) && fits(first!, q))
      : (tiles.find((q) => available(q) && q.banked) ?? tiles.find(available));
    if (!a) return;
    if (focus !== a.wing) {
      select(a.wing);
      return;
    }
    if (!covered(a)) pick(a);
  }
  function down(p: { x: number; y: number }) {
    if (p.y >= 178 && p.y < 265 && p.x > 550 && look > 0) {
      const region = focus === -1 ? access : focus;
      if (preview > 0 || left[region] === 0) return;
      look--;
      for (const a of tiles) if (a.wing === region && !a.done) a.flash = 2.4;
      c.say(T.pairEye);
      c.fx.burst(624, 211, mint, 18);
      return;
    }
    if (p.y >= 909) {
      const i = Math.max(0, Math.min(4, Math.floor(p.x / 144)));
      select(i === 4 ? -1 : i);
      return;
    }
    if (p.y < 299) return;
    for (const a of tiles) {
      if (focus !== -1 && focus !== a.wing) continue;
      if (
        Math.abs(px(a.slot) - p.x) < (focus === -1 ? 43 : 86) &&
        Math.abs(py(a.slot) - p.y) < (focus === -1 ? 38 : 76)
      ) {
        if (a.wing > access) {
          select(a.wing);
          return;
        }
        if (first && first.wing !== a.wing) {
          say("Finish the pair in " + names[first.wing]);
          return;
        }
        pick(a);
        return;
      }
    }
  }
  function draw(g: G) {
    slab(g, 5, 180, 710, 88, "#111931");
    keeper(g, time, alarm || Number(veil > 0), 1 - c.progress / 32);
    const tip = alarm
      ? "ladrón  •  " + Math.ceil(stealIn) + " s"
      : veil > 0
        ? T.pairFog + "  " + Math.ceil(veil) + " s"
        : torch > 0
          ? "antorcha   " + Math.ceil(torch) + " s"
          : access < 3
            ? "Find " + seals[access + 1]
            : "Find ladrón";
    text(
      g,
      message > 0
        ? caption
        : thief && !veil
          ? "Clear the remaining pairs"
          : tip,
      367,
      211,
      28,
      alarm ? red : gold,
      430,
    );
    slab(g, 560, 179, 146, 68, look ? "#17686a" : "#384258");
    text(g, "ver  " + look, 633, 210, 26, ice, 125);
    text(g, flips + " / 64", 69, 278, 17, ice, 122);
    if (charge > 0) {
      g.fillStyle = mint;
      g.fillRect(0, 290, 720 * (1 - charge), 7);
    }
    const all = focus === -1,
      w = all ? 80 : 161,
      h = all ? 70 : 141;
    for (const a of tiles) {
      const i = a.slot;
      if (!all && a.wing !== focus) continue;
      const x = px(i) + (px(a.old) - px(i)) * shift,
        y = py(i) + (py(a.old) - py(i)) * shift;
      const face =
        a === first ||
        a === wrong ||
        a.flash > 0 ||
        (preview > 0 && (all || a.wing === focus));
      const blocked = a.wing > access;
      const col = blocked
        ? "#202c44"
        : a.done
          ? "#155451"
          : a === wrong
            ? "#a43849"
            : face
              ? "#daeafa"
              : a.banked
                ? "#8c1939"
                : a.seal
                  ? "#674488"
                  : "#234b72";
      slab(g, x - w / 2, y - h / 2, w, h, col, all ? 10 : 18);
      if (blocked) {
        // A single animated lock spans the sealed section.
        continue;
      }
      if (covered(a) && !a.done) {
        for (let n = 0; n < 5; n++)
          oval(
            g,
            x + Math.sin(n * 3 + time * 2) * w * 0.25,
            y + Math.cos(n * 4 + time) * h * 0.2,
            w * 0.23,
            h * 0.21,
            "#96aec7ee",
          );
        text(g, T.pairFog, x, y, all ? 16 : 26, "#fff", w - 5);
        continue;
      }
      if (all) {
        if (face || a.done)
          c.item(
            g,
            a.w,
            a.face ? (a.w.emoji ? "w2p" : "w2e") : "p2w",
            x,
            y,
            a.face && a.w.emoji ? 49 : 33,
          );
        else if (a.seal && a.face) emblem(g, a.seal, x, y, 0.98, time);
        else
          text(
            g,
            a.seal ? seals[a.seal] : a.banked ? "!" : names[a.wing],
            x,
            y,
            a.seal ? 19 : 26,
            gold,
            74,
          );
        continue;
      }
      if (face || a.done) {
        c.item(
          g,
          a.w,
          a.face ? (a.w.emoji ? "w2p" : "w2e") : "p2w",
          x,
          y - 12,
          a.face && a.w.emoji ? 77 : 67,
        );
        if (a.seal) {
          if (a.face) {
            oval(g, x, y + 46, 27, 19, "#342745");
            emblem(g, a.seal, x, y + 46, 0.85, time);
          } else
            text(
              g,
              seals[a.seal],
              x,
              y + 45,
              21,
              a.done ? gold : "#452954",
              146,
            );
        } else if (a.done) text(g, "✓", x, y + 46, 20, mint, 120);
      } else {
        if (a.seal && !a.face) text(g, seals[a.seal], x, y, 26, gold, 146);
        else if (a.seal) emblem(g, a.seal, x, y, 1.51, time);
        else {
          g.save();
          g.translate(x, y);
          g.rotate(Math.PI / 4);
          g.strokeStyle = a.banked ? red : "#82b5d4";
          g.lineWidth = 4;
          g.strokeRect(-21, -21, 42, 42);
          g.restore();
        }
        if (a.banked) text(g, "!", x, y, 35, gold, 48);
      }
    }
    if (all) {
      for (let k = access + 1; k < 4; k++) {
        const x = 188 + (k % 2) * 344,
          y = 451 + (k >> 1) * 304;
        const light = 0.5 + 0.5 * Math.sin(time * 2 + k);
        slab(g, x - 157, y - 137, 314, 274, "#0b1629c9", 20);
        g.save();
        g.translate(x, y);
        g.strokeStyle = "#7e663e";
        g.lineWidth = 4;
        for (const dir of [-1, 1]) {
          g.save();
          g.rotate(dir * 0.63);
          for (let j = -7; j <= 7; j++) {
            g.beginPath();
            g.ellipse(j * 24, 0, 15, j % 2 ? 7 : 3, 0, 0, Math.PI * 2);
            g.stroke();
          }
          g.restore();
        }
        oval(g, 0, 0, 77, 77, "#715239");
        oval(g, 0, 0, 71, 71, "#171329");
        g.strokeStyle = gold;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(0, 0, 62, time, time + 4.8);
        g.stroke();
        emblem(g, k, 0, 0, 2.1 + light * 0.19, time);
        text(g, names[k] + "  •  " + seals[k], 0, 106, 26, gold, 260);
        g.restore();
      }
      g.fillStyle = "#eab865";
      g.fillRect(358, 299, 4, 608);
      g.fillRect(14, 600, 692, 4);
    }
    for (let i = 0; i <= 4; i++) {
      const x = 72 + i * 144;
      slab(
        g,
        x - 66,
        916,
        132,
        76,
        (i === 4 ? all : focus === i) ? "#126663" : "#1c2d49",
      );
      text(
        g,
        i === 4 ? "8 × 8" : names[i] + "   " + (i <= access ? left[i] : "–"),
        x,
        953,
        26,
        i <= access || i === 4 ? mint : gold,
        119,
      );
    }
  }
  return {
    update,
    draw,
    down,
    surge,
    hint,
    solve,
    dbg: () => ({
      focus,
      access,
      preview,
      wait,
      fog,
      veil,
      storm,
      torch,
      shift,
      queued,
      flips,
      stolen,
      thief,
      stealIn,
      first: first?.slot,
      look,
      effects,
      left,
      tiles: tiles.map((a) => ({
        id: a.w.id,
        slot: a.slot,
        face: a.face,
        wing: a.wing,
        seal: a.seal,
        done: a.done,
        banked: a.banked,
        covered: covered(a),
        flash: a.flash,
        x: px(a.slot),
        y: py(a.slot),
      })),
    }),
  };
}
