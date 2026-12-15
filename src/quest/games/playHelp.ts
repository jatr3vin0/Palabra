import { lessons, type LessonId } from "./lessons";
import { rewards } from "./rewards";
import { specials } from "./surge";

// The standalone playtest has its own toolbar. Station play needs the same controls.
export function playHelp(id: LessonId) {
  if (typeof document === "undefined" || document.getElementById("toolbar")) return;
  const button = document.createElement("button"),
    panel = document.createElement("dialog");
  const [objective, action, rules] = lessons[id];
  const [name, description] = specials[id];
  button.textContent = "?";
  button.setAttribute("aria-label", "Controls and speed");
  button.style.cssText =
    "position:fixed;left:max(6px,env(safe-area-inset-left));top:18%;z-index:1105;width:44px;height:44px;border-radius:50%;background:#11223fce;color:white;font:bold 21px system-ui;border:1px solid #c6eeff";
  panel.style.cssText =
    "margin:auto;max-width:min(90vw,440px);max-height:84dvh;overflow:auto;background:#10213c;color:#fff;border:1px solid #4e7692;border-radius:23px;padding:24px;font:500 16px/1.45 system-ui";
  function row(text: string, color = "#d6edff") {
    const p = document.createElement("p");
    p.style.cssText = "margin-bottom:14px;color:" + color;
    p.textContent = text;
    panel.append(p);
  }
  row(action, "#6cffe4");
  row(objective);
  row(rules);
  row("★ " + rewards[id] + "   ·   ⚡ " + name, "#ffdc80");
  row(description + " Match to recharge. Tap Super or press Shift.");
  const speed = document.createElement("select"),
    resume = document.createElement("button");
  speed.setAttribute("aria-label", "Game speed");
  speed.add(new Option("Standard · 80%", "learn"));
  speed.add(new Option("Gentle · 65%", "gentle"));
  speed.add(new Option("Practice · 50%", "practice"));
  speed.value = document.body.dataset.palSpeed || "learn";
  speed.onchange = () => {
    document.body.dataset.palSpeed = speed.value;
  };
  resume.textContent = "Resume";
  speed.style.cssText = resume.style.cssText =
    "padding:12px;border-radius:12px;background:#c6f7ed;color:#123451;font-weight:800;margin:4px;min-height:46px";
  panel.append(speed, resume);
  document.body.append(button, panel);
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
  };
  panel.oncancel = close;
  resume.onclick = close;
  return () => {
    if (panel.open) close();
    panel.remove();
    button.remove();
  };
}
