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
        <div data-guards={`${shield}/${revive}`} className={`flex shrink-0 items-center gap-1 whitespace-nowrap font-extrabold tabular-nums ${className}`}>
          {shield > 0 && <><img alt="" src={src("shield")} style={{ width: "1.27em", height: "1.27em", objectFit: "contain" }} />{shield}</>}
          {revive > 0 && <><img alt="" src={src("helmet")} style={{ width: "1.27em", height: "1.27em", objectFit: "contain" }} />{revive}</>}
        </div>
      )}
      {save && createPortal(
        <div key={save.n} data-save={save.piece} className={`pal-save ${save.piece === "helmet" ? "pal-save-gold" : ""} pointer-events-none fixed inset-0 z-[90] grid place-items-center`}>
          <img alt="" src={src(save.piece)} style={{ width: 170, height: 170, objectFit: "contain", marginBottom: "14%" }} />
        </div>, document.body, // over the whole screen, whatever box the bar sits in
      )}
    </>
  );
}
