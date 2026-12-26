/**
 * THE COLOUR OF HIS SKIN. All heroes are painted in one skin; the player's own is laid over it here, for the small running hero (hero.ts) and the big standing one (stand.ts).
 * A pixel alone cannot tell skin from a light in brown hair or a gilded hem, and the half-tones along an outline are left behind as bright dots on a dark hand. So whole patches are judged:
 * a patch is skin when most of it has the hue of skin and it is not just a line (a stitched hem); a crumb counts when it lies beside real skin (a finger, a toe); a rim of two pixels goes with it.
 */
const PAINTED = [241, 192, 143];
export const hex = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const factor = (skin: string): number[] | null => { const k = hex(skin).map((v, i) => v / PAINTED[i]); return Math.abs(k[0] - 1) + Math.abs(k[1] - 1) <= 0.02 ? null : k; };
/** A picture that is nothing but skin (what shows through a helmet or between the straps of a sandal, scripts/hero-art/stand.py). */
export function skinAll(d: Uint8ClampedArray, skin: string): void { const k = factor(skin); if (k) for (let p = 0; p < d.length; p += 4) { d[p] *= k[0]; d[p + 1] *= k[1]; d[p + 2] *= k[2]; } }
/** `core`: half the breadth a patch must have somewhere to be more than a line; `near`: how far a crumb may lie from skin; `min`: how light skin is at least; `pale`: a crumb with more blue than that is cloth; `pure`: only what surely is skin (a face in a golden helmet). */
export function skinTint(d: Uint8ClampedArray, w: number, h: number, skin: string, { core = 3, near = 3, min = 165, pale = 0.74, pure = false } = {}): void {
  const k = factor(skin); if (!k) return;
  const n = w * h, kind = new Uint8Array(n), stack = new Int32Array(n); let crumbs: Int32Array[] = []; // 1 may be skin, 2 has its hue, 3 being judged, 4 skin, 5 and 6 its rim, 7 not skin
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    if (d[p + 3] < 8) continue; const r = d[p], g = d[p + 1], b = d[p + 2], lo = Math.min(g, b);
    if (pure) { const s = r + g + b; if (r > 140 && r > s * 0.412 && r < s * 0.5 && b > s * 0.236 && b < s * 0.269) kind[i] = 2; } // gold, bronze and wood have less blue than any skin
    else if (r > min && r - lo > r * 0.27 && r - g > 22) kind[i] = (g - b) * 60 < (r - b) * (r - lo < r * 0.5 ? 28.5 : 18.5) ? 2 : 1; // his shaded skin is redder than any hair
  }
  for (let i = 0; i < n; i++) {
    if (kind[i] !== 2 && (pure || kind[i] !== 1)) continue;
    let top = 0, end = 0, hue = 0, light = 0; const put = (j: number) => { if (kind[j] === 2 || (!pure && kind[j] === 1)) { if (kind[j] === 2) hue++; kind[j] = 3; stack[end++] = j; if (d[j * 4 + 2] >= d[j * 4] * pale) light++; } }; put(i);
    while (top < end) { const j = stack[top++], x = j % w; if (x > 0) put(j - 1); if (x < w - 1) put(j + 1); if (j >= w) put(j - w); if (j < n - w) put(j + w); }
    let broad = false; if (hue * 2 >= end && end > core * core * 4) for (let q = 0; q < end && !broad; q++) { const j = stack[q]; broad = kind[j - core] === 3 && kind[j + core] === 3 && kind[j - core * w] === 3 && kind[j + core * w] === 3; }
    for (let q = 0; q < end; q++) kind[stack[q]] = broad ? 4 : 7;
    if (!broad && hue * 2 >= end && light * 2 < end) crumbs.push(stack.slice(0, end));
  }
  const ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].flatMap(([x, y]) => Array.from({ length: near }, (_, i) => Math.round(x * (i + 1)) + w * Math.round(y * (i + 1))));
  for (let pass = 0; pass < 4; pass++) crumbs = crumbs.filter((c) => { if (!c.some((j) => ring.some((o) => kind[j + o] === 4))) return true; for (const j of c) kind[j] = 4; return false; });
  for (const [from, to] of [[4, 5], [5, 6]]) for (let i = 0, p = 0; i < n; i++, p += 4) {
    if ((kind[i] >= 4 && kind[i] < 7) || d[p + 3] < 8 || d[p] - d[p + 2] < 8) continue; const x = i % w;
    if ((x > 0 && kind[i - 1] === from) || (x < w - 1 && kind[i + 1] === from) || (i >= w && kind[i - w] === from) || (i < n - w && kind[i + w] === from)) kind[i] = to;
  }
  for (let i = 0, p = 0; i < n; i++, p += 4) if (kind[i] >= 4 && kind[i] < 7) { d[p] *= k[0]; d[p + 1] *= k[1]; d[p + 2] *= k[2]; }
}
