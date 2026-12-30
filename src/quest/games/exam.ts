/**
 * The OFFICIAL level exams (A0: 41 items, A1: 50 items, authored by the curriculum team; A2/B1/B2: 40 "hear the sentence, choose the word" items each, generated from the 5,000-word list) played here exactly by
 * their rules: listening items have no printed caption, the verse is heard and read before its blank is asked, and a
 * pass needs the total AND every per-type floor. Armor never helps (no hints, no extra lives, no slowdown) and a
 * miss costs no life: the exam always runs to the end, then says pass or not yet.
 * Before that the report card: one bar for each kind of question with the mark it had to reach. (45 of 50 can fail, because one kind was too low; nobody was told which. Family year, 28 Dec 2026.)
 */
import { backdrop, card, emoji, shuffle, txt } from "../draw";
import type { GameDef, Pt } from "../engine";
import { stage } from "../stage";
import { screen } from "./screen";
import { allow } from "../heard";
import { speakSpanish, stopSpeaking } from "~/lib/voice";
import { EXAMS, examForm, type Item } from "../examForm";
import { S, commit } from "../store";
import { SPELLED } from "../words";
import { EXAM_TASKS } from "../spoken";

/** The picture of each kind of question on the report card. */
const KIND: [Item["type"], string][] = [["hear-choose", "👂"], ["hear-act", "👆"], ["gap-fill", "📝"], ["verse-complete", "📜"], ["reading-item", "📖"]];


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

/** screen.ts keeps the shape of the letters when the board is stretched: [how wide, how tall] a letter really comes out, in board units. */
function shape(g: CanvasRenderingContext2D): [number, number] {
  const m = g.getTransform(), q = Math.hypot(m.a, m.c) / Math.max(1e-4, Math.hypot(m.b, m.d)), f = q > 0.92 && q < 1.1 ? 1 : q > 1 ? Math.min(1.25, Math.sqrt(q)) : Math.max(0.74, q);
  return [f / (f === 1 ? 1 : q), f];
}
/** Text as big as it fits into a box (never bigger than `max`), its middle on x, y. */
function block(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number, max: number, color: string, weight = 700): void {
  const [sx, sy] = shape(g);
  let size = max, lines = wrap(g, text, w / sx, size);
  const wide = () => { g.font = `${weight} ${size}px sans-serif`; return Math.max(...lines.map((l) => g.measureText(l).width)) * sx; };
  while (size > 12 && (lines.length * size * 1.3 * sy > h || wide() > w)) { size -= 1; lines = wrap(g, text, w / sx, size); }
  // The rule "only what can be heard is written" (heard.ts) knows whole recordings, not a line of one, nor a sentence with a gap: it wiped them, and the card stood empty (found by looking, 28 Dec 2026).
  lines.forEach((l, k) => { allow(l); txt(g, l, x, y + (k - (lines.length - 1) / 2) * size * 1.3 * sy, { size, color, weight }); });
}
const GAP = "\u2009____\u2009";
/** The sentence of a verse in which the word is missing (the voice reads all of it; seven verses of Luke do not fit on a phone), with what stands before it as long as it stays short. */
function aroundGap(all: string): string {
  if (all.indexOf("___") !== all.lastIndexOf("___")) return all.slice(0, all.indexOf("___")+3) + " …";
  if (all.length <= 175) return all;
  const parts = all.replace(/([.;:?!])\s+/g, "$1\0").split("\0"), at = parts.findIndex((x) => x.includes("___"));
  let from = at, to = at, size = parts[at].length;
  while (from > 0 && size + parts[from - 1].length < 150) size += parts[--from].length + 1;
  while (to < parts.length - 1 && size + parts[to + 1].length < 150) size += parts[++to].length + 1;
  return (from ? "… " : "") + parts.slice(from, to + 1).join(" ") + (to < parts.length - 1 ? " …" : "");
}

