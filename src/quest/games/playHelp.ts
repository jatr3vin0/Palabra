import { emoText } from "../emo";
import type { GameCtx, Session } from "../engine";
import { dock } from "./dock";
import { speakSpanish } from "~/lib/voice";

/** The "?" button: pauses, shows how to play (Spanish, with its meaning underneath like every help card in the app) and the speed. */
export function playHelp(c: GameCtx) {
  if (typeof document === "undefined" || document.getElementById("toolbar")) return;
  const def = (c as Partial<Session>).def;
  if (!def) return;
  const button = document.createElement("button"),
    panel = document.createElement("dialog");
  button.id = "pal-help";
  button.textContent = "?";
  button.setAttribute("aria-label", "Ayuda");
  button.style.cssText =
    "position:fixed;z-index:1105;border-radius:50%;background:#11223fce;color:white;font:bold 21px system-ui;border:1px solid #c6eeff";
  panel.style.cssText =
    "margin:auto;max-width:min(90vw,440px);max-height:84dvh;overflow:auto;background:#10213c;color:#fff;border:1px solid #4e7692;border-radius:23px;padding:24px;font:600 20px/1.4 system-ui;text-align:center";
  function row(text: string, css: string) {
    const p = document.createElement("p");
    p.style.cssText = css;
    emoText(p, text);
    panel.append(p);
  }
  row(def.icon, "font-size:54px;line-height:1.1");
  row(def.howto.es, "margin:8px 0 2px;color:#6cffe4");
  row(def.howto.en, "margin-bottom:16px;font-size:15px;color:#b9cde0");
  const speeds = document.createElement("div"),
    resume = document.createElement("button");
  speeds.style.cssText = "display:flex;gap:8px;justify-content:center;margin-bottom:12px";
  for (const [value, icon, name] of [["learn", "🐇", "Normal"], ["gentle", "🐢", "Suave"], ["practice", "🐌", "Lento"]]) {
    const b = document.createElement("button");
    emoText(b, icon + " " + name);
    const paint = () => (b.style.cssText = "flex:1;min-height:48px;border-radius:12px;font:700 15px system-ui;color:#123451;background:" + ((document.body.dataset.palSpeed || "learn") === value ? "#ffd447" : "#c6f7ed"));
    paint();
    b.onclick = () => {
      document.body.dataset.palSpeed = value;
      for (const other of Array.from(speeds.children)) other.dispatchEvent(new Event("repaint"));
    };
    b.addEventListener("repaint", paint);
    speeds.append(b);
  }
  resume.textContent = "▶ Seguir";
  resume.style.cssText = "width:100%;min-height:52px;border-radius:14px;background:#4ee0c1;color:#10213c;font:800 19px system-ui";
  panel.append(speeds, resume);
  document.body.append(button, panel);
  const undock = dock(button, "Salir");
  function block(e: KeyboardEvent) {
    if (panel.open) e.stopImmediatePropagation();
  }
  function close() {
    if (panel.open) panel.close();
    delete document.body.dataset.palHelp;
    window.removeEventListener("keydown", block, true);
    button.blur();
  }
  button.onclick = () => {
    document.body.dataset.palHelp = "1";
    window.dispatchEvent(new Event("palabra:pause"));
    window.addEventListener("keydown", block, true);
    panel.showModal();
    speakSpanish(def.howto.es); // the help is heard, not only read
  };
  panel.oncancel = close;
  resume.onclick = close;
  return () => {
    if (panel.open) close();
    undock();
    panel.remove();
    button.remove();
  };
}
