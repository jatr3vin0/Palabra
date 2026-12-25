/**
 * ARASAAC pictograms (CC BY-NC-SA 4.0, https://arasaac.org — credit shown in Settings). A word with a pictogram carries a token in `Word.emoji`:
 * "pic:<station>:<index>" = cell <index> of the sprite sheet pictos/s<station>.webp (12 columns of 96 px). Everything that tests `w.emoji` for
 * "has a picture" keeps working; the two renderers (canvas `emoji()` in draw.ts, DOM `<Pic>` in QuestApp) draw the cell instead of a glyph.
 */
const COLS = 12, cellOf = (s: number): number => (s >= 100 ? 192 : 96); // sheets from 100 on are our own paintings (scripts/pics), twice as sharp
/** One of our own paintings: it carries its own outline and rounded frame, so it may fill its disc. */
export const isOwn = (e: string | undefined): boolean => !!e && /^pic:\d{3}:/.test(e);
export const isPic = (e: string | undefined): boolean => !!e && e.startsWith("pic:");
const base = (): string => (typeof window !== "undefined" && (window as unknown as { __PICTO_BASE?: string }).__PICTO_BASE) || "/pictos/";
const sheets = new Map<number, HTMLImageElement | null>();
const parse = (e: string): { s: number; i: number } => { const [, s, i] = e.split(":"); return { s: +s, i: +i }; };
function sheet(s: number): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let v = sheets.get(s);
  if (v === undefined) {
    const im = new Image();
    im.onerror = () => sheets.set(s, null);
    im.src = `${base()}s${s}.webp`;
    sheets.set(s, im);
    v = im;
  }
  return v && v.complete && v.naturalWidth > 0 ? v : null;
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
/** CSS for a DOM element `px` square showing the pictogram. */
export function picStyle(e: string, px: number): Record<string, string | number> {
  const { s, i } = parse(e), CELL = cellOf(s), k = px / CELL;
  return {
    width: px, height: px, display: "inline-block", backgroundImage: `url(${base()}s${s}.webp)`, backgroundRepeat: "no-repeat",
    backgroundSize: `${COLS * CELL * k}px auto`, backgroundPosition: `-${(i % COLS) * CELL * k}px -${Math.floor(i / COLS) * CELL * k}px`,
  };
}
