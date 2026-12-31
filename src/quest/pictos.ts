/** All sprite sheets stop here. Neither a CSS background nor a game canvas
 * ever gets the original sheet. Rebuild with scripts/inspect/road-fingerprints.py. */
import { layouts } from "./pictureLayouts";
import checks from "./data/picture-checks.json";
import manifest from "./data/pic-manifest.json";

type Spec = { hashes: string[]; labels: string[]; grid: string; probes: Record<number, number[]> };
const specs: Record<string, Spec> = checks;
export const isOwn = (e: string | undefined): boolean => !!e && /^pic:\d{4}:/.test(e);
export const isPic = (e: string | undefined): boolean => !!e && e.startsWith("pic:");
type Hooks = { __PICTO_BASE?: string; __HERO_BASE?: string; __PIC_CSS?: (p: string) => string };
export const cssUrl = (path: string): string => (window as unknown as Hooks).__PIC_CSS?.(path) ?? `url("${path}")`;
export function sheetUrl(key: string, page = 0): string {
  const hooks = window as unknown as Hooks;
  const path = key === "emo" || key === "signs"
    ? (hooks.__HERO_BASE || "/hero/") + (key === "emo" ? "emo" + (page ? page + 1 : "") : "road/signs")
    : (hooks.__PICTO_BASE || "/pictos/") + "s" + key;
  return `${path}.webp?v=${specs[key].hashes[page]}`;
}

// Max channel difference in 8x8 premultiplied RGBA. Averaging avoids reliance
// on the browser's resampling filter. Extra samples distinguish reused paintings.
function matches(data: Uint8ClampedArray, size: number, grid: string, index: number, probes?: number[]) {
  // Accumulate one block at a time. Avoid two divisions and a grid lookup
  // per pixel when checking all the icons on the first frame.
  const block = size / 8, norm = block * block * 255;
  let n = index * 256;
  for (let y = 0; y < size; y += block) for (let x = 0; x < size; x += block) {
    let r = 0, g = 0, b = 0, alpha = 0;
    for (let row = y; row < y + block; row++) {
      const start = (row * size + x) * 4;
      for (let j = start; j < start + block * 4; j += 4) {
        const a = data[j + 3];
        r += data[j] * a; g += data[j + 1] * a; b += data[j + 2] * a; alpha += a;
      }
    }
    if (Math.abs(Math.round(r / norm) - grid.charCodeAt(n++)) > 4 ||
        Math.abs(Math.round(g / norm) - grid.charCodeAt(n++)) > 4 ||
        Math.abs(Math.round(b / norm) - grid.charCodeAt(n++)) > 4 ||
        Math.abs(Math.round(alpha * 255 / norm) - grid.charCodeAt(n++)) > 4) return false;
  }
  if (probes) for (let n = 0; n < probes.length; n += 2) {
    const i = probes[n], v = Math.round(data[i] * data[i | 3] / 255);
    if (Math.abs(v - probes[n + 1]) > 4) return false;
  }
  return true;
}

