/**
 * The drawn phone of the walkthrough (HomeApp.tsx): the piece of the glass where the next button is, with a ring round it and a finger on it. The words on it are in the language of the PHONE, so that he
 * finds exactly what he sees there; the line beside it is Spanish (with English) as everywhere. A square of 300, drawn, so it is sharp in every size and there is nothing to load.
 */
import type { ReactNode } from "react";

export type Scene = "icon" | "bar27" | "bar26" | "share18" | "shareTop" | "menu" | "sheet" | "add" | "home" | "bar" | "barLow" | "list" | "dialog" | "safari" | "copy";
const INK = "#1f2937", GREY = "#cbd5e1", BLUE = "#0a7aff", us = "/icons/icon-192.png";
const es = (): boolean => typeof navigator !== "undefined" && /^es/i.test(navigator.language);
const W = (a: string, b: string): string => (es() ? a : b);
const line = { fill: "none", stroke: INK, strokeWidth: 3.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const At = ({ x, y, k = 1, children }: { x: number; y: number; k?: number; children: ReactNode }) => <g transform={`translate(${x} ${y}) scale(${k})`}>{children}</g>;
/** The signs of the phones, all round (0,0). */
const Share = ({ c = INK }: { c?: string }) => <path {...line} stroke={c} d="M-5-3h-5v16h20V-3h-5M0 5v-20M-6-9l6-6 6 6" />;
const Three = () => <path {...line} d="M-10-7h20M-10 0h20M-10 7h20" />;
const Dots = ({ up }: { up?: boolean }) => <g fill={INK}>{[-9, 0, 9].map((d) => <circle key={d} cx={up ? 0 : d} cy={up ? d : 0} r={3.4} />)}</g>;
const Tabs = () => <path {...line} d="M-9-4h13v13h-13zM-4-4v-5h13v13h-5" />;
const Plus = () => <g><rect {...line} x={-11} y={-11} width={22} height={22} rx={6} /><path {...line} d="M0-5v10M-5 0h10" /></g>;
const Compass = () => <g><circle r={56} fill="#1c9cf6" /><circle r={56} fill="none" stroke="#fff" strokeWidth={7} /><path d="M34-34 9 9-9-9z" fill="#ef4444" /><path d="M-34 34-9-9 9 9z" fill="#fff" /></g>;
const Icon = ({ x, y, s }: { x: number; y: number; s: number }) => <svg x={x} y={y} width={s} height={s} viewBox="0 0 100 100"><clipPath id="hp-i"><rect width={100} height={100} rx={23} /></clipPath><image href={us} width={100} height={100} clipPath="url(#hp-i)" /></svg>;
const Bar = ({ x, y, w }: { x: number; y: number; w: number }) => <rect x={x} y={y} width={w} height={11} rx={5.5} fill={GREY} />;
const Say = ({ x, y, t, s = 19, c = INK, a = "start", max }: { x: number; y: number; t: string; s?: number; c?: string; a?: "start" | "middle" | "end"; max?: number }) => <text x={x} y={y} fontSize={s} fontWeight={700} fill={c} textAnchor={a} dominantBaseline="central" {...(max && t.length * s * 0.56 > max ? { textLength: max, lengthAdjust: "spacingAndGlyphs" as const } : {})}>{t}</text>;
/** The glass: its lower half (`low`), its upper half, or a whole small one. What was on it before lies grey behind. */
function Glass({ low, dim, children }: { low?: boolean; dim?: boolean; children?: ReactNode }) {
  const d = low ? "M24-30V258a34 34 0 0 0 34 34H242a34 34 0 0 0 34-34V-30z" : "M24 330V42A34 34 0 0 1 58 8H242a34 34 0 0 1 34 34V330z";
  return <g><path d={d} fill="#eef6ff" stroke="#0f172a" strokeWidth={9} /><clipPath id="hp-g"><path d={d} /></clipPath>
    <g clipPath="url(#hp-g)"><Icon x={105} y={low ? 32 : 150} s={90} />{dim && <rect x={20} y={-30} width={260} height={360} fill="#0f172a" opacity={0.35} />}{children}</g><path d={d} fill="none" stroke="#0f172a" strokeWidth={9} /></g>;
}
const Pill = ({ x, y, w, h = 44, c = "#fff" }: { x: number; y: number; w: number; h?: number; c?: string }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={c} stroke={GREY} strokeWidth={2} />;

/** What is on the glass, and where the finger points (the middle of the button, and how big the ring is). */
const DRAW: Record<Exclude<Scene, "copy">, { at?: [number, number, number, number]; see: () => ReactNode }> = {
  icon: { see: () => <Icon x={45} y={45} s={210} /> },
  safari: { see: () => <At x={150} y={150} k={1.7}><Compass /></At> },
  bar27: { at: [82, 246, 21, 21], see: () => <Glass low><Pill x={60} y={223} w={148} h={46} /><At x={82} y={246}><Three /></At><Say x={154} y={247} t="palabra" s={18} a="middle" /><Pill x={216} y={223} w={46} h={46} /><At x={239} y={246}><Tabs /></At></Glass> },
  bar26: { at: [239, 246, 23, 23], see: () => <Glass low><Pill x={38} y={223} w={170} h={46} /><Say x={123} y={247} t="palabra" s={18} a="middle" /><Pill x={216} y={223} w={46} h={46} /><At x={239} y={246}><Dots /></At></Glass> },
  share18: { at: [150, 252, 23, 23], see: () => <Glass low><rect x={20} y={172} width={260} height={140} fill="#fff" /><Pill x={44} y={182} w={212} h={38} c="#eef2f7" /><Say x={150} y={202} t="palabra" s={18} a="middle" /><path {...line} stroke={GREY} d="M64 242l-9 10 9 10M100 242l9 10-9 10" /><At x={150} y={253}><Share c={BLUE} /></At><path {...line} stroke={GREY} d="M190 243h9v18h-9zM199 243h9v18h-9z" /><g transform="translate(244 252)" opacity={0.35}><Tabs /></g></Glass> },
  shareTop: { at: [236, 66, 23, 23], see: () => <Glass><rect x={20} y={0} width={260} height={104} fill="#fff" /><Pill x={44} y={44} w={162} h={44} c="#eef2f7" /><Say x={125} y={67} t="palabra" s={18} a="middle" /><At x={236} y={67}><Share c={BLUE} /></At></Glass> },
  menu: { at: [150, 214, 98, 24], see: () => <Glass low dim><rect x={44} y={62} width={212} height={184} rx={24} fill="#fff" />{[88, 126, 164].map((y, i) => <g key={y}><circle cx={74} cy={y} r={9} fill={GREY} /><Bar x={96} y={y - 5} w={[104, 82, 120][i]} /></g>)}<At x={78} y={215}><Share /></At><Say x={106} y={215} t={W("Compartir", "Share")} s={22} /></Glass> },
  sheet: { at: [150, 200, 108, 24], see: () => <Glass low dim><path d="M20 320V84a28 28 0 0 1 28-28H252a28 28 0 0 1 28 28V320z" fill="#f8fafc" />{[70, 123, 176, 229].map((x, i) => <circle key={x} cx={x} cy={98} r={20} fill={["#34d399", "#60a5fa", "#fbbf24", "#a78bfa"][i]} opacity={0.6} />)}<Bar x={52} y={146} w={96} /><circle cx={240} cy={151} r={9} fill={GREY} /><Say x={50} y={201} t={W("Agregar a inicio", "Add to Home Screen")} s={19} max={158} /><At x={236} y={200}><Plus /></At><Bar x={52} y={246} w={130} /><circle cx={240} cy={251} r={9} fill={GREY} /></Glass> },
  add: { at: [219, 70, 40, 21], see: () => <Glass><rect x={20} y={0} width={260} height={340} fill="#f1f5f9" /><circle cx={62} cy={70} r={19} fill="#fff" stroke={GREY} strokeWidth={2} /><path {...line} d="M56 64l12 12M68 64l-12 12" /><Pill x={179} y={49} w={80} h={42} c={BLUE} /><Say x={219} y={71} t={W("Agregar", "Add")} s={18} c="#fff" a="middle" max={64} /><rect x={42} y={116} width={216} height={84} rx={20} fill="#fff" /><Icon x={54} y={128} s={60} /><Say x={128} y={158} t="Palabra" s={22} /><rect x={42} y={214} width={216} height={50} rx={18} fill="#fff" /><Say x={56} y={240} t={W("Abrir como app web", "Open as Web App")} s={15} max={136} /><rect x={204} y={226} width={44} height={26} rx={13} fill="#34c759" /><circle cx={235} cy={239} r={11} fill="#fff" /></Glass> },
  home: { at: [150, 150, 37, 37], see: () => <g><rect x={24} y={-30} width={252} height={360} rx={34} fill="#4f7fd9" stroke="#0f172a" strokeWidth={9} />{[[72, 48], [150, 48], [228, 48], [72, 150], [228, 150], [72, 260], [150, 260], [228, 260]].map(([x, y], i) => <rect key={i} x={x - 26} y={y - 26} width={52} height={52} rx={13} fill={["#fde68a", "#a7f3d0", "#fecaca", "#ddd6fe", "#bae6fd", "#fbcfe8", "#d9f99d", "#fed7aa"][i]} opacity={0.6} />)}<Icon x={114} y={114} s={72} /><Say x={150} y={213} t="Palabra" s={18} c="#fff" a="middle" /></g> },
  bar: { at: [243, 66, 20, 23], see: () => <Glass><rect x={20} y={0} width={260} height={104} fill="#fff" /><Pill x={44} y={44} w={172} h={44} c="#eef2f7" /><Say x={130} y={67} t="palabra" s={18} a="middle" /><At x={243} y={66}><Dots up /></At></Glass> },
  barLow: { at: [236, 246, 23, 23], see: () => <Glass low><rect x={20} y={216} width={260} height={90} fill="#fff" /><path {...line} stroke={GREY} d="M68 236l-9 10 9 10M112 236l9 10-9 10M158 236h18v18h-18z" /><At x={236} y={246}><Three /></At></Glass> },
  list: { at: [160, 170, 108, 25], see: () => <Glass dim><rect x={48} y={40} width={222} height={250} rx={12} fill="#fff" />{[70, 110].map((y, i) => <g key={y}><circle cx={74} cy={y} r={9} fill={GREY} /><Bar x={96} y={y - 5} w={[110, 84][i]} /></g>)}<g transform="translate(74 170)"><rect {...line} x={-7} y={-12} width={14} height={24} rx={3} /><path {...line} d="M0-4v8M-4 0h8" strokeWidth={2.6} /></g><Say x={94} y={171} t={W("Agregar a la pantalla principal", "Add to home screen")} s={17} max={166} />{[222, 260].map((y, i) => <g key={y}><circle cx={74} cy={y} r={9} fill={GREY} /><Bar x={96} y={y - 5} w={[92, 124][i]} /></g>)}</Glass> },
  dialog: { at: [204, 226, 50, 23], see: () => <Glass dim><rect x={40} y={78} width={220} height={184} rx={26} fill="#fff" /><Icon x={60} y={106} s={64} /><Say x={138} y={138} t="Palabra" s={23} /><Say x={102} y={227} t={W("Cancelar", "Cancel")} s={16} c="#64748b" a="middle" /><Pill x={156} y={205} w={96} h={42} c="#1a73e8" /><Say x={204} y={227} t={W("Instalar", "Install")} s={18} c="#fff" a="middle" /></Glass> }
};

export function HomePhone({ see, name }: { see: Exclude<Scene, "copy">; /** for those who cannot see it */ name: string }) {
  const { at, see: draw } = DRAW[see];
  return (
    <span className="relative block aspect-square h-full max-w-full" data-scene={see}>
      <svg role="img" aria-label={name} viewBox="0 0 300 300" className="block h-full w-full overflow-hidden rounded-[28px]" style={{ fontFamily: 'system-ui,-apple-system,"Segoe UI",sans-serif' }}>
        {draw()}
        {at && <rect data-ring className="hp-ring" x={at[0] - at[2] - 7} y={at[1] - at[3] - 7} width={at[2] * 2 + 14} height={at[3] * 2 + 14} rx={Math.min(at[2], at[3]) + 7} fill="none" stroke="#f59e0b" strokeWidth={6} />}
      </svg>
    </span>
  );
}
/** Where the finger stands, in hundredths of the square. */
export const fingerAt = (see: Scene): [number, number] | null => { const a = see === "copy" ? undefined : DRAW[see].at; return a ? [Math.min(a[0] + a[2] * 0.4, 238) / 3, Math.min(a[1] + a[3] * 0.4, 244) / 3] : null; };
