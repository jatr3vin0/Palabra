import type { GameCtx, Session } from "../engine";
import { dock } from "./dock";

/** How fast the games run, chosen on the help page: hare, turtle, snail. */
export const pace = (): number => { const v = typeof document === "undefined" ? "" : document.body?.dataset.palSpeed; return v === "practice" ? 0.5 : v === "gentle" ? 0.65 : 0.8; };

/** The "?" button of all 55 games. The game stands still (engine.ts) while the help page (Help.tsx) is open; both ends of it are announced on the window. */
export function playHelp(c: GameCtx) {
  if (typeof document === "undefined" || document.getElementById("toolbar") || !(c as Partial<Session>).def) return;
  const button = document.createElement("button");
  button.id = "pal-help"; button.textContent = "?"; button.setAttribute("aria-label", "Ayuda");
  button.style.cssText = "position:fixed;z-index:1105;border-radius:50%;background:#11223fce;color:white;font:bold 21px system-ui;border:1px solid #c6eeff";
  document.body.append(button);
  const undock = dock(button, "Salir");
  button.onclick = () => {
    document.body.dataset.palHelp = "1"; button.blur();
    window.dispatchEvent(new Event("palabra:pause")); window.dispatchEvent(new Event("palabra:help"));
  };
  return () => { delete document.body.dataset.palHelp; window.dispatchEvent(new Event("palabra:help")); undock(); button.remove(); };
}
