/**
 * ARASAAC pictograms (CC BY-NC-SA 4.0, https://arasaac.org — credit shown in Settings). A word with a pictogram carries a token in `Word.emoji`:
 * "pic:<sheet>:<index>" = cell <index> of the small sprite sheet pictos/s<sheet>.webp (12 columns; scripts/vocab/build5000/build_atlas.py). Everything that tests `w.emoji` for
 * "has a picture" keeps working; the two renderers (canvas `emoji()` in draw.ts, DOM `<Pic>` in QuestApp) draw the cell instead of a glyph.
 */
const COLS = 12, cellOf = (s: number): number => (s >= 1000 ? 192 : 96); // sheets from 1000 on are our own paintings (scripts/pics), twice as sharp
/** One of our own paintings: it carries its own outline and rounded frame, so it may fill its disc. */
export const isOwn = (e: string | undefined): boolean => !!e && /^pic:\d{4}:/.test(e);
export const isPic = (e: string | undefined): boolean => !!e && e.startsWith("pic:");
const base = (): string => (typeof window !== "undefined" && (window as unknown as { __PICTO_BASE?: string }).__PICTO_BASE) || "/pictos/";
const sheets = new Map<number, HTMLImageElement | null>(), tries = new Map<number, number>(), asked = new Set<number>(), queue: number[] = [];
let running = 0;
const parse = (e: string): { s: number; i: number } => { const [, s, i] = e.split(":"); return { s: +s, i: +i }; };
/** Starts the download of a sheet; a lost connection is tried again, four times. */
function fetchSheet(s: number, done?: () => void): void {
  const im = new Image(); sheets.set(s, im);
  im.onload = () => done?.();
  im.onerror = () => { const n = (tries.get(s) ?? 0) + 1; tries.set(s, n); if (n > 4) { sheets.set(s, null); done?.(); } else window.setTimeout(() => fetchSheet(s, done), 500 * n); };
  im.src = `${base()}s${s}.webp`;
}
const here = (s: number): HTMLImageElement | null => { const v = sheets.get(s); return v && v.complete && v.naturalWidth > 0 ? v : null; };
function sheet(s: number): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  if (!sheets.has(s)) fetchSheet(s);
  const v = here(s); if (!v) asked.add(s); return v;
}
/** Is this picture on the phone already? (Asking does not start a download.) */
export const picHere = (e: string): boolean => !isPic(e) || !!here(parse(e).s);
/** The same for a picture that is needed now: fetches it, and the start of the game waits for it. */
export const picWanted = (e: string): boolean => !isPic(e) || !!sheet(parse(e).s);
/** Pictures that somebody wanted to draw and that are still on their way. */
export const picsComing = (): number => { for (const s of asked) if (here(s) || sheets.get(s) === null) asked.delete(s); return asked.size; };
/** Fetches the sheets of these pictures quietly, two at a time, the first ones first: before a game needs them. */
export function warmPics(list: string[]): void {
  if (typeof Image === "undefined") return;
  for (const e of list) if (isPic(e)) { const { s } = parse(e); if (!sheets.has(s) && !queue.includes(s)) queue.push(s); }
  const pump = () => { while (running < 2 && queue.length) { const s = queue.shift()!; if (sheets.has(s)) continue; running++; fetchSheet(s, () => { running--; pump(); }); } };
  pump();
}
/** Draws a pictogram centred at (x, y), `size` px square. Draws nothing until its sheet has loaded (then appears on the next frame). */
export function drawPic(g: CanvasRenderingContext2D, e: string, x: number, y: number, size: number): void {
  const { s, i } = parse(e), im = sheet(s), CELL = cellOf(s);
  if (!im) return;
  g.save();
  g.shadowColor = "rgba(20,30,60,.25)"; g.shadowBlur = size * 0.1;
  g.drawImage(im, (i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL, x - size / 2, y - size / 2, size, size);
  g.restore();
}
/** False while the sheet of this pictogram is still downloading (asking starts the download). Emoji, and sheets that failed, are always ready. */
export function picReady(e: string): boolean {
  if (!isPic(e)) return true;
  const { s } = parse(e);
  return !!sheet(s) || sheets.get(s) === null;
}
/** A picture in CSS. The phone link carries its pictures in bundles (one page there may hold 512 files) and gives the address itself; in the real app every picture is its own file. */
export const cssUrl = (path: string): string => (window as unknown as { __PIC_CSS?: (p: string) => string }).__PIC_CSS?.(path) ?? `url("${path}")`;
/** CSS for a DOM element `px` square showing the pictogram. */
export function picStyle(e: string, px: number): Record<string, string | number> {
  const { s, i } = parse(e), CELL = cellOf(s), k = px / CELL;
  return {
    width: px, height: px, flexShrink: 0, display: "inline-block", backgroundImage: cssUrl(`${base()}s${s}.webp`), backgroundRepeat: "no-repeat",
    backgroundSize: `${COLS * CELL * k}px auto`, backgroundPosition: `-${(i % COLS) * CELL * k}px -${Math.floor(i / COLS) * CELL * k}px`,
  };
}
