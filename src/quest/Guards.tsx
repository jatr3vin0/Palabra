/** @jsxImportSource ~/quest/paint */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { tierOf } from "./armor";
import { sfx } from "./engine";
import type { Gear } from "./store";

const src = (p: Gear) => `${(window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/"}items/${p}-${Math.max(1, tierOf(p))}.webp`;

/**
 * What the Shield and the Helmet still hold, next to the hearts, in all 55 games and on every road. When one of them takes a blow the piece itself
 * leaps out and the edge of the screen lights up: the player sees that the armor they earned has just saved them.
 */
export function Guards({ shield, revive, className = "" }: { shield: number; revive: number; className?: string }) {
  const was = useRef({ shield, revive });
  const [save, setSave] = useState<{ piece: Gear; n: number } | null>(null);
  useEffect(() => {
    const w = was.current, piece: Gear | null = revive < w.revive ? "helmet" : shield < w.shield ? "shield" : null;
    was.current = { shield, revive };
    if (!piece) return;
    setSave((s) => ({ piece, n: (s?.n ?? 0) + 1 }));
    sfx("guard");
  }, [shield, revive]);
  useEffect(() => {
    if (!save) return;
    const t = window.setTimeout(() => setSave(null), 1000);
    return () => window.clearTimeout(t);
  }, [save]);
  return (
    <>
      {(shield > 0 || revive > 0) && (
        <div data-guards={`${shield}/${revive}`} className={`${/\bgrid\b/.test(className) ? "" : "flex"} shrink-0 items-center gap-1 whitespace-nowrap font-extrabold tabular-nums ${className}`}>
          {shield > 0 && <><img alt="" src={src("shield")} style={{ width: "1.27em", height: "1.27em", objectFit: "contain" }} />{shield}</>}
          {revive > 0 && <><img alt="" src={src("helmet")} style={{ width: "1.27em", height: "1.27em", objectFit: "contain" }} />{revive}</>}
        </div>
      )}
      {save && createPortal(
        <div key={save.n} data-save={save.piece} className={`pal-save ${save.piece === "helmet" ? "pal-save-gold" : ""} pointer-events-none fixed inset-0 z-[90] grid items-start justify-items-center landscape:justify-items-end`}>
          {/* it leaps out in the free sky under the words (sideways in the corner above the buttons): never over the word, the doors or the hero */}
          <img alt="" src={src(save.piece)} className="mt-[150px] h-[140px] w-[140px] object-contain landscape:mr-[70px] landscape:mt-[78px] landscape:h-[130px] landscape:w-[130px]" />
        </div>, document.body, // over the whole screen, whatever box the bar sits in
      )}
    </>
  );
}