function makeExam(band: "A0" | "A1" | "A2" | "B1" | "B2"): GameDef {
  const ex = EXAMS[band];
  return {
    id: `examen_${band.toLowerCase()}`, mechanic: "official-exam", name: { es: `Examen de nivel ${band}`, en: `${band} level exam` }, icon: "🎓",
    howto: { es: `Examen ${band}: ${ex.items.length} preguntas. Escucha, lee y elige. Sin ayudas.`, en: `${band} exam: ${ex.items.length} questions. Listen, read and choose. No help.` },
    goal: ex.items.length, theme: "castle", exam: true,
    make(ctx) {
      ctx.manualEnd = true; // even a perfect score must show the report
      const drafts = S().examDrafts ??= {};
      const old = drafts[band];
      const history = S().examResults?.[band];
      const prior = history?.count ?? (S().exams?.includes(band) ? 1 : 0);
      const attempt = prior + 1;
      const valid = (old?.version === 3 || old?.version === 2 || old?.version === 1) && Array.isArray(old.ids) && old.ids.length === ex.items.length &&
        new Set(old.ids).size === old.ids.length && old.ids.every(n=>Number.isInteger(n) && !!ex.items[n]) &&
        Array.isArray(old.answers) && old.answers.length <= old.ids.length && old.answers.every(x=>typeof x === "boolean");
      // Shuffle within each skill. Keep the authored sequence of instructions.
      const groups = new Map(KIND.map(([kind]) => [kind, shuffle(ex.items.flatMap((t,n)=>t.type===kind?[n]:[]))]));
      const ids = valid ? old.ids : ex.items.map(it => groups.get(it.type)!.shift()!);
      // Each new sitting gets its own combinations, including the first
      // sitting on a sibling profile. Save before displaying question one.
      const seed = valid && Number.isSafeInteger(old.seed) ? old.seed! : Math.floor(Math.random() * 0x100000000);
      const version = valid && old.version === 2 ? 2 : 3;
      const form = examForm(band,attempt,seed,version,ids);
      const items = ids.map(n=>form[n]);
      const answers = valid ? old.answers.slice() : [];
      if (!valid || old.seed !== seed) {
        drafts[band] = {version, ids, answers, seed};
        commit();
      }
      let i = answers.length, sel = -1, wait = 0, talk = 0, card_ = -1; // card_: seconds the report card is on the board; -1 = not yet
      const passed = () => total >= ex.pass && Object.entries(ex.floors).every(([k, f]) => (got[k] ?? 0) >= f);
      const many = (k: string) => ex.items.reduce((n, it) => n + (it.type === k ? 1 : 0), 0);
      const got: Record<string, number> = {};
      let total = 0;
      answers.forEach((ok,n)=>{
        if (ok) { total++; const k=items[n].type; got[k]=(got[k]??0)+1; }
      });
      ctx.resumeExam?.(answers);
      const showReport = () => {
        i=items.length-1;
        card_=0;
        ctx.setPrompt({say:""});
      };
      let order: string[] = [];
      let correct = "";
      const told = new Set<string>();
      const optsOf = (it: Item) => it.options ?? it.choices ?? [];
      const wordFor = (es?: string) => { const w = es ? SPELLED.get(es) ?? SPELLED.get(es.toLowerCase()) : undefined; return w; };
      const start = () => {
        const it = items[i];
        correct = it.type === "reading-item" ? it.answer! : it.es!;
        order = shuffle([...optsOf(it)]);
        sel = -1;
        const heard = it.type === "gap-fill" ? (it.sentence ?? "").replace("___", "…") : it.type === "reading-item" ? `${it.passage} ${it.question}` : it.say ?? "";
        const task = EXAM_TASKS[it.type];
        if (task && !told.has(task)) { told.add(task); ctx.say(task); } // what to do is heard once per kind of question, then the question itself
        ctx.setPrompt({ say: heard, es: task ?? undefined });
        if (it.type !== "reading-item" && it.type !== "gap-fill") ctx.say(heard);
      };
      if (i === items.length) showReport(); else start();
      // Upright: the question above, the answers below. Sideways: the question on the left, the answers on the right, both as big as the phone allows (screen.ts, "examen").
      const ranges = () => {
        const n = order.length;
        if (stage.wide) { const h = (424 - (n - 1) * 12) / n; return { h, x: 372, w: 336, ys: order.map((_, k) => 210 + k * (h + 12)) }; }
        const h = n === 4 ? 88 : 104; return { h, x: 40, w: 640, ys: order.map((_, k) => 575 + k * (h + 11)) };
      };
      const choose = (k: number) => {
        if (ctx.over || card_ >= 0 || wait > 0 || k < 0 || k >= order.length) return;
        sel = k;
        const it = items[i], ok = order[k] === correct;
        if (ok) { total++; got[it.type] = (got[it.type] ?? 0) + 1; }
        stopSpeaking(); // he has answered: the rest of a long verse would talk over the next question
        // A quoted or transcribed answer tests recognition, not independent recall.
        const word = wordFor(it.es);
        const echo = it.type === "verse-complete" || (it.type === "hear-choose" && !it.meanings);
        // An exam teaches nothing: a word he only repeated is not "seen". (Before: whoever tried a hard exam early got "tribu" and "alergia" into his practice, never taught.)
        ctx.answer(ok, stage.wide ? 186 : 360, stage.wide ? 610 : 540, echo || prior ? undefined : word, true, order.length);
        answers.push(ok);
        drafts[band] = {version, ids, answers, seed};
        commit();
        wait = ok ? 1.0 : 1.7; // time to see the right one
        if (it.type === "gap-fill" && it.sentence) { talk = 6; speakSpanish(it.sentence.replace("___", correct), undefined, () => { talk = Math.min(talk, 0.25); }); } // the whole sentence, to its end
      };
      const report = (g: CanvasRenderingContext2D) => {
        const rows = [["", "🎯", total, ex.items.length, ex.pass] as const, ...KIND.filter(([k]) => many(k) && Object.keys(ex.floors).length > 1).map(([k, e]) => [k, e, got[k] ?? 0, many(k), ex.floors[k] ?? 0] as const)];
        const h = Math.min(130, (stage.wide ? 384 : 700) / rows.length), top = (stage.wide ? 422 : 560) - (rows.length * h) / 2;
        card(g, 30, top - 22, 660, rows.length * h + 44, { fill: "#fffdf6", fill2: "#efe6d0", r: 34, shadow: 8 });
        rows.forEach(([, e, n, all, need], j) => {
          const y = top + h * (j + 0.5), ok = j === 0 ? passed() : n >= need, part = Math.min(1, Math.max(0, card_ * 1.6 - j * 0.18)), x = 148, w = 242;
          if (!j && prior) {
            emoji(g, "🔁", 92, y - 16, 29);
            txt(g, String(attempt), 92, y + 14, {size: 23,color:"#1f2a44"});
          } else emoji(g, e, 96, y, h * 0.62);
          g.fillStyle = "#d9cfb6"; g.beginPath(); g.roundRect(x, y - 19, w, 38, 19); g.fill();
          if (n) { g.fillStyle = ok ? "#36b26a" : "#f08a3c"; g.beginPath(); g.roundRect(x, y - 19, Math.max(38, (w * n * part) / all), 38, 19); g.fill(); }
          if (need) { const m = x + (w * need) / all; g.fillStyle = "#1f2a44"; g.beginPath(); g.roundRect(m - 3.5, y - 29, 7, 58, 3.5); g.fill(); }
          txt(g, `${Math.round(n * part)}/${all}`, 463, y + 1, { size: 31, color: "#1f2a44", align: "center" });
          txt(g, "≥" + need, 567, y + 1, {size: 28, color: ok ? "#285736" : "#912c1a"});
          if (part >= 1) emoji(g, ok ? "✅" : "❌", 646, y, h * 0.42);
        });
      };
      return screen({
        update(dt: number) {
          if (ctx.over) return;
          if (card_ >= 0) {
            card_ += dt;
            if (card_ <= 12) return;
            const results = S().examResults ??= {};
            results[band] = { count: attempt, first: prior ? history?.first : total, last: total };
            delete drafts[band];
            commit();
            ctx.finish(passed());
            return;
          }
          if (wait <= 0) return;
          wait -= dt; talk -= dt;
          if (wait > 0 || talk > 0) { wait = Math.max(wait, 0.001); return; }
          i++;
          if (i >= ex.items.length) {
            showReport();
            return;
          }
          start();
        },
        draw(g: CanvasRenderingContext2D) {
          backdrop(g, ctx.W, ctx.H, "castle", ctx.t);
          if (card_ >= 0) { report(g); return; }
          const it = items[i];
          const side = stage.wide, C = side ? { x: 12, y: 210, w: 348, h: 424 } : { x: 30, y: 222, w: 660, h: 330 }, cx = C.x + C.w / 2, cy = C.y + C.h / 2;
          card(g, C.x, C.y, C.w, C.h, { fill: "#fffdf6", fill2: "#efe6d0", r: 30, shadow: 8 });
          // how far he is: a line along the top of the card
          for (const [c, n] of [["#d9cfb6", 1], ["#36b26a", (i + (sel >= 0 ? 1 : 0)) / ex.items.length]] as const) if (n) { g.fillStyle = c; g.beginPath(); g.roundRect(C.x + 34, C.y + 16, (C.w - 68) * n, 9, 4.5); g.fill(); }
          if (it.type === "hear-choose" || it.type === "hear-act") {
            emoji(g, "🔊", cx, cy - 27, 130);
            block(g, it.type === "hear-act" ? "Escucha y toca" : "Escucha y elige", cx, cy + 90, C.w - 40, 90, 38, "#5a4a2a");
          } else if (it.type === "gap-fill") {
            block(g, (it.sentence ?? "").replace("___", GAP), cx, cy + 10, C.w - 50, C.h - 70, side ? 40 : 46, "#2a2a44");
          } else if (it.type === "verse-complete") {
            block(g, aroundGap((it.captionSplit ?? []).join(" ")).replaceAll("___", GAP), cx, cy + 10, C.w - 50, C.h - 70, side ? 36 : 42, "#2a2a44", 800);
          } else {
            block(g, it.passage ?? "", cx, C.y + C.h * 0.42, C.w - 40, C.h * 0.62, side ? 32 : 36, "#3a3a54", 600);
            block(g, it.question ?? "", cx, C.y + C.h * 0.86, C.w - 40, C.h * 0.24, 32, "#8a3a1a");
          }
          const { h, x, w: wd, ys } = ranges();
          order.forEach((o, k) => {
            const done = sel >= 0, isRight = o === correct, mine = k === sel;
            card(g, x, ys[k], wd, h, { fill: done ? (isRight ? "#c8f3d2" : mine ? "#f8c9c9" : "#ffffff") : "#ffffff", fill2: done ? (isRight ? "#8fdca0" : mine ? "#e59a9a" : "#e8ecf8") : "#dfe7ff", r: 26, shadow: 5 });
            const w = it.type === "hear-act" ? wordFor(o) : undefined;
            if (w?.emoji) emoji(g, w.emoji, x + wd / 2, ys[k] + h / 2, h * (side ? 0.78 : 0.74));
            else if (it.meanings) {
              const meaning = it.meanings[optsOf(it).indexOf(o)];
              const label = done && isRight ? o + " · " + meaning : meaning;
              block(g, label, x + wd / 2, ys[k] + h / 2, wd - 36, h - 8, 38, "#1f2a44", 800);
            }
            else block(g, o, x + wd / 2, ys[k] + h / 2 + 2, wd - 36, h - 8, 38, "#1f2a44", 800);
          });
        },
        down(p: Pt) { if (card_ >= 0) { if (card_ > 1.6) card_ = 13; return; } const { h, x, w, ys } = ranges(); ys.forEach((y, k) => { if (p.y >= y && p.y <= y + h && p.x >= x && p.x <= x + w) choose(k); }); },
        dbg: () => ({ i, total, got, attempt, report: card_ >= 0, type: items[i].type }),
        solve() {
          if (wait > 0 || card_ >= 0 || ctx.over) return;
          const { h, x, w, ys } = ranges();
          const k = order.indexOf(correct);
          return { x: x + w / 2, y: ys[k] + h / 2 };
        },
      }, "examen");
    },
  };
}
export const examInfo = (b: string) => ({ n: EXAMS[b].items.length, pass: EXAMS[b].pass });
export const EXAM_GAMES: GameDef[] = [makeExam("A0"), makeExam("A1"), makeExam("A2"), makeExam("B1"), makeExam("B2")];
