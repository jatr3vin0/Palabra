import { isPic, picStyle } from "./pictos";

const cut = new Intl.Segmenter("es", { granularity: "grapheme" });
/** How many drawings an emoji picture has ("🧍🩹" = 2). */
export const glyphs = (e: string) => [...cut.segment(e)].filter((s) => s.segment.trim()).length;

/** A word's picture in the DOM: an emoji glyph, or an ARASAAC pictogram cell (see pictos.ts). Both are as big as `px` says: two or three emoji share the room. */
export function Pic({ e, px }: { e: string; px: number }) {
  if (!e) return null;
  if (isPic(e)) return <span role="img" style={picStyle(e, px)} />;
  return <span role="img" className="inline-block whitespace-nowrap leading-none" style={{ fontSize: Math.round(px * [0.88, 0.62, 0.46, 0.38][Math.min(3, Math.max(0, glyphs(e) - 1))]) }}>{e}</span>;
}
