/** @jsxImportSource ~/quest/paint */
import { useReducer } from "react";
import { FOODS, buyFood, inBag } from "./bag";
import { Card } from "./Card";
import { Art } from "./PicView";
import { sfx } from "./engine";
import { S } from "./store";

/** The supper table of the palace, kept by Charity: three foods as big pictures, each with the gem it lends to the next game or road. A food in the bag shows ✅. */
export function Bakery({ say, onClose }: { say: (t: string, then?: () => void) => void; onClose: () => void }) {
  const [, re] = useReducer((n: number) => n + 1, 0), s = S();
  return (
    <Card list onClose={onClose} title={<div className="flex items-center gap-3"><Art n="caridad" cast px={104} /><span className="whitespace-nowrap rounded-full bg-amber-100 px-5 py-2 text-[30px] font-extrabold text-amber-900">🪙 {s.coins}</span></div>}>
      <div className="mt-2 grid grid-cols-3 gap-3">
        {FOODS.map((f) => { const own = inBag(f.id), poor = s.coins < f.cost; return (
          <div key={f.id} data-food={f.id} className={`flex flex-col items-center gap-2 rounded-[26px] p-3 ${own ? "bg-emerald-100 ring-4 ring-emerald-300" : "bg-amber-50"}`}>
            <button aria-label={f.say} className="pointer-events-auto text-[112px] leading-none active:scale-95" onClick={() => say(f.say)}>{f.icon}</button>
            <div className="flex items-center gap-1 text-[38px] font-extrabold text-slate-800">+1 <Art n={f.pic} px={58} /></div>
            {s.immersion < 2 && <div data-en className="text-[18px] font-semibold text-slate-500">{f.en}</div>}
            {own ? <div className="grid h-[88px] place-items-center text-[52px]">✅</div> : (
              <button data-buy={f.id} className={`pointer-events-auto h-[88px] w-full rounded-3xl text-[32px] font-extrabold active:translate-y-[3px] ${poor ? "bg-slate-200 text-slate-500" : "bg-amber-400 text-amber-950 shadow-[0_5px_0_#b7791f]"}`}
                onClick={() => { if (poor) return say("Te faltan monedas."); if (buyFood(f)) { sfx("coin"); say(f.say, () => say("¡Gracias!")); re(); } }}>🪙 {f.cost}</button>
            )}
          </div>); })}
      </div>
      <div className="mt-4 flex items-center justify-center gap-4 rounded-3xl bg-slate-100 p-3"><Art n="mkbasket" px={96} e="🧺" />{FOODS.map((f) => <span key={f.id} className={`text-[58px] ${inBag(f.id) ? "" : "opacity-20 grayscale"}`}>{f.icon}</span>)}<span className="text-[44px] text-slate-500">▶</span><span className="text-[54px]">🎮</span><span className="text-[54px]">🏃</span></div>
    </Card>
  );
}
