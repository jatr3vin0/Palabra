/** @jsxImportSource ~/quest/paint */
import { observeSize } from "./observeSize";
import { Fragment, useLayoutEffect, useRef } from "react";
import { says, type Tile } from "./paths/link";
import { Pic } from "./PicView";
import { S } from "./store";

/**
 * A SPOKEN LINE AS A STRIP OF PICTURES: "Entra / go in" + "en la casa / in the house". Upright the picture stands over its words, sideways beside them.
 * What the voice does not say yet is only a picture. `gold` = the word that is being learned. The strip is measured, so nothing is ever cut off.
 */
export function Strip({ tiles, wide, gold = "", card, hide = false, size = 1, fresh, rule = 0 }: { tiles: Tile[]; wide: boolean; gold?: string; /** the picture of that word's card */ card?: string; /** the word is asked here: neither its picture nor its English may show */ hide?: boolean; size?: number; /** a line after so many tiles: the word there, what to do here */ rule?: number; /** its picture leaps out: a new word */ fresh?: boolean }) {
  const box = useRef<HTMLSpanElement>(null), row = useRef<HTMLSpanElement>(null), k = tiles.map((t) => t.es + t.help).join("|"), en = S().immersion < 2;
  useLayoutEffect(() => {
    const b = box.current, r = row.current;
    if (!b || !r) return;
    const fit = () => {
      const ens = [...r.querySelectorAll<HTMLElement>("[data-en]")], full = (wide ? 12.5 : 13.5) * size; let z = 1;
      for (const e of ens) e.style.fontSize = `${full}px`;
      for (let turn = 0; turn < 2; turn++) { // a long line is made smaller until it fits, but its English never gets smaller than 10.6 px
        r.style.zoom = "1"; const over = r.offsetWidth / Math.max(1, b.clientWidth); z = over > 1 ? Math.floor(100 / over - 1) / 100 : 1; r.style.zoom = String(z); // offsetWidth: a picture on its way out does not count
        if (full * z >= 10.6 || !ens.length) break;
        for (const e of ens) e.style.fontSize = `${10.6 / z}px`;
      }
      // A new word's picture is shown large for two seconds, in the free end of the bar: never on a word (owner: nothing may be covered). No free room: it only pops in its place.
      const pic = r.querySelector<HTMLElement>(".pal-teach"), bar = b.closest<HTMLElement>("[data-coach]") ?? b;
      if (!pic) return;
      const was = pic.style.animation; pic.style.animation = "none";
      const a = pic.getBoundingClientRect(), o = bar.getBoundingClientRect(), last = r.getBoundingClientRect().right, scale = o.width / Math.max(1, bar.offsetWidth) || 1;
      const grow = Math.min(o.height - 8 * scale, o.right - last - 14 * scale) / Math.max(1, a.height), out = grow > 1.2, set = (k: string, v: number) => pic.style.setProperty(k, `${v / scale / z}px`);
      pic.style.setProperty("--grow", String(out ? grow : 1.12));
      set("--dx", out ? o.right - 6 * scale - a.width * grow - a.left : 0); set("--dy", out ? o.top + (o.height - a.height * grow) / 2 - a.top : 0);
      pic.style.transformOrigin = out ? "0 0" : "50% 50%"; pic.style.animation = was;
    };
    fit();
    const bar = b.closest("[data-coach]"), offs = [b, ...(bar ? [bar] : [])].map((e) => observeSize(e, fit));
    return () => offs.forEach((off) => off());
  }, [k, wide, size, fresh]);
  const px = (wide ? 34 : 42) * size;
  return (
    <span ref={box} data-strip className="block min-w-0 flex-1 overflow-visible">
      <span ref={row} className={`inline-flex whitespace-nowrap ${wide ? "items-center" : "items-end"}`} style={{ gap: (wide ? 9 : 10) * size }}>
        {tiles.map((t, i) => {
          const mine = says(t, gold, card), show = t.help > 0 && !(says(t, gold) && hide), pic = (t.silent || show || (mine && !hide)) && t.pic;
          if (t.silent) return pic && !(says(t, gold) && hide) ? <span key={i} className="opacity-80"><Pic e={t.pic} px={px} quiet /></span> : null;
          return (
            <Fragment key={i}>{rule > 0 && i === rule && <span className="w-[2px] self-stretch rounded bg-white/35" />}<span className={`inline-flex leading-[1.02] ${wide ? "items-center gap-[5px]" : "flex-col items-center"} ${mine ? "text-amber-200" : "text-white"}`}>
              {pic && <span className={mine && fresh ? "pal-teach" : ""}><Pic e={t.pic} px={px} quiet /></span>}
              <span className={`flex flex-col ${wide ? "items-start" : "items-center"}`}>
                <span data-own className="font-black" style={{ fontSize: (wide ? 18 : 19) * size }}>{t.es}</span>
                {en && show && t.help === 2 && t.en && <span data-en className="font-bold text-cyan-100/90" style={{ fontSize: (wide ? 12.5 : 13.5) * size }}>{t.en}</span>}
              </span>
            </span></Fragment>
          );
        })}
      </span>
    </span>
  );
}
