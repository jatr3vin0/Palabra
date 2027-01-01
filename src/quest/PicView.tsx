/** @jsxImportSource ~/quest/paint */
import { animated, watchAction } from "./actions";
import type { Action } from "./actionWords";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { artSrc, hasArt } from "./art";
import { PIECE_BY_ID } from "./armor";
import { castSrc, inCast } from "./cast";
import { VIS } from "./engage/lines";
import type { VisitorId } from "./engage/surprise";
import { cssUrl, isPic, onPicture, picFailed, picReady, picStyle, pictureLabel } from "./pictos";
import type { Gear } from "./store";

const heroBase = (): string => (typeof window !== "undefined" && (window as unknown as { __HERO_BASE?: string }).__HERO_BASE) || "/hero/";

const cut = new Intl.Segmenter("es", { granularity: "grapheme" });
/** How many drawings an emoji picture has ("🧍🩹" = 2). */
export const glyphs = (e: string) => [...cut.segment(e)].filter((s) => s.segment.trim()).length;

/** A word's picture in the DOM: an emoji glyph, or an ARASAAC pictogram cell (see pictos.ts). Both are as big as `px` says: two or three emoji share the room. */
function CheckedPic({ e, px, quiet }: { e: string; px: number; quiet?: boolean }) {
  useSyncExternalStore(onPicture, () => picReady(e), () => false);
  if (quiet && picFailed(e)) return null;
  return <span role="img" style={picStyle(e, px)}>{picFailed(e) ? pictureLabel(e) : null}</span>;
}
/** `quiet`: its word stands beside it already, so a painting that can not be loaded leaves nothing behind (before, a tiny word nobody could read). */
export function Pic({ e, px, quiet }: { e: string; px: number; quiet?: boolean }) {
  if (!e) return null;
  const action = animated(e);
  if (action) return <Motion key={e} action={action} e={e} px={px} quiet={quiet} />;
  if (isPic(e)) return <CheckedPic e={e} px={px} quiet={quiet} />;
  return <span role="img" className="inline-block shrink-0 whitespace-nowrap leading-none" style={{ fontSize: Math.round(px * [0.88, 0.62, 0.46, 0.38][Math.min(3, Math.max(0, glyphs(e) - 1))]) }}>{e}</span>;
}
function Motion({ action, px, e, quiet }: { action: Action; px: number; e:string; quiet?:boolean }) {
  const [ready, show] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => watchAction(ref.current!, action, px, show), [action, px]);
  return <span className="relative inline-block shrink-0" style={{width:px,height:px}}>
    {!ready && <CheckedPic e={e} px={px} quiet={quiet}/>}
    <canvas role="img" ref={ref} data-action={action} className="absolute left-0 top-0" style={{ width:px, height:px }} />
  </span>;
}
/** One of our own paintings (art.ts) in a page; while it is missing, the old sign `e`. `px` = size of its square. */
export function Art({ n, px, e = "", cast = false, flat = false }: { n: string; px: number | string; e?: string; cast?: boolean; /** without its soft shadow: where MANY pictures stand together (the big map) */ flat?: boolean }) {
  const [bad, setBad] = useState(""), box = { width: px, height: px, flexShrink: 0 } as const;
  if (bad === n || !(cast ? inCast(n) : hasArt(n))) return <span className="inline-flex items-center justify-center leading-none" style={{ ...box, fontSize: typeof px === "number" ? px * 0.72 : px }}>{e}</span>;
  return <img alt="" draggable={false} src={cast ? castSrc(n) : artSrc(n)} style={{ ...box, objectFit: "contain", filter: flat ? undefined : "drop-shadow(0 3px 4px rgba(20,30,60,.3))" }} onError={() => setBad(n)} />;
}
export const GUEST: Record<VisitorId, [string, boolean]> = { mercader: ["mercader", true], tormenta: ["st31", false], perdido: ["temeroso", true], dorada: ["star", false], mensajero: ["pregonero", true] };
/** A picture in grey ("not yet"), without a filter: the picture gives the light, the ground gives the colour. */
export const Grey = ({ n, px, ground = "#2c3442" }: { n: string; px: number; ground?: string }) => <span aria-hidden className="block shrink-0 rounded-full" style={{ width: px, height: px, background: `${cssUrl(artSrc(n))} center / contain no-repeat, ${ground}`, backgroundBlendMode: "luminosity" }} />;
/** Only the outline of a picture in one colour: a star not won yet. */
export const Shape = ({ n, px, colour = "#8593ab" }: { n: string; px: number; colour?: string }) => { const mask = `${cssUrl(artSrc(n))} center / contain no-repeat`; return <span aria-hidden className="block shrink-0" style={{ width: px, height: px, background: colour, mask, WebkitMask: mask }} />; };
/** Who comes to visit after a game. */
export const Visitor = ({ id, px }: { id: VisitorId; px: number }) => <Art n={GUEST[id][0]} cast={GUEST[id][1]} px={px} e={VIS[id].icon} />;
/** One piece of armor as a picture, at a tier. */
export function PieceIcon({ piece, tier, size = 64, dim = false }: { piece: Gear; tier: number; size?: number; dim?: boolean }) {
  const [bad, setBad] = useState(false);
  if (bad) return <span style={{ fontSize: size * 0.7, lineHeight: 1 }}>{PIECE_BY_ID[piece].emoji}</span>;
  const glow = tier >= 8 ? "drop-shadow(0 0 9px rgba(255,214,90,.95))" : tier >= 7 ? "drop-shadow(0 0 4px rgba(255,214,90,.6))" : "none";
  return <img alt="" width={size} height={size} src={`${heroBase()}items/${piece}-${Math.max(1, tier)}.webp`} style={{ width: size, height: size, objectFit: "contain", transform: piece === "sword" ? "rotate(38deg) scale(1.3)" : undefined, filter: dim ? "grayscale(1) brightness(.55) opacity(.7)" : glow }} onError={() => setBad(true)} />;
}
