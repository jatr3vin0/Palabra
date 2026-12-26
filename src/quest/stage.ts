/**
 * What the phone shows right now, in game units. Upright and on a computer it is the plain 720 x 1000 board.
 * Sideways (games/screen.ts) the action keeps 0..720 between the thumbs and the WORLD goes on past it to the edges of the glass:
 * scenery, traffic and anything that scrolls must be drawn and kept alive from stage.l to stage.r, never from 0 to 720.
 */
/**
 * `free` = the first row the game may use: under the hearts, the word and the little strip with the last answer (0 where the app draws its own screens).
 * `note` = the middle of that little strip, `noteX` its middle from side to side, `noteK` its size: all that is ever said about an answer is said there, never on the field.
 */
export const stage = { l: 0, r: 720, t: 0, b: 1000, free: 0, wide: false, note: 172, noteX: 360, noteK: 1.4 };
/** Sideways only: the rows (top, bottom) a game is really using now, when they change from round to round. screen.ts shows exactly those, as big as they fit. */
export const rows: { now?: [number, number] } = {};
export const plainStage = () => Object.assign(stage, { l: 0, r: 720, t: 0, b: 1000, free: 0, wide: false, note: 172, noteX: 360, noteK: 1.4 });
type G = CanvasRenderingContext2D;
/** Game units -> canvas pixels, for the whole canvas. */
export function onStage(g: G): void {
  const sx = g.canvas.width / (stage.r - stage.l), sy = g.canvas.height / (stage.b - stage.t);
  g.setTransform(sx, 0, 0, sy, -stage.l * sx, -stage.t * sy);
}
/** Canvas pixels -> game units. */
export const stageX = (g: G, px: number) => stage.l + (px * (stage.r - stage.l)) / g.canvas.width;
export const stageY = (g: G, py: number) => stage.t + (py * (stage.b - stage.t)) / g.canvas.height;
/** How much wider than the board the visible world is, in game units (0 upright). */
export const extra = () => stage.r - stage.l - 720;
/** A count of scattered things (stars, clouds) for 720 units -> the same density over the whole stage. */
export const more = (n: number) => Math.round((n * (stage.r - stage.l)) / 720);
/** Wraps an x position around the visible world: scattered scenery, and bodies that fly out on one side and back in on the other. */
export const across = (x: number) => { const w = stage.r - stage.l; return x - w * Math.floor((x - stage.l) / w); };
/** First x of a repeating pattern that must start left of the screen. */
export const first = (step: number, from = 0) => from - Math.ceil((from - stage.l) / step) * step;
/** Sideways, a board of tiles goes on around itself as scenery: dimmer tiles from its edge to the edge of the glass. `left`/`right` = centres of its outer columns. */
export function surround(g: G, left: number, right: number, dx: number, top: number, bottom: number, dy: number, tile: (x: number, y: number, n: number) => void, dim = 0.4): void {
  if (!stage.wide) return;
  g.save();
  g.globalAlpha *= dim;
  for (let y = top, r = 0; y <= bottom + 1; y += dy, r++) {
    for (let x = left - dx, k = 1; x > stage.l - dx; x -= dx, k++) tile(x, y, r * 7 + k);
    for (let x = right + dx, k = 1; x < stage.r + dx; x += dx, k++) tile(x, y, r * 7 + k + 3);
  }
  g.restore();
}
/** Draws one round or upright thing (a balloon, a letter tile) around x, y in its real shape, however wide the board is stretched. */
export function shaped(g: G, x: number, y: number, draw: () => void, grow = 1): void {
  const m = g.getTransform(), q = Math.hypot(m.a, m.c) / Math.max(1e-4, Math.hypot(m.b, m.d));
  if (!stage.wide || q < 1.15) return draw();
  g.save();
  g.translate(x, y);
  g.scale(grow / q, grow);
  g.translate(-x, -y);
  draw();
  g.restore();
}
