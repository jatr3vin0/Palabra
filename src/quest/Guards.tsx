/** @jsxImportSource ~/quest/paint */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { tierOf } from "./armor";
import { sfx } from "./engine";
import type { Gear } from "./store";

const src = (p: Gear) => `${(window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/"}items/${p}-${Math.max(1, tierOf(p))}.webp`;

/**
 * What the Shield and the Helmet still hold, next to the hearts, in all 55 games and on every road. When one of them takes a blow the piece itself
 * leaps out and the edge of the screen lights up: the player sees that the armor they earned has just saved them.
 */
export function Guards({ shield, revive, arcade = false, className = "" }: { shield: number; revive: number; arcade?: boolean; className?: string }) {
  const was = useRef({ shield, revive });
  const [save, setSave] = useState<{ piece: Gear; n: number } | null>(null);
  // Start feedback in the same frame as the new count. A passive
  // effect can let the last charge disappear before it flashes.
  useLayoutEffect(() => {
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
  // Keep the spent piece visible through its last charge. In the arcade
  // the only place clear of moving targets is the health strip itself.
  const charge = (piece: "shield" | "helmet", count: number) => {
    const active = arcade && save?.piece === piece;
    if (!count && !active) return null;
    return <>
      <span key={active ? save.n : 0} data-save={active ? piece : undefined} className="inline-flex">
        <img alt="" src={src(piece)} style={{
          width: "1.27em", height: "1.27em", objectFit: "contain",
          ...(active && { animation: "pal-leap 1s cubic-bezier(.2,1.6,.4,1) both", filter: "drop-shadow(0 0 4px #fbbf24)" }),
        }} />
      </span>{count}
    </>;
  };
  return (
    <>
      {(shield > 0 || revive > 0 || (arcade && save)) && (
        <div data-guards={`${shield}/${revive}`} className={`${/\bgrid\b/.test(className) ? "" : "flex"} shrink-0 items-center gap-1 whitespace-nowrap font-extrabold tabular-nums ${className}`}>
          {charge("shield", shield)}
          {charge("helmet", revive)}
        </div>
      )}
      {save && createPortal(
        <div key={save.n} data-save={arcade ? undefined : save.piece} className={`pal-save ${save.piece === "helmet" ? "pal-save-gold" : ""} pointer-events-none fixed inset-0 z-[90] grid items-start justify-items-center landscape:justify-items-end`}>
          {!arcade && <img alt="" src={src(save.piece)} className="mt-[150px] h-[140px] w-[140px] object-contain landscape:mr-[70px] landscape:mt-[78px] landscape:h-[130px] landscape:w-[130px]" />}
        </div>, document.body, // over the whole screen, whatever box the bar sits in
      )}
    </>
  );
}
