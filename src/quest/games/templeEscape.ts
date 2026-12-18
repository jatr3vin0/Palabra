import type { GameCtx } from "../engine";
import { person, type Look } from "../draw";
import { T } from "../spoken";
import { letterName } from "./templeDeck";
import { line, oval, slab, type G } from "./field";

const gold = "#ffda74",
  ice = "#81ffec",
  red = "#ff7554",
  ink = "#17132b",
  floor = 720,
  x = 229;
const colors = [
  "#995039",
  "#395988",
  "#466044",
  "#734564",
  "#366778",
  "#6c4b87",
  "#986226",
  "#4b4b70",
  "#315869",
  "#88384b",
];
// One continuous track. Slipping sends the runner back to the last seal.
// The wheel closes in unless the runner preserves momentum through the traps.
export function templeEscape(
  c: GameCtx,
  look: Look,
  word: string,
  chapter: number,
  spell: string,
  label: (
    g: G,
    s: string,
    x: number,
    y: number,
    size: number,
    color: string,
    max?: number,
  ) => void,
  strike: () => boolean,
  wrong: () => void,
  collect: () => void,
  finish: () => void,
) {
  const speed = 224 + chapter * 8,
    stride = 940,
    tint = colors[chapter],
    alphabet = "abcdefghijklmnñopqrstuvwxyz";
  const track = Array.from(word, (ch, i) => {
    const n = ch.charCodeAt(0) + chapter * 7 + i * 13;
    const other =
      (word[i + 1] !== ch && word[i + 1]) ||
      alphabet[(alphabet.indexOf(ch) + 7 + chapter) % alphabet.length];
    const high = n % 3 !== 0,
      trap = (chapter + i + (i >> 1)) % 3;
    return {
      high,
      trap,
      top: (high ? ch : other).toUpperCase(),
      bottom: (high ? other : ch).toUpperCase(),
      cue: trap === 1 ? T.cmDuck : T.brJump,
      goal: ch.toUpperCase(),
      guide:
        word.slice(0, i).toUpperCase() +
        "  [" +
        ch.toUpperCase() +
        "]  " +
        word.slice(i + 1).toUpperCase(),
      pit: 418 + ((n % 5) - 2) * 23,
      coin: false,
    };
  });
  const pose = { walk: 1, face: 1, glow: false };
  let i = 0,
    d = 0,
    gap = 196,
    jump = 0,
    slide = 0,
    pause = 0,
    flash = 0,
    message = "",
    warn = false,
    passed = false,
    slow = false,
    bonus = 0,
    clue = 0,
    done = false;
  const duration = spell === "luna" ? 1.38 : 1.17;
  const height = () => 780 * (jump / duration) * (1 - jump / duration);
  // Keep an early thumb press across the landing, especially after a lunar jump.
  let queued = 0;
  function input(up: boolean) {
    if (done || pause > 0) return;
    const remaining = Math.max(jump, slide);
    if (remaining > 0) {
      if (remaining < 0.32) queued = up ? 1 : -1;
      return;
    }
    if (up) jump = duration;
    else slide = 1.04;
    c.sfx(up ? "jump" : "flip");
  }
  function reset() {
    d = 0;
    warn = passed = slow = false;
    gap = 196;
    queued = jump = slide = 0;
  }
  function impact(letter: boolean) {
    if (letter) wrong();
    else if (!strike()) {
      message = "◆   ¡Escudo!";
      flash = 0.65;
      gap = 200;
      return;
    }
    message = letter ? "×   →   " + track[i].goal : "−1   •   ¡Cuidado!";
    pause = 1.28;
    flash = 0;
    c.fx.burst(x, floor - 55 - height(), red, 60);
  }
  function update(dt: number) {
    flash -= dt;
    clue -= dt;
    if (pause > 0) {
      pause -= dt;
      if (pause <= 0) {
        reset();
        c.say(letterName(word[i]));
      }
      return;
    }
    if (done) {
      d += speed * dt;
      if (d > stride + 220) finish();
      return;
    }
    const a = track[i],
      before = d;
    slide = Math.max(0, slide - dt);
    jump = Math.max(0, jump - dt);
    if (queued && jump === 0 && slide === 0) {
      input(queued > 0);
      queued = 0;
    }
    d += speed * dt * (slow ? 0.54 : 1);
    gap -= dt * (slow ? 114 : 17 + chapter * 0.74);
    if (gap <= 83) {
      impact(false);
      slow = false;
      return;
    }
    if (!warn && a.pit - d < 305 && d > 90) {
      warn = true;
      c.say(a.cue);
    }
    if (!passed && d >= a.pit) {
      passed = true;
      if (a.trap === 1 ? slide <= 0 : height() < 74) {
        // A glancing hit staggers the runner before the wheel catches up.
        slow = true;
        c.say(T.avFast);
        message = "¡Rápido!";
        flash = 0.98;
        c.fx.burst(x, floor - 25, red, 27);
      } else {
        if (!a.coin) {
          a.coin = true;
          bonus++;
          c.fx.burst(x, floor - height() - 52, gold, 25);
          c.sfx("tick");
        }
        c.say(letterName(word[i]));
      }
    }
    if (before < stride && d >= stride) {
      if (height() > 94 !== a.high) {
        impact(true);
        return;
      }
      c.fx.burst(x, floor - height() - 52, ice, 48);
      c.sfx("good");
      collect();
      i++;
      gap = Math.min(215, gap + 108);
      slow = passed = warn = false;
      d -= stride;
      message = "¡Bien!";
      flash = 0.68;
      if (i === track.length) {
        done = true;
        d = stride;
        message = "◆ +" + bonus;
        c.extraCoins += bonus;
        c.fx.burst(x - gap, floor - 65, gold, 70);
        c.fx.burst(x - gap, floor - 65, red, 50);
      }
    }
  }
  function solve() {
    if (done || pause > 0 || slide > 0 || jump > 0) return;
    const a = track[i],
      dist = passed ? stride - d : a.pit - d;
    if (dist > 0 && dist < speed * 0.65 && (!passed || a.high))
      return { x: !passed && a.trap === 1 ? 145 : 565, y: 880 };
  }
  function draw(g: G) {
    const a = track[Math.min(i, track.length - 1)],
      world = (done ? i - 1 : i) * stride + d;
    g.save();
    if (pause > 1) g.translate(Math.sin(80 * c.t) * 8, 0);
    for (let layer = 1; layer <= 2; layer++) {
      const pitch = layer === 1 ? 145 : 278;
      for (let u = -((world * layer * 0.24) % pitch); u < 800; u += pitch) {
        const top =
          layer === 1
            ? 420 +
              50 *
                Math.sin(
                  Math.floor((world * 0.24) / pitch + u / pitch + 0.5) * 7,
                )
            : 350;
        slab(g, u, top, 74, floor - top, layer === 1 ? tint : ink, 8);
        slab(g, u - 9, top, 92, 26, layer === 1 ? ink : tint, 6);
        line(g, u + 12, top + 28, u + 12, 690, "#ffffff28", 7);
        if (layer === 2) {
          oval(g, u + 36, 502, 26, 42, "#ffa52933");
          oval(g, u + 36, 505, 9, 16 + 5 * Math.sin(c.t * 11), gold);
        }
      }
    }
    slab(g, -10, floor, 740, 300, ink, 0);
    for (let u = -(world % 104); u < 720; u += 104) {
      slab(g, u, floor, 101, 63, tint, 7);
      slab(g, u, floor, 101, 9, gold, 4);
    }
    if (!done) {
      const hx = x + a.pit - d;
      if (a.trap === 1) {
        slab(g, hx - 42, 348, 84, 318, tint, 9);
        for (let k = 0; k < 4; k++)
          line(g, hx - 29, 545 + k * 31, hx + 29, 560 + k * 31, red, 12);
      } else {
        if (!a.trap) slab(g, hx - 56, floor, 112, 90, "#090815", 1);
        for (let k = -2; k <= 2; k++) {
          const u = hx + k * 20;
          g.beginPath();
          g.moveTo(u - 10, 739);
          g.lineTo(u, a.trap ? 666 + 9 * Math.sin(c.t * 9 + k) : 710);
          g.lineTo(u + 10, 739);
          g.fillStyle = red;
          g.fill();
        }
      }
      if (!a.coin) oval(g, hx, a.trap === 1 ? 691 : 499, 12, 15, gold);
      const ux = x + stride - d;
      for (let k = 0; k < 2; k++) {
        const yy = k ? 663 : 481;
        oval(g, ux, yy, 54, 54, clue > 0 && a.high === !k ? ice : gold);
        oval(g, ux, yy - 4, 47, 47, ink);
        label(g, k ? a.bottom : a.top, ux, yy, 54, "#fff");
      }
      g.save();
      g.translate(x - gap, 649);
      g.rotate(world / 71);
      oval(g, 0, 0, 73, 73, "#291f32");
      oval(g, 0, 0, 66, 66, "#806073");
      for (let j = 0; j < 8; j++) {
        g.rotate(Math.PI / 4);
        slab(g, -17, -65, 34, 26, "#42304a", 7);
        line(g, -12, -61, 11, -61, red, 4);
      }
      oval(g, 0, 0, 29, 29, ink);
      oval(g, 0, 0, 16, 16, red);
      g.restore();
    } else slab(g, x + stride - d - 45, 345, 65, 375, tint, 5);
    const h = height();
    pose.glow = flash > 0 && !slow;
    g.save();
    g.translate(x, floor - h);
    if (slide > 0) g.scale(1, 0.43);
    person(g, 0, 0, 0.72, look, c.t * 4, pose);
    g.restore();
    slab(g, 52, 176, 616, 151, ink, 21);
    label(g, a.guide, 360, 217, 40, gold, 565);
    const distance = passed ? stride - d : a.pit - d;
    label(
      g,
      pause > 0 || flash > 0 || done
        ? message
        : passed
          ? "→   " + a.goal
          : a.cue,
      360,
      281,
      35,
      pause > 0 || slow ? red : ice,
    );
    if (!done && distance > 0) {
      const center = passed ? 0.58 : a.trap === 1 ? 0.51 : 0.58;
      slab(g, x + speed * (center - 0.26), 790, speed * 0.52, 12, ice, 6);
      oval(g, x + distance, 796, 10, 10, gold);
    }
    slab(g, 37, 829, 257, 129, slide ? "#3dafa7" : "#4786ae85", 45);
    slab(g, 426, 829, 257, 129, jump ? "#3dafa7" : "#4786ae85", 45);
    label(g, "↓   Slide", 166, 894, 32, "#fff");
    label(g, "↑   Jump", 554, 894, 32, "#fff");
    g.restore();
  }
  return {
    input,
    update,
    solve,
    draw,
    hint() {
      clue = 4;
      if (!done) c.say(letterName(word[i]));
    },
    stats: () => ({
      i,
      d,
      gap,
      speed,
      passed,
      pause,
      done,
      bonus,
      trap: track[i]?.trap,
      pit: track[i]?.pit,
      high: track[i]?.high,
    }),
  };
}