type Tile = { canvas: HTMLCanvasElement; url?: string };
type Sheet = {
  cells: Map<number, Tile>; wanted: Set<number>; rejected: Set<number>;
  grid: string; source?: HTMLImageElement[]; loading?: Promise<void>; retried: boolean;
  /** when it was given up, and how long until it is quietly asked for again */ lost?: number; pause?: number;
};
const sheets = new Map<string, Sheet>();
const listeners = new Set<() => void>();
export function onPicture(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }
const notify = () => { for (const f of listeners) f(); };
let nonce = 0; const SLOW = "slow";
/** A sheet that was given up is asked for once more, in the background: the cards keep their written words until it is really there. */
function again(key: string, s: Sheet): void {
  if (s.loading) return;
  for (const i of s.rejected) s.wanted.add(i);
  s.lost = performance.now(); s.pause = Math.min(120e3, (s.pause ?? 10e3) * 2); s.retried = false; s.source = undefined;
  s.loading = Promise.resolve().then(() => load(key, s));
}
function download(key: string, fresh: boolean, page: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const im = new Image();
    // Nobody waits longer than six seconds, but a slow picture still comes: then it takes the place of the written word.
    let slow = false; const timeout = window.setTimeout(() => { slow = true; reject(SLOW); }, 6000);
    im.onload = () => { clearTimeout(timeout); resolve(im); const s = sheets.get(key); if (slow && s?.rejected.size) again(key, s); };
    im.onerror = () => { clearTimeout(timeout); reject(); };
    im.src = sheetUrl(key, page) + (fresh ? `&retry=${Date.now()}-${++nonce}` : "");
  });
}
function cut(key: string, sheet: Sheet, index: number): boolean {
  const spec = specs[key];
  const size = key === "emo" ? 128 : key === "signs" ? 96 : 192;
  const cols = key === "emo" ? 5 : key === "signs" ? 6 : 3;
  const page = key === "emo" ? Math.floor(index / 90) : 0;
  const im = sheet.source![page], local = index - page * 90;
  const rows = key === "emo" ? Math.min(18, Math.ceil((spec.labels.length - page * 90) / cols))
    : key === "signs" ? Math.ceil(spec.labels.length / cols) : 4;
  if (!im || im.naturalWidth !== cols * size || im.naturalHeight !== rows * size) return false;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return false;
  // Clip at native resolution, never ask a phone to scale and crop together.
  g.drawImage(im, -(local % cols) * size, -Math.floor(local / cols) * size);
  if (!matches(g.getImageData(0, 0, size, size).data, size, sheet.grid, index, spec.probes[index])) {
    canvas.width = 0;
    return false;
  }
  const layout = layouts[spec.labels[index]];
  if (layout) {
    const inputs = layout.sources.map(e=>{ const {key,i}=locate(e); return checkedCell(key,i); });
    if (!inputs.every((v):v is HTMLCanvasElement=>!!v)) return false;
    const output=document.createElement("canvas");
    output.width=output.height=size;
    const ctx=output.getContext("2d");
    if(!ctx) return false;
    layout.draw(ctx,canvas,inputs);
    sheet.cells.set(index,{canvas:output});
  } else sheet.cells.set(index, { canvas });
  return true;
}
async function load(key: string, sheet: Sheet) {
  for (;;) {
    try {
      sheet.source ??= await Promise.all(specs[key].hashes.map((_, page) => download(key, sheet.retried, page)));
      if (sheets.get(key) !== sheet) return;
      for (const i of sheet.wanted) {
        const deps=layouts[specs[key].labels[i]]?.sources;
        if (deps?.length) {
          await preparePics(deps);
          if (sheets.get(key) !== sheet) return;
        }
        if (cut(key, sheet, i)) sheet.wanted.delete(i);
      }
    } catch (e) { if (e === SLOW) sheet.retried = true; /* timeout (asking twice would only double the wait), network failure or unreadable canvas */ }
    if (!sheet.wanted.size) break;
    if (sheet.retried) {
      for (const i of sheet.wanted) sheet.rejected.add(i); sheet.lost = performance.now(); sheet.pause ??= 10e3;
      sheet.wanted.clear();
      break;
    }
    sheet.retried = true;
    sheet.source = undefined;
  }
  sheet.loading = undefined;
  notify();
}
const specLoading = new Map<string, Promise<void>>();
function ensureSpec(key: string): Promise<void> | undefined {
  if (specs[key] || Number(key) < 6000 || typeof fetch === "undefined") return;
  let p = specLoading.get(key);
  if (!p) {
    const hooks = window as unknown as Hooks;
    const base = hooks.__PICTO_BASE || "/pictos/";
    p = fetch(`${base}s${key}.check.json`).then(r => r.ok ? r.json() : null).then((s: Spec | null) => {
      if (s) specs[key] = s;
    }).catch(() => {}).finally(() => { specLoading.delete(key); });
    specLoading.set(key, p);
  }
  return p;
}
function request(key: string, i: number) {
  if (typeof Image === "undefined") return;
  if (!specs[key]) {
    const p = ensureSpec(key);
    if (p) return p.then(() => request(key, i));
    return;
  }
  if (!specs[key]?.labels?.[i]) return;
  let s = sheets.get(key);
  if (!s) {
    s = { cells: new Map(), wanted: new Set(), rejected: new Set(), grid: atob(specs[key].grid), retried: false };
    sheets.set(key, s);
  }
  if (s.cells.has(i)) return;
  if (s.rejected.has(i)) { if (performance.now() - (s.lost ?? 0) > (s.pause ?? 10e3)) again(key, s); return; }
  s.wanted.add(i);
  // Coalesce requests for the same sheet, including synchronous cache hits.
  const sheet = s;
  s.loading ??= Promise.resolve().then(() => load(key, sheet));
  return s.loading;
}
export async function prepareSheet(key: "emo" | "signs") {
  await Promise.all(specs[key].labels.map((_, i) => request(key, i)));
  return sheets.get(key)?.cells.size === specs[key].labels.length;
}
export const checkedCell = (key: string, i: number) => sheets.get(key)?.cells.get(i)?.canvas;
function url(tile: Tile) { return tile.url ??= `url("${tile.canvas.toDataURL()}")`; }
export function cellBackground(key: string, i: number) {
  const tile = sheets.get(key)?.cells.get(i);
  return tile ? url(tile) : "none";
}
const locate = (e: string) => { const [, key, n] = e.split(":"); return { key, i: Number(n) }; };
export const pictureLabel = (e: string) => { const { key, i } = locate(e); return specs[key]?.labels?.[i] ?? ""; };
export function picHere(e: string): boolean {
  if (!isPic(e)) return true;
  const { key, i } = locate(e);
  return !!checkedCell(key, i);
}
export function picFailed(e: string): boolean {
  if (!isPic(e)) return false;
  const { key, i } = locate(e);
  return !specs[key]?.labels?.[i] || (!checkedCell(key, i) && !!sheets.get(key)?.rejected.has(i));
}
const asked = new Set<string>();
export function picWanted(e: string): boolean {
  if (picHere(e)) return true;
  const { key, i } = locate(e);
  if (request(key, i)) asked.add(e);
  return false;
}
export const picReady = (e: string) => picWanted(e) || picFailed(e);
export function picsComing(): number {
  for (const e of asked) if (picHere(e) || picFailed(e)) asked.delete(e);
  return asked.size;
}
export async function preparePics(list: string[]) {
  await Promise.all([...new Set(list.filter(isPic))].map(e => {
    const { key, i } = locate(e);
    return request(key, i);
  }));
}
/** The address of the sheet a picture stands on (ahead.ts). */
export const picAddress = (e: string): string => { if (!isPic(e)) return ""; const { key, i } = locate(e); return specs[key]?.labels?.[i] ? sheetUrl(key, key === "emo" ? Math.floor(i / 90) : 0) : ""; };
export function picAddresses(e: string): string[] {
  const deps=isPic(e) ? layouts[pictureLabel(e)]?.sources : undefined;
  return [picAddress(e), ...(deps ?? []).map(picAddress)];
}
// The signal is back: what could not be fetched before is asked for again.
if (typeof window !== "undefined") window.addEventListener("online", () => { for (const [k, s] of sheets) if (s.rejected.size) again(k, s); notify(); });
const queue = new Set<string>();
let running = 0;
export function warmPics(list: string[]): void {
  for (const e of list) if (isPic(e) && !picHere(e)) queue.add(e);
  function pump() {
    while (running < 2 && queue.size) {
      const e = queue.values().next().value!;
      queue.delete(e); running++;
      preparePics([e]).finally(() => { running--; pump(); });
    }
  }
  pump();
}
/** Keep the interface icons. A late download cannot put the previous round back. */
export function releasePictures() {
  queue.clear(); asked.clear();
  for (const [key, sheet] of sheets) if (key !== "emo") {
    sheets.delete(key);
    for (const tile of sheet.cells.values()) tile.canvas.width = 0;
    sheet.cells.clear(); sheet.source = undefined;
  }
  notify();
}
export function drawPic(g: CanvasRenderingContext2D, e: string, x: number, y: number, size: number): void {
  const { key, i } = locate(e), tile = checkedCell(key, i);
  if (!tile && !picReady(e)) return;
  g.save();
  if (tile) {
    g.shadowColor = "rgba(20,30,60,.25)"; g.shadowBlur = size * 0.1;
    g.drawImage(tile, x - size / 2, y - size / 2, size, size);
  } else {
    g.font = `900 ${size * .32}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = size * .045; g.strokeStyle = "white"; g.fillStyle = "#241936";
    g.strokeText(pictureLabel(e), x, y, size); g.fillText(pictureLabel(e), x, y, size);
  }
  g.restore();
}
export function picStyle(e: string, px: number): Record<string, string | number> {
  const { key, i } = locate(e);
  picWanted(e);
  return { width: px, height: px, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center",
    backgroundImage: cellBackground(key, i), backgroundSize: "contain", backgroundRepeat: "no-repeat",
    fontSize: Math.min(px * .32, px * 1.65 / Math.max(1, pictureLabel(e).length)), fontWeight: 900, color: "#241936", textShadow: "0 0 3px white" };
}

/** All verified picture tokens for a word (variant 0 = canonical clearest picture). */
const VARIANT_WORDS = (manifest as { words: Record<string, [number, number][]> }).words;
export function wordPics(wordId: string, fallback = ""): string[] {
  const cells = VARIANT_WORDS[wordId];
  if (cells?.length) return cells.map(([s, i]) => `pic:${s}:${i}`);
  return fallback ? [fallback] : [];
}
/**
 * Shared learning-engine picture picker:
 * - New words always show variant 0 (their clearest canonical picture).
 * - Returning words pick any variant except `lastPic`, so the same picture never repeats back-to-back.
 */
export function pickWordPic(wordId: string, isNew: boolean, lastPic?: string, fallback = "", rand = Math.random): string {
  const pics = wordPics(wordId, fallback);
  if (!pics.length) return fallback;
  if (isNew || pics.length === 1) return pics[0];
  const pool = lastPic ? pics.filter((p) => p !== lastPic) : pics;
  return pool[Math.floor(rand() * pool.length)] ?? pics[0];
}
