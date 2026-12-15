import { shuffle, txt } from "../draw";
import { game, slab, ring, type Field, type G, type Stage } from "./field";
import type { GameCtx } from "../engine";

const glyph = { size: 40, color: "#14274b" };
function cell(g: G, x: number, y: number, w: number, value: string, color: string) {
  slab(g, x - w * 0.47, y - w * 0.47, w * 0.94, w * 0.94, color, w * 0.12);
  glyph.size = w * 0.56;
  txt(g, value, x, y, glyph);
}
// Consume exact matches first. A repeated letter can only use each slot once.
function grade(answer: string, guess: string) {
  const spare = answer.split(""),
    result = Array(guess.length).fill("#aab5c8");
  for (let j = 0; j < guess.length; j++)
    if (guess[j] === answer[j]) {
      result[j] = "#70e2ad";
      spare[j] = "";
    }
  for (let j = 0; j < guess.length; j++)
    if (spare[j]) {
      const at = spare.indexOf(guess[j]);
      if (at >= 0) {
        result[j] = "#ffd273";
        spare[at] = "";
      }
    }
  return result;
}
function spelling(f: Field, c: GameCtx, cross: boolean): Stage {
  let answer = "",
    entry = "",
    other = "",
    jx = -1,
    jy = -1,
    focus = 0,
    choice = true,
    tries = 0,
    feedback = 0,
    colors: string[] = [],
    keys: string[] = [];
  const text = (s: string) => s.toLocaleUpperCase("es").replace(/[^A-ZÁÉÍÓÚÜÑ]/g, "");
  function rack() {
    const next = answer[entry.length];
    const letters = new Set([next, ...shuffle(answer.split(""))]);
    for (const ch of "AEIOUNRSTL") if (letters.size < 6) letters.add(ch);
    keys = shuffle(Array.from(letters).slice(0, 6));
    focus = 0;
  }
  function select(i: number) {
    if (i < 0 || feedback) return;
    if (choice) {
      if (i !== f.correct) {
        f.answer(i);
        return;
      }
      choice = false;
      focus = 0;
      c.sfx("flip");
      c.say(f.rd.target.es);
      return;
    }
    const ch = keys[i];
    if (!ch) return;
    if (cross && ch !== answer[entry.length]) {
      c.sfx("bad");
      if (++tries >= 3) f.grade(false, 360, 525);
      return;
    }
    entry += ch;
    c.sfx("tick");
    if (entry.length < answer.length) {
      rack();
      return;
    }
    colors = grade(answer, entry);
    if (entry === answer) {
      f.answer(f.correct);
      return;
    }
    if (++tries >= 3) {
      f.grade(false, 360, 525);
      return;
    }
    feedback = 1.45;
    c.sfx("flip");
  }
  return {
    reset() {
      const rd = f.rd;
      answer = text(rd.target.es);
      entry = other = "";
      colors = [];
      jx = jy = -1;
      tries = focus = feedback = 0;
      // Picture/listening rounds begin with the staged choice before showing letters.
      choice = rd.mode === "w2p" || rd.mode === "w2e";
      for (let i = 0; i < f.spots.length; i++) {
        f.at(i, 125 + 235 * i, 523);
        if (cross && i !== f.correct && jx < 0) {
          const candidate = text(rd.options[i].es);
          for (let j = 0; j < answer.length; j++) {
            const k = candidate.indexOf(answer[j]);
            if (k >= 0) {
              jx = j;
              jy = k;
              other = candidate;
              break;
            }
          }
        }
      }
      if (!answer) choice = true;
      else rack();
    },
    tap(p) {
      if (choice) {
        const i = f.near(p, 111);
        if (i >= 0 && !answer) f.answer(i);
        else select(i);
        return;
      }
      if (p.y >= 670 && p.y < 970) select(Math.floor((p.y - 670) / 150) * 3 + Math.floor(p.x / 240));
    },
    key(d) {
      const n = choice ? f.spots.length : 6;
      focus = (focus + (d === "up" ? -3 : d === "down" ? 3 : d === "left" ? -1 : 1) + n) % n;
      f.cursor = focus;
      c.sfx("tick");
    },
    act() {
      if (!answer) f.answer(focus);
      else select(focus);
    },
    step(dt) {
      if (feedback) {
        feedback = Math.max(0, feedback - dt);
        if (!feedback) {
          entry = "";
          colors = [];
          rack();
        }
      }
    },
    paint(g) {
      slab(g, 23, 221, 674, 416, "#152743", 24);
      if (choice) {
        // Preview the shape of the puzzle without exposing written answers.
        if (cross) {
          for (let k = -1; k <= 1; k++) {
            cell(g, 360 + 57 * k, 321, 53, "", "#a7c8e8");
            cell(g, 360, 321 + 57 * k, 53, "", k === 0 ? "#ffdf79" : "#75dfc7");
          }
        } else {
          for (let k = -2; k <= 2; k++)
            cell(g, 360 + 67 * k, 321, 61, "", k < 0 ? "#74dbac" : k === 0 ? "#ffce63" : "#617993");
        }
        for (let i = 0; i < f.spots.length; i++) {
          slab(g, 39 + 235 * i, 424, 173, 194, "#366589");
          f.item(g, i);
        }
        return;
      }
      const w = Math.min(80, 630 / answer.length, 384 / Math.max(other.length, 1)),
        start = 360 - (w * (answer.length - 1)) / 2;
      const y = other ? 429 + (jy - (other.length - 1) / 2) * w : 422;
      if (cross)
        for (let j = 0; j < other.length; j++)
          if (j !== jy) cell(g, start + jx * w, y + (j - jy) * w, w, other[j], "#9fbcd8");
      for (let j = 0; j < answer.length; j++)
        cell(
          g,
          start + j * w,
          y,
          w,
          entry[j] ?? (j === jx ? answer[j] : ""),
          colors[j] ?? (j === entry.length ? "#ffe18c" : j < entry.length && cross ? "#7be4ad" : "#edf6ff"),
        );
      for (let j = 0; j < 6; j++) {
        const a = 120 + 240 * (j % 3),
          b = 745 + 150 * Math.floor(j / 3);
        cell(g, a, b, 128, keys[j], c.hintOn && keys[j] === answer[entry.length] ? "#ffcd55" : "#d6f3ee");
        if (focus === j) ring(g, a, b, 69, "#7aeddb");
      }
      for (let j = 0; j < 3; j++) slab(g, 300 + j * 45, 646, 34, 10, tries > j ? "#fd716b" : "#96e1d2");
    },
    auto(i) {
      if (!answer) f.answer(i);
      else select(choice ? i : keys.indexOf(answer[entry.length]));
    },
    debug: () => ({ choice, entry, keys, tries, jx, jy }),
  };
}
export const adivina = game(
  "adivina",
  "letter-deduction",
  "Clave de colores",
  "Color Code",
  "🟩",
  "Elige y deletrea. Verde indica acierto, amarillo indica otra posición.",
  "Choose and spell. Green means correct, yellow means another position.",
  "night",
  3,
  (f, c) => spelling(f, c, false),
);
export const crucigrama = game(
  "crucigrama",
  "crossing-letters",
  "Letras cruzadas",
  "Crossing Letters",
  "🧩",
  "Escucha y completa la fila usando las letras cruzadas.",
  "Listen and complete the row using crossing letters.",
  "castle",
  3,
  (f, c) => spelling(f, c, true),
);
