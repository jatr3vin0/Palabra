import { isPic, picStyle } from "./pictos";

/** A word's picture in the DOM: an emoji glyph, or an ARASAAC pictogram cell (see pictos.ts). */
export function Pic({ e, px }: { e: string; px: number }) {
  if (!e) return null;
  if (isPic(e)) return <span role="img" style={picStyle(e, px)} />;
  return <span>{e}</span>;
}
