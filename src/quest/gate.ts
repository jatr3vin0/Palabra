/**
 * THE GATE FOR GROWN-UPS: the PIN of the phone. It stands before the parents' page (EngageUI.tsx) and before "Editar" on the page of the players (WhoPlays.tsx). Only the rules are here, each page paints its own keys.
 */
import { useEffect, useState } from "react";
import { speakSpanish } from "~/lib/voice";
import { drop, lay, look as lookUp } from "./box";
import { setPhonePin } from "./players";
import { sayAs } from "./spoken";

/** A question a small child cannot answer: it stands before a new PIN, and it is the way back in when the PIN was forgotten (or a child made one up). */
const sum = () => { const a = 12 + Math.floor(Math.random() * 8), b = 3 + Math.floor(Math.random() * 7); return { a, b, is: String(a * b) }; };
/** Whoever guesses may guess five times; then the keys rest for a minute, also when the page is opened again. (All 10,000 numbers could be tried one after the other.) */
const TRIES = "familia.tries", REST = 60;
const tries = (): [number, number] => { const [n, t] = (lookUp(TRIES) ?? "").split("|").map(Number); return [n || 0, t || 0]; };
const waitPin = (): number => { const [n, t] = tries(), gone = (Date.now() - t) / 1000; return n && n % 5 === 0 && gone >= 0 && gone < REST ? Math.ceil(REST - gone) : 0; };
const wrongPin = (): void => { lay(TRIES, `${tries()[0] + 1}|${Date.now()}`); };
const rightPin = (): void => { drop(TRIES); };
/** `old`: the PIN there is ("" = none yet: first the question, then a new PIN). `open` is called once it is right. */
export function useGate(old: string, open: () => void) {
  const [pin, setPin] = useState(""), [msg, setMsg] = useState(""), [step, go] = useState<"pin" | "sum" | "new">(old ? "pin" : "sum"), [q, ask] = useState(sum);
  useEffect(() => { speakSpanish(step === "new" ? "Crea un PIN" : "Para padres"); }, [step]);
  const long = step === "sum" ? q.is.length : 4;
  const [, look] = useState(0), left = waitPin();
  useEffect(() => { if (!left) return; const h = window.setInterval(() => look((x) => x + 1), 500); return () => window.clearInterval(h); }, [!left]);
  const key = (d: string) => {
    if (waitPin()) return;
    const p = (pin + d).slice(0, long); setPin(p); setMsg("");
    if (p.length < long) return;
    setPin("");
    if (step === "sum") { if (p === q.is) { rightPin(); go("new"); } else { wrongPin(); ask(sum()); setMsg(`✕ ${q.a} × ${q.b} ≠ ${p}`); } }
    else if (step === "new") { setPhonePin(p); open(); }
    else if (p === old) { rightPin(); open(); }
    else { wrongPin(); speakSpanish(sayAs("PIN incorrecto")); setMsg("PIN incorrecto"); }
  };
  /** A key of the page: a figure, "⌫" or "?" (the PIN was forgotten). */
  const press = (d: string) => { if (d === "⌫") setPin(pin.slice(0, -1)); else if (d === "?") { setPin(""); setMsg(""); go("sum"); } else key(d); };
  return { step, q, pin, msg, left, long, press };
}
