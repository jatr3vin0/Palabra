/**
 * WHAT HE HEARS AND CANNOT KNOW YET IS SHOWN AT THE SAME MOMENT (bible §12, step 5i, rule R1): "La selva" in a game = its picture, the Spanish and the English, in the little strip
 * under the word, in all 55 games. After the third time the English goes, later the picture too, as on the roads (gloss.ts help). The word that is asked is never explained here.
 */
import { paintedEn } from "../english";
import { drawPic, picWanted } from "../pictos";
import { heardLine, help, pieces, type Piece } from "../gloss";
import { allow } from "../heard";
import { stage } from "../stage";
import { slab, type G } from "./field";

/** The words on the board just now, right and wrong ones: they are never explained, that would give the answer away. */
let board = new Set<string>();
export function onBoard(words: string[], more = false): void { if (more) for (const w of words) board.add(w); else board = new Set(words); }
let now: { ps: { p: Piece; h: number }[]; left: number } | null = null;
/** For scripts/inspect/taught.cjs: every line that was explained this way. */
export const captions: string[] = [];
/** A line of the narrator that is not the question. */
export function told(line: string): void {
  if (board.has(line)) return;
  const ps = pieces(line).map((p) => ({ p, h: help(p) as number }));
  heardLine(ps.map((x) => x.p));
  if (!ps.some((x) => x.h > 0 && (x.h === 2 || x.p.pic))) { now = null; return; }
  for (const x of ps) if (x.p.pic) picWanted(x.p.pic);
  now = { ps, left: 1.8 + line.length * 0.055 };
  if (captions.length > 400) captions.splice(0, 200);
  captions.push(line);
}
export const captionOn = (): boolean => !!now;
export function hushCaption(): void { now = null; board.clear(); }
export function tickCaption(dt: number): void { if (now && (now.left -= dt) <= 0) now = null; }
/** `room` = how wide it may get, in real pixels. */
export function drawCaption(g: G, room: number): void {
  if (!now) return;
  const m = g.getTransform(), k = stage.noteK, en = paintedEn(), H = 24, f1 = "900 15px system-ui", f2 = "700 12.5px system-ui";
  g.save(); g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round";
  const parts = now.ps.map(({ p, h }) => {
    const pic = h > 0 && !!p.pic, e = en && !pic && h === 2 ? p.en : ""; g.font = f1; const a = g.measureText(p.es).width; g.font = f2; const b = e ? g.measureText(e).width : 0;
    return { p, pic, e, a, b, w: (pic ? 28 : 0) + a + (b ? b + 5 : 0) };
  }), w = parts.reduce((s, x) => s + x.w + 9, 0) + 13, z = Math.min(1, room / w);
  g.translate(stage.noteX, stage.note); g.scale((m.d / m.a) * k * z, k * z); g.globalAlpha = Math.min(1, now.left * 4);
  slab(g, -w / 2, -H / 2, w, H, "#0b1747f2", 12); g.strokeStyle = "#a5f3fc"; g.lineWidth = 1.4; g.stroke();
  let x = -w / 2 + 11;
  for (const q of parts) {
    if (q.pic) { drawPic(g, q.p.pic, x + 12, 0, 27); x += 28; }
    allow(q.p.es); g.font = f1; g.fillStyle = "#fff"; g.fillText(q.p.es, x, 0.5); x += q.a;
    if (q.e) { allow(q.e); g.font = f2; g.fillStyle = "#a5f3fc"; g.fillText(q.e, x + 5, 0.8); x += q.b + 5; }
    x += 9;
  }
  g.restore();
}
