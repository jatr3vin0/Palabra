/**
 * The OFFICIAL level exams (A0: 41 items, A1: 50 items, authored by the curriculum team; A2/B1/B2: 40 "hear the sentence, choose the word" items each, generated from the 5,000-word list) played here exactly by
 * their rules: listening items have no printed caption, the verse is heard and read before its blank is asked, and a
 * pass needs the total AND every per-type floor. Armor never helps (no hints, no extra lives, no slowdown) and a
 * miss costs no life: the exam always runs to the end, then says pass or not yet.
 */
import { backdrop, card, emoji, shuffle, txt } from "../draw";
import type { GameDef } from "../engine";
import exams from "../data/exams.json";
import { ALL_WORDS } from "../words";
import { EXAM_TASKS } from "../spoken";

type Item = {
  type: "hear-choose" | "hear-act" | "gap-fill" | "verse-complete" | "reading-item";
  es?: string; en?: string; say?: string; options?: string[]; choices?: string[]; sentence?: string;
  passage?: string; question?: string; answer?: string; captionSplit?: string[]; reference?: string; unit?: string;
};
type Exam = { title: string; pass: number; of: number; floors: Record<string, number>; items: Item[] };
const EXAMS = exams as unknown as Record<string, Exam>;

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number, size: number): string[] {
  g.font = `700 ${size}px sans-serif`;
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

function makeExam(band: "A0" | "A1" | "A2" | "B1" | "B2"): GameDef {
  const ex = EXAMS[band];
  return {
    id: `examen_${band.toLowerCase()}`, mechanic: "official-exam", name: { es: `Examen de nivel ${band}`, en: `${band} level exam` }, icon: "🎓",
    howto: { es: `Examen ${band}: ${ex.items.length} preguntas. Escucha, lee y elige. Sin ayudas.`, en: `${band} exam: ${ex.items.length} questions. Listen, read and choose. No help.` },
    goal: ex.items.length, theme: "castle", exam: true,
    make(ctx) {
      let i = 0, sel = -1, wait = 0;
      const got: Record<string, number> = {};
      let total = 0;
      let order: string[] = [];
      let correct = "";
      const told = new Set<string>();
      const optsOf = (it: Item) => it.options ?? it.choices ?? [];
      const wordFor = (es?: string) => { const w = es ? ALL_WORDS.find((x) => x.es.toLowerCase() === es.toLowerCase()) : undefined; return w; };
      const start = () => {
        const it = ex.items[i];
        correct = it.type === "reading-item" ? it.answer! : it.es!;
        order = shuffle([...optsOf(it)]);
        sel = -1;
        const heard = it.type === "gap-fill" ? (it.sentence ?? "").replace("___", "…") : it.type === "reading-item" ? `${it.passage} ${it.question}` : it.say ?? "";
        const task = EXAM_TASKS[it.type];
        if (task && !told.has(task)) { told.add(task); ctx.say(task); } // what to do is heard once per kind of question, then the question itself
        ctx.setPrompt({ say: heard, es: task ?? undefined });
        if (it.type !== "reading-item" && it.type !== "gap-fill") ctx.say(heard);
      };
      start();
      const OY = 575, ranges = () => { const n = order.length, h = n === 4 ? 88 : 104; return { h, ys: order.map((_, k) => OY + k * (h + 11)) }; };
      const choose = (k: number) => {
        if (ctx.over || wait > 0 || k < 0 || k >= order.length) return;
        sel = k;
        const it = ex.items[i], ok = order[k] === correct;
        if (ok) { total++; got[it.type] = (got[it.type] ?? 0) + 1; }
        ctx.answer(ok, 360, 700, wordFor(it.es), true);
        if (it.type === "gap-fill" && it.sentence) ctx.say(it.sentence.replace("___", correct));
        wait = 1.0;
      };
      return {
        update(dt) {
          if (ctx.over || wait <= 0) return;
          wait -= dt;
          if (wait > 0) return;
          i++;
          if (i >= ex.items.length) {
            const ok = total >= ex.pass && Object.entries(ex.floors).every(([k, f]) => (got[k] ?? 0) >= f);
            ctx.finish(ok);
            return;
          }
          start();
        },
        draw(g) {
          backdrop(g, ctx.W, ctx.H, "castle", ctx.t);
          const it = ex.items[Math.min(i, ex.items.length - 1)];
          txt(g, `Pregunta ${Math.min(i + 1, ex.items.length)} de ${ex.items.length}`, 360, 205, { size: 26, color: "#fff", stroke: "rgba(30,25,60,.7)", sw: 6 });
          card(g, 30, 222, 660, 330, { fill: "#fffdf6", fill2: "#efe6d0", r: 30, shadow: 8 });
          if (it.type === "hear-choose" || it.type === "hear-act") {
            emoji(g, "🔊", 360, 360, 130);
            txt(g, it.type === "hear-act" ? "Escucha y toca" : "Escucha y elige", 360, 470, { size: 38, color: "#5a4a2a" });
          } else if (it.type === "gap-fill") {
            const lines = wrap(g, (it.sentence ?? "").replace("___", "＿＿＿＿"), 590, 40);
            lines.forEach((l, k) => txt(g, l, 360, 330 + (k - (lines.length - 1) / 2) * 56, { size: 40, color: "#2a2a44" }));
          } else if (it.type === "verse-complete") {
            txt(g, it.reference ?? "", 360, 252, { size: 22, color: "#8a6a2a" });
            const lines = it.captionSplit ?? [];
            lines.forEach((l, k) => { const t = l.replace("___", "＿＿＿"); g.font = "800 29px sans-serif"; const fs = Math.min(29, (610 / Math.max(1, g.measureText(t).width)) * 29); txt(g, t, 360, 300 + k * 44 + (5 - lines.length) * 18, { size: fs, color: "#2a2a44" }); });
          } else {
            const ps = wrap(g, it.passage ?? "", 610, 25);
            ps.forEach((l, k) => txt(g, l, 360, 255 + k * 31, { size: 25, color: "#3a3a54", weight: 600 }));
            txt(g, it.question ?? "", 360, 255 + ps.length * 31 + 34, { size: 32, color: "#8a3a1a" });
          }
          const { h, ys } = ranges();
          order.forEach((o, k) => {
            const done = sel >= 0, isRight = o === correct, mine = k === sel;
            card(g, 40, ys[k], 640, h, { fill: done ? (isRight ? "#c8f3d2" : mine ? "#f8c9c9" : "#ffffff") : "#ffffff", fill2: done ? (isRight ? "#8fdca0" : mine ? "#e59a9a" : "#e8ecf8") : "#dfe7ff", r: 26, shadow: 5 });
            const w = it.type === "hear-act" ? wordFor(o) : undefined;
            if (w?.emoji) emoji(g, w.emoji, 360, ys[k] + h / 2, h * 0.72);
            else { g.font = "800 38px sans-serif"; const fs = Math.min(38, (600 / Math.max(1, g.measureText(o).width)) * 38); txt(g, o, 360, ys[k] + h / 2 + 2, { size: fs, color: "#1f2a44" }); }
          });
        },
        down(p) { const { h, ys } = ranges(); ys.forEach((y, k) => { if (p.y >= y && p.y <= y + h && p.x >= 40 && p.x <= 680) choose(k); }); },
        dbg: () => ({ i, total, got, type: ex.items[Math.min(i, ex.items.length - 1)].type }),
        solve() {
          if (wait > 0 || ctx.over) return;
          const { h, ys } = ranges();
          const k = order.indexOf(correct);
          return { x: 360, y: ys[k] + h / 2 };
        },
      };
    },
  };
}
export const examInfo = (b: string) => ({ n: EXAMS[b].items.length, pass: EXAMS[b].pass });
export const EXAM_GAMES: GameDef[] = [makeExam("A0"), makeExam("A1"), makeExam("A2"), makeExam("B1"), makeExam("B2")];
