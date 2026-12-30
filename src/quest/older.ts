/**
 * WHAT AN OLDER IPHONE DOES NOT KNOW YET, handed to it before the first picture is drawn: Start.tsx calls older(). (A bare import "./older" is thrown out of the build: package.json says "sideEffects": false.)
 * The oldest phone Palabra plays on is an iPhone with iOS 15.4 (every iPhone since the 6s, 2015); an older system gets the sign of quest.html.
 * 30 Dec 2026: the first real child to open the game had such a phone, and the first game stopped at once ("Invalid regular expression": (?<=…) exists since iOS 16.4). Nothing here had ever run in an old engine.
 * Never write in the game: (?<=…) and (?<!…) · widths in cqw/cqh/cqmin without a size that works alone · bg-gradient-to-* (bg-linear-to-* also draws on old phones).
 * Check: old-phone (the engine of iOS 15.4 plays from the name to the end of a game, opens all games and all roads).
 */
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export function older(): void {
  if (typeof CanvasRenderingContext2D === "undefined" || CanvasRenderingContext2D.prototype.roundRect as unknown) return;
  // since iOS 16.0; the boards, bars and signs of the roads and of the exam use it
  const roundRect = function (this: Any, x: number, y: number, w: number, h: number, r: Any = 0) {
    const l = (Array.isArray(r) ? r : [r]).map((v: Any) => (typeof v === "number" ? v : v.x)), n = l.length;
    const all = [l[0], l[n > 1 ? 1 : 0], l[n > 2 ? 2 : 0], l[n > 3 ? 3 : n > 1 ? 1 : 0]], W = Math.abs(w), H = Math.abs(h);
    const k = Math.min(1, W / (all[0] + all[1] || 1), H / (all[1] + all[2] || 1), W / (all[2] + all[3] || 1), H / (all[3] + all[0] || 1)), [a, b, c, d] = all.map((v) => v * k);
    const X = w < 0 ? x + w : x, Y = h < 0 ? y + h : y;
    this.moveTo(X + a, Y); this.lineTo(X + W - b, Y); this.arcTo(X + W, Y, X + W, Y + b, b); this.lineTo(X + W, Y + H - c); this.arcTo(X + W, Y + H, X + W - c, Y + H, c);
    this.lineTo(X + d, Y + H); this.arcTo(X, Y + H, X, Y + H - d, d); this.lineTo(X, Y + a); this.arcTo(X, Y, X + a, Y, a); this.closePath(); this.moveTo(x, y);
  };
  (CanvasRenderingContext2D.prototype as Any).roundRect = roundRect;
  if (typeof Path2D !== "undefined") (Path2D.prototype as Any).roundRect ??= roundRect;
}
