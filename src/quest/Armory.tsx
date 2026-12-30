/** @jsxImportSource ~/quest/paint */
import { menuEn, wordEn } from "./english";
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { check, finePerks, MATERIALS, MAX_TIER, PIECE_BY_ID, setBonus, tierOf, upgradable, upgrade, type Perks } from "./armor";
import { ArmoryStage, GLOW, type Show } from "./armoryStage";
import { pilgrimLook } from "./draw";
import { warmHero } from "./hero";
import { speakSpanish, stopSpeaking } from "~/lib/voice";
import { standing } from "./stand";
import { heroStageOf, stageLine } from "./herostage";
import { Art, PieceIcon } from "./PicView";
import { pieceLine, upgradeLine } from "./spoken";
import { GAMES_PER_STOP, markSeen, S, type Gear } from "./store";
import { nextStep, winsAt } from "./loop";
import { armorWord } from "./lesson";

/**
 * THE ARMORY (owner, 26 Dec: his figure covers the whole page, the armor is put on him, nearly no words).
 * Six pieces stand around him as pictures; a touched piece stays on until another tap, and the gem it strengthens shows "3 ➜ 4".
 * It is MADE in the armory of the palace (`smith`); from anywhere else the hammer leads there. `gift` = a chest gave it: the same show, without the anvil.
 */
export type Gem = { piece: Gear; art: string; val: (p: Perks) => string };
/** 5.5 → 5½ */
const part = (v: number) => `${Math.floor(v) || (v % 1 ? "" : 0)}${({ 0.25: "¼", 0.5: "½", 0.75: "¾" } as Record<number, string>)[v % 1] ?? ""}`;
export const GEMS: Gem[] = [
  { piece: "breastplate", art: "pwheart", val: (p) => part(p.lives) },
  { piece: "belt", art: "pwhint", val: (p) => part(p.hints) },
  { piece: "shoes", art: "pwslow", val: (p) => `${Math.round((1 - p.slow) * 100)}%` },
  { piece: "shield", art: "pwguard", val: (p) => part(p.shield) },
  { piece: "helmet", art: "pwrise", val: (p) => part(p.revive) },
  { piece: "sword", art: "pwcoins", val: (p) => `×${p.coinBonus.toFixed(2).replace(/\.?0+$/, "")}` },
];
const LEFT: Gear[] = ["helmet", "breastplate", "sword"], RIGHT: Gear[] = ["belt", "shoes", "shield"];
const WHY = { cross: "Primero llega a la Cruz.", goal: "Cumple la meta.", coins: "Te faltan monedas.", max: "¡Nivel máximo! Armadura gloriosa." } as const;
/** Mirror the map's next activity. This is a way back to the map, never a
 * shortcut past its lesson, the forge requirements or the price. */
function NextPicture({ close }: { close: () => void }) {
  const next = nextStep();
  const road = next.kind === "road", here = road ? next.k : next.i;
  const art = road ? "gateopen" : `icon-${next.game}`;
  const won = winsAt(here);
  return (
    <button data-next-picture={art} aria-label="Volver" onClick={close}
      className="pointer-events-auto flex min-h-[94px] w-full items-center justify-evenly gap-2 rounded-3xl border-2 border-emerald-300/60 bg-gradient-to-r from-sky-950 to-emerald-800 px-3 active:translate-y-[3px]">
      <Art n={`st${here + 1}`} px={78} />
      <svg aria-hidden="true" width="48" height="40" viewBox="0 0 48 40" fill="none" stroke="#fde68a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 20h36M27 6l14 14-14 14" />
      </svg>
      <span className="grid h-[82px] w-[104px] place-items-center rounded-3xl bg-amber-200/15 ring-4 ring-amber-300"><Art n={art} px={84} /></span>
      {road ? <Art n={`st${here + 2}`} px={80} /> : (
        <span className="flex items-center gap-1">
          {Array.from({ length: GAMES_PER_STOP }, (_, i) =>
            <span key={i} className={i === won ? "motion-safe:animate-pulse" : i > won ? "opacity-30" : ""}>
              <Art n={i < won ? "e-bulb" : "lamp"} px={42} />
            </span>)}
        </span>
      )}
    </button>
  );
}
export const myLook = () => { const s = S(), L = pilgrimLook(s.gender, s.skin, s.stage, (s.gear ?? {}) as Record<string, number>); return { who: L.art!.who, skin: L.skin, stage: s.stage, gear: { ...(L.tiers ?? {}) } }; };

