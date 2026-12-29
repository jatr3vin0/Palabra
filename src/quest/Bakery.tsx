/** @jsxImportSource ~/quest/paint */
import { useState } from "react";
import { FOODS, buyFood, inBag } from "./bag";
import { JourneyPanel } from "./JourneyPanel";
import { Art, Pic } from "./PicView";
import { sfx } from "./engine";
import { S } from "./store";

/** Charity's supper table. The food says its name. Only the separate coin button buys it. */
export function Bakery({ wide, say, onClose }: { wide: boolean; say: (t: string, then?: () => void) => void; onClose: () => void }) {
  const [tapped, setTapped] = useState({ id: "", n: 0, short: false });
  const mark = (id: string, short = false) => setTapped(x => ({ id, short, n: x.n + 1 }));
  const s = S();
  return (
    <JourneyPanel page="bakery" scene="kitchen" line="la cena" emblem={<Art n="mkbasket" px={66} />} onClose={onClose}
      tools={<div key={tapped.n} data-wallet className={`ml-auto flex items-center gap-3 rounded-full px-6 py-2 text-[40px] shadow-xl ${tapped.short ? "pal-rattle bg-rose-700" : "bg-amber-950/90"}`}><Art n="coin" px={60} />{s.coins}</div>}
      action={<button data-packed aria-label="Listo" onClick={onClose} className="pal-next flex min-h-[112px] items-center gap-4 rounded-full border-4 border-emerald-100 bg-emerald-600 px-8 text-[58px] shadow-[0_8px_0_#064e3b] active:translate-y-1">
        <Art n="mkbasket" px={92} />
        {FOODS.map(f => <span key={f.id+inBag(f.id)} className={inBag(f.id) ? "[animation:palabra-pop_.55s_ease-out]" : "opacity-30 grayscale"}><Pic e={f.icon} px={79} /></span>)}
        <span>✓</span>
      </button>}>
      <div className="flex h-full flex-col items-center justify-center gap-6 [[data-wide]_&]:flex-row">
        <div className="relative -mb-9 min-h-0 w-full flex-1 overflow-hidden [[data-wide]_&]:mb-0 [[data-wide]_&]:h-full">
          {wide && <div className="absolute inset-x-[22%] bottom-0 h-9 rounded-[100%] bg-amber-950/70 blur-md" />}
          <div className="absolute inset-x-0 top-4 flex h-[139%] justify-center [animation:pal-bob_3s_ease-in-out_infinite] [[data-wide]_&]:top-0 [[data-wide]_&]:h-full">
            <Art n="caridad" cast px="100%" />
          </div>
        </div>
        <div className="relative grid w-full shrink-0 grid-cols-3 gap-4 rounded-[44px] border-[7px] border-amber-800 bg-amber-950/90 p-4 shadow-2xl [[data-wide]_&]:w-[72%]">
          {FOODS.map(f => {
            const own = inBag(f.id), poor = s.coins < f.cost;
            return (
              <div key={f.id} data-food={f.id} className={`flex min-w-0 flex-col items-center gap-2 rounded-[30px] p-2 ${own ? "bg-emerald-100 ring-4 ring-emerald-400" : "bg-amber-50"}`}>
                <button data-line={f.say} aria-label={f.say} className="relative flex w-full flex-col items-center justify-center gap-2 py-3 text-[39px] leading-none text-amber-950 active:scale-95 [[data-wide]_&]:flex-row"
                  onClick={()=>{mark(f.id);say(f.say)}}>
                  <span key={tapped.id===f.id?tapped.n:0} className={tapped.id===f.id ? "[animation:palabra-pop_.42s_ease-out]" : ""}><Pic e={f.icon} px={wide?149:178} /></span>
                  <span className="flex items-center [[data-wide]_&]:flex-col">+1<Art n={f.pic} px={wide?78:88} /></span>
                </button>
                {own ? <div className="flex h-[98px] items-center text-[61px] text-emerald-700 [animation:palabra-pop_.4s_ease-out]"><Art n="mkbasket" px={78} />✓</div> :
                  <button data-buy={f.id} className={`flex h-[98px] w-full items-center justify-center gap-2 rounded-3xl text-[42px] active:translate-y-1 ${poor ? "bg-slate-200 text-slate-600" : "bg-amber-400 text-amber-950 shadow-[0_5px_0_#b7791f]"}`}
                    onClick={() => {
                      mark(f.id, poor);
                      if (poor) return say("Te faltan monedas.");
                      if (buyFood(f)) { sfx("coin"); say(f.say, () => say("¡Gracias!")); }
                    }}><Art n="coin" px={60} />
                    {tapped.id === f.id && tapped.short && poor ?
                      <span data-short role="status" className="text-[26px] font-bold leading-tight text-rose-900">Faltan<br/>{f.cost - s.coins}</span> : f.cost}
                  </button>}
              </div>
            );
          })}
        </div>
      </div>
    </JourneyPanel>
  );
}