export function Armory({ smith, gift, wide, say, onClose, onPalace, first }: { smith?: boolean; gift?: Show; wide: boolean; say: (t: string) => void; onClose: () => void; onPalace: () => void; first?: Gear }) {
  const [pick, setPick] = useState<Gear | null>(null), [busy, setBusy] = useState(false), [fresh, setFresh] = useState<Gear | null>(null), [, re] = useReducer((n: number) => n + 1, 0);
  const box = useRef<HTMLDivElement>(null), mid = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), st = useRef<ArmoryStage | null>(null);
  const s = S(), can = upgradable(), stage = (st.current ??= new ArmoryStage(myLook()));
  const lineTimer = useRef(0);
  const play = (show: Show) => { setBusy(true); setPick(null); stage.start(show, () => { stage.look = myLook(); setBusy(false); setFresh(show.piece); re(); }); };
  useEffect(() => {
    warmHero(myLook()); standing(myLook());
    if (gift) { const g = { ...(stage.look.gear as Record<string, number>) }; g[gift.piece] = gift.tier - 1; stage.look = { ...stage.look, gear: g }; play(gift); }
    else if (first) touch(first, true);
    let raf = 0, last = 0, slow = 0, k = 1.5;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const c = cv.current, b = box.current, m = mid.current; if (!c || !b || !m) return;
      const real = Math.min(0.5, last ? (now - last) / 1000 : 0.016), dt = Math.min(0.05, real); last = now;
      slow = slow * 0.95 + (dt > 0.03 ? 0.05 : 0); if (slow > 0.6 && k > 1) { k = 1; slow = 0; } // a weak phone gets a softer picture, never a slow one
      const W = b.offsetWidth, H = b.offsetHeight, w = Math.round(W * k), h = Math.round(H * k);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const wide = W > H, top = m.offsetTop, room = m.offsetHeight, full = !!stage.show, feet = full && !wide ? H * 0.8 : top + room - (wide ? 46 : 58);
      stage.place(W, H, full && wide ? W / 2 : m.offsetLeft + m.offsetWidth / 2 - (full ? 0 : 10), feet, Math.min((feet - (wide ? 40 : top + 16)) * (full ? 0.88 : 1), full ? W * 1.2 : (m.clientWidth - (wide ? 315 : 302)) * 1.58));
      for (let left = real; left > 0; left -= 0.05) stage.update(Math.min(0.05, left)); // the smith's show follows the clock, not the pictures: there is no way out before it ends, and on a busy phone it took three times as long (30 Dec 2026)
      const g = c.getContext("2d")!; g.setTransform(k, 0, 0, k, 0, 0); stage.draw(g);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(lineTimer.current); };
  }, []);
  useLayoutEffect(() => { stage.pick = busy ? null : pick; stage.since = stage.t; }, [pick, busy]);
  const touch = (g: Gear, quiet = false) => { const w = quiet ? undefined : armorWord(g); if (w) markSeen(w.id); /* picture, name and its English stand there */ setFresh(null); setPick(g); const t = tierOf(g), d = PIECE_BY_ID[g]; if (!quiet) speakSpanish(t ? pieceLine(d.es, MATERIALS[t - 1].es) : d.es); };
  const forge = (g: Gear) => {
    if (busy || stage.show) return;
    const c = check(g);
    if (!c.ok) return say(WHY[c.reason!]);
    if (!smith) return onPalace();
    const t = upgrade(g); if (!t) return;
    play({ piece: g, tier: t }); lineTimer.current = window.setTimeout(() => say(upgradeLine(PIECE_BY_ID[g].es, MATERIALS[t - 1].es)), 2100);
  };
  const now = finePerks(), then = pick && tierOf(pick) < MAX_TIER ? finePerks(pick) : null, n = heroStageOf(s.stage, (s.gear ?? {}) as Record<string, number>), set = setBonus();
  const slot = (g: Gear) => {
    const t = tierOf(g), c = check(g), on = pick === g, col = t ? GLOW[t - 1] : "#64748b";
    return (
      <button key={g} aria-label={PIECE_BY_ID[g].es} data-slot={g} aria-pressed={on} onClick={() => on ? setPick(null) : touch(g)}
        className={`pointer-events-auto relative grid min-h-[88px] w-full flex-1 place-items-center rounded-[26px] border-4 bg-slate-950/55 transition active:scale-95 ${on ? "scale-105" : ""}`}
        style={{ borderColor: on ? "#aee6ff" : col, boxShadow: on ? "0 0 26px #7dd3fc" : t >= 5 ? `0 0 18px ${col}88` : "0 4px 0 rgba(0,0,0,.35)", maxHeight: 172 }}>
        <PieceIcon piece={g} tier={t || 1} size={wide ? 104 : 108} dim={!t && !on} />
        <span className="absolute inset-x-2 bottom-1.5 flex gap-[3px]">{Array.from({ length: MAX_TIER }).map((_, k) => <span key={k} className="h-[7px] flex-1 rounded-full" style={{ background: k < t ? GLOW[k] : "rgba(255,255,255,.2)" }} />)}</span>
        {c.ok && <span className="absolute -right-3 -top-3 animate-bounce"><Art n="mkhammer" px={58} e="🔨" /></span>}
        {c.reason === "max" && <span className="absolute -right-2 -top-4 text-[38px]">👑</span>}
      </button>
    );
  };
  const c = pick ? check(pick) : null, d = pick ? PIECE_BY_ID[pick] : null, tier = pick ? tierOf(pick) : 0;
  const bar = (x: number) => <div className="h-[18px] min-w-0 flex-1 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-300" style={{ width: `${Math.min(100, Math.round(x * 100))}%` }} /></div>;
  const close = () => { stopSpeaking(); onClose(); };
  const shut = <button aria-label="Volver" data-close className="pointer-events-auto grid h-[88px] w-[88px] shrink-0 place-items-center rounded-full bg-white text-[34px] font-black text-slate-700 shadow-[0_4px_0_rgba(0,0,0,.35)] active:translate-y-[2px]" onClick={close}>✕</button>;
  const head = (
    <div className="flex shrink-0 items-center gap-3">
      <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-950/70 px-4 py-2 text-[28px] font-extrabold text-amber-200">🪙 {s.coins}</span>
      <button className="pointer-events-auto min-h-[88px] min-w-0 flex-1 rounded-3xl bg-slate-950/75 text-center text-[27px] font-extrabold leading-tight text-white [text-shadow:0_3px_8px_rgba(0,0,0,.8)]" onClick={() => say("La Armadura de Dios")}>La Armadura de Dios</button>
      {shut}
    </div>
  );
  return (
    <div ref={box} data-page data-armory className="pointer-events-auto absolute inset-0 z-30 overflow-hidden bg-[#0c1330]">
      <canvas ref={cv} aria-label="Mi peregrino" className="absolute inset-0 h-full w-full touch-none"
        onPointerDown={() => (busy ? stage.skip() : stage.hop())} />
      <div className={`pointer-events-none absolute inset-0 flex p-3 transition-opacity duration-300 ${busy ? "opacity-0 [&_*]:!pointer-events-none" : ""} ${wide ? "flex-row gap-4" : "flex-col gap-2"}`}>
        {!wide && head}
        <div ref={mid} className="flex min-h-0 min-w-0 flex-1 justify-between">
          <div className={`flex h-full flex-col justify-evenly gap-3 py-2 ${wide ? "w-[150px]" : "w-[140px]"}`}>{LEFT.map(slot)}</div>
          <div className={`flex h-full flex-col justify-evenly gap-3 py-2 ${wide ? "w-[150px]" : "w-[140px]"}`}>{RIGHT.map(slot)}</div>
        </div>
        <div className={`flex shrink-0 flex-col gap-2 ${wide ? "h-full w-[520px]" : ""}`}>
          {wide && head}
          <div className={`flex flex-col gap-3 rounded-[30px] border-2 border-white/20 bg-slate-950/75 p-4 text-white ${wide ? "min-h-0 flex-1 justify-between !gap-1 !p-2" : "min-h-[404px] justify-between"}`}>
            <div className={`grid gap-2 ${wide ? "grid-cols-3" : "grid-cols-6"}`}>
              {GEMS.map((g) => { const a = g.val(now), b = then && g.val(then), more = b && b !== a, hot = more || fresh === g.piece; return (
                <button key={g.piece} aria-label={PIECE_BY_ID[g.piece].perk(Math.max(1, tierOf(g.piece))).es} data-gem={a} onClick={() => { if (tierOf(g.piece)) say(PIECE_BY_ID[g.piece].perk(tierOf(g.piece)).es); else touch(g.piece); }}
                  className={`pointer-events-auto flex min-h-[88px] items-center justify-center rounded-2xl text-[25px] font-extrabold leading-none ${wide ? "gap-1" : "flex-col gap-1"} ${hot ? "bg-sky-400/35 ring-4 ring-sky-300" : "bg-white/10"}`}>
                  <span className={fresh === g.piece ? "animate-bounce" : ""}><Art n={g.art} px={50} e={PIECE_BY_ID[g.piece].emoji} /></span>
                  <span className="whitespace-nowrap">{more && (!wide || `${a}${b}`.length > 5) ? <span className="text-sky-200">{b}</span> : <>{a}{more && <span className="text-sky-200">▸{b}</span>}</>}</span>
                </button>); })}
            </div>
            {!pick || !d || !c ? (
              <>
                <button aria-label={stageLine(n)} className="pointer-events-auto flex min-h-[88px] items-center justify-center gap-3 text-[30px] font-extrabold text-amber-200" onClick={() => say(stageLine(n))}>
                  {Array.from({ length: 10 }).map((_, k) => <span key={k} className={`h-[26px] w-[26px] rounded-full ${k < n ? "bg-amber-300 shadow-[0_0_12px_#fcd34d]" : "bg-white/20"}`} />)}{set > 0 && "✨"}
                </button>
                {s.stage < 1 ? (
                  <NextPicture close={close} />
                ) : (
                  <button data-forge aria-label={smith ? "Mejorar armadura" : "Ir al castillo"} className={`pointer-events-auto flex min-h-[104px] items-center justify-center gap-4 rounded-3xl text-[34px] font-extrabold active:translate-y-[3px] ${can.length ? "animate-pulse bg-amber-400 text-amber-950 shadow-[0_6px_0_#b7791f]" : "bg-white/15"}`} onClick={() => { if (smith) touch(can[0] ?? "sword"); else onPalace(); }}>
                    <Art n="mkhammer" px={78} e="🔨" />{can.slice(0, 4).map((g) => <PieceIcon key={g} piece={g} tier={tierOf(g) + 1} size={66} />)}{!smith && <Art n="pbcastle" px={92} e="🏰" />}
                  </button>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <button className="pointer-events-auto min-h-[88px] min-w-0 flex-1 text-left text-[31px] font-extrabold leading-tight" onClick={() => touch(d.id)}>{d.es}{wordEn() && <span data-en data-dots="left" className="block text-[17px] font-semibold text-sky-200">{d.en}{menuEn() && <> · {d.perk(Math.min(MAX_TIER, tier + 1)).en}</>}</span>}</button>
                  {tier > 0 && <PieceIcon piece={d.id} tier={tier} size={82} />}
                  {tier < MAX_TIER && <>{tier > 0 && <span className="text-[34px] text-sky-300">▶</span>}<span className="relative rounded-3xl bg-sky-400/25 p-1 ring-4 ring-sky-300"><PieceIcon piece={d.id} tier={tier + 1} size={wide ? 78 : 96} /><span aria-label="Vista previa" className="absolute -left-3 -top-1 rounded-full bg-sky-950 text-[25px]">👁️</span></span></>}
                </div>
                {c.reason === "max" ? <button className="pointer-events-auto min-h-[104px] text-center text-[64px]" onClick={() => say(WHY.max)}>👑</button> : (
                  <>
                    {c.reason === "cross" ? <NextPicture close={close} /> : (
                      <div className="flex items-center gap-3 text-[27px] font-extrabold"><span className="text-[42px]">{d.goal.icon}</span>{bar(c.have / Math.max(1, c.need))}<span className="whitespace-nowrap">{c.have >= c.need ? "✅" : `${c.have}/${c.need}`}</span></div>
                    )}
                    <button data-forge aria-label={c.ok ? `${d.es} · ${c.cost}` : WHY[c.reason!]} className={`pointer-events-auto flex min-h-[94px] items-center justify-center gap-4 rounded-3xl text-[38px] font-extrabold active:translate-y-[3px] ${c.ok ? "animate-pulse bg-amber-400 text-amber-950 shadow-[0_6px_0_#b7791f]" : "bg-white/15 text-white/80"}`} onClick={() => forge(d.id)}>
                      {c.reason === "cross" ? <span className="text-[25px] font-bold">✝ → 🔨</span> : <Art n="mkhammer" px={78} e="🔨" />}<span className={c.reason === "coins" ? "text-rose-300" : ""}>🪙 {c.cost}</span>{c.ok ? !smith && <Art n="pbcastle" px={86} e="🏰" /> : <span>🔒</span>}
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {gift && !busy && fresh && <button aria-label="Seguir" className="pointer-events-auto absolute bottom-6 right-6 z-10 grid h-[112px] w-[150px] animate-pulse place-items-center rounded-[34px] bg-amber-400 text-[56px] text-amber-950 shadow-[0_6px_0_#b7791f]" onClick={close}>▶</button>}
    </div>
  );
}
